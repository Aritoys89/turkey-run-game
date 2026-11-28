// The world of Wattle on the Run: the turkey, the farmer, everything that scrolls past, and the
// rules that decide whether the turkey is dinner. Pure simulation — no drawing, no sound — so the
// screenshot scenes in shots.js can run it forward step by step and always land on the same frame.

import {
  ESCAPE_METERS, FARMER_CREEP, FARMER_GRAB_GAP, FARMER_MAX_GAP, FARMER_RECOVER,
  FARMER_START_GAP, FARMER_STUMBLE_GAIN, GRAVITY, INVULNERABLE_SECONDS, JUMPABLE,
  JUMP_VELOCITY, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN,
  LANE_COUNT, LANE_SWAP_SECONDS, LANE_Y, MAX_SPEED, PIXELS_PER_METER, SCORE_CORN, SCORE_NEAR_MISS,
  SCORE_PER_METER, SCORE_PUMPKIN, SPEED_GAIN, STAGE_THREE_AT, STAGE_TWO_AT, START_HEARTS,
  START_SPEED, TURKEY_WIDTH, TURKEY_X, VIEW,
} from './config.js';
import { makeRandom } from './random.js';

export const MODE_TITLE = 'title';
export const MODE_PLAYING = 'playing';
export const MODE_CAUGHT = 'caught';
export const MODE_ESCAPED = 'escaped';

/** Sizes and clear-heights per kind: jumpHeight is the jump apex a turkey needs to clear it. */
const GEOMETRY = {
  [KIND_HAY]: { width: 58, height: 42, jumpHeight: 34 },
  [KIND_FENCE]: { width: 66, height: 48, jumpHeight: 40 },
  [KIND_OVEN]: { width: 64, height: 88, jumpHeight: 999 }, // far too tall to hop: change lanes
  [KIND_KNIFE]: { width: 56, height: 16, jumpHeight: 0 }, // flies at head height instead
  [KIND_CORN]: { width: 30, height: 40, jumpHeight: 0 },
  [KIND_PUMPKIN]: { width: 46, height: 38, jumpHeight: 0 },
};
const DANGER_KINDS = new Set([KIND_HAY, KIND_FENCE, KIND_OVEN, KIND_KNIFE]);

export class World {
  constructor(seed = 1) {
    this.best = 0;
    this.reset(seed);
  }

  reset(seed = 1) {
    this.random = makeRandom(seed);
    this.mode = MODE_TITLE;
    this.time = 0;
    this.distance = 0;
    this.score = 0;
    this.hearts = START_HEARTS;
    this.speed = START_SPEED;
    this.scrollPx = 0;
    this.turkey = { lane: 1, laneFloat: 1, jumpY: 0, vy: 0, grounded: true, runPhase: 0 };
    this.farmer = { gap: FARMER_START_GAP, laneFloat: 1, laneTarget: 1, retarget: 0, lunge: 0 };
    this.entities = [];
    this.particles = [];
    this.popups = [];
    this.events = [];
    this.invulnerable = 0;
    this.shake = 0;
    this.lastSwapAt = -10;
    this.nextSpawnIn = 26; // metres until the next pattern is placed
    this.dustTimer = 0;
    this.leafTimer = 0;
    this.endTimer = 0;
  }

  get stage() {
    if (this.distance >= STAGE_THREE_AT) return 2;
    if (this.distance >= STAGE_TWO_AT) return 1;
    return 0;
  }

  startRun() {
    const best = this.best;
    const seed = (Math.random() * 1e9) >>> 0;
    this.reset(seed);
    this.best = best;
    this.mode = MODE_PLAYING;
  }

  /** Place one spawn pattern just off the right edge. Patterns always leave a way through. */
  spawnPattern() {
    const stage = this.stage;
    const x = VIEW.width + 90;
    const roll = this.random.next();
    const openLane = this.random.int(0, LANE_COUNT - 1);

    if (roll < 0.16) {
      // A snack trail in one lane: three corns, the middle one tossed in the air.
      for (let i = 0; i < 3; i += 1) {
        this.addEntity(KIND_CORN, openLane, x + i * 52, i === 1 ? 74 : 0);
      }
      return;
    }
    if (roll < 0.24 && stage >= 1) {
      // A pumpkin worth real points, sometimes with a knife thrown over it.
      this.addEntity(KIND_PUMPKIN, openLane, x, 0);
      if (stage >= 2 && this.random.chance(0.5)) this.addEntity(KIND_KNIFE, openLane, x + 190, 0);
      return;
    }
    // Trouble: one or two lanes blocked, never all three.
    const kinds = [KIND_HAY, KIND_FENCE];
    if (stage >= 1) kinds.push(KIND_KNIFE);
    if (stage >= 1) kinds.push(KIND_HAY, KIND_FENCE);
    if (stage >= 2) kinds.push(KIND_OVEN, KIND_KNIFE, KIND_OVEN);
    const blocked = this.random.chance(0.45) ? 2 : 1;
    const lanes = [0, 1, 2].filter((lane) => lane !== openLane);
    if (this.random.chance(0.5)) lanes.reverse();
    for (let i = 0; i < blocked; i += 1) {
      const kind = this.random.pick(kinds);
      this.addEntity(kind, lanes[i], x + (kind === KIND_KNIFE ? this.random.range(0, 60) : 0), 0);
    }
    // A reward for taking the open lane.
    if (this.random.chance(0.55)) this.addEntity(KIND_CORN, openLane, x + 30, this.random.chance(0.4) ? 74 : 0);
  }

  addEntity(kind, lane, x, airHeight) {
    const geo = GEOMETRY[kind];
    this.entities.push({
      kind, lane, x,
      width: geo.width, height: geo.height, jumpHeight: geo.jumpHeight,
      airHeight, passed: false, gone: false,
      spin: this.random.range(0, Math.PI * 2),
      extraSpeed: kind === KIND_KNIFE ? 130 : 0,
    });
  }

  burst(x, y, count, color, shape, spread = 130) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x, y,
        vx: this.random.range(-spread, spread),
        vy: this.random.range(-spread - 60, 20),
        life: 0, maxLife: this.random.range(0.35, 0.8),
        size: this.random.range(2.5, 5.5),
        color, shape,
        spin: this.random.range(0, Math.PI * 2),
      });
    }
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 0 });
  }

  /**
   * Advance the world by dt seconds. `control` carries edge-triggered actions:
   * { up, down, jump } — each true only on the step the player pressed it.
   */
  step(dt, control = {}) {
    this.time += dt;
    this.updateParticles(dt);
    this.updatePopups(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    if (this.mode === MODE_TITLE) {
      this.turkey.runPhase += dt * 2.2; // idle bob and tail-wag on the title screen
      this.spawnLeaf(dt);
      return;
    }
    if (this.mode === MODE_CAUGHT || this.mode === MODE_ESCAPED) {
      this.endTimer += dt;
      this.farmer.gap = Math.max(FARMER_GRAB_GAP - 6, this.farmer.gap - dt * 30);
      return;
    }

    // --- the run itself -------------------------------------------------
    const metres = this.speed * dt;
    this.distance += metres;
    this.score += metres * SCORE_PER_METER;
    this.speed = Math.min(MAX_SPEED, START_SPEED + (this.distance / 100) * SPEED_GAIN);
    this.scrollPx += metres * PIXELS_PER_METER;
    this.turkey.runPhase += dt * (6 + this.speed * 0.9);

    if (this.invulnerable > 0) this.invulnerable -= dt;

    this.moveTurkey(dt, control);
    this.moveFarmer(dt);
    this.spawnAndScroll(dt, metres);
    this.checkEncounters();
    this.spawnDust(dt);
    this.spawnLeaf(dt);

    if (this.distance >= ESCAPE_METERS) {
      this.mode = MODE_ESCAPED;
      this.endTimer = 0;
      this.finishScore();
      this.events.push('escaped');
      this.burst(TURKEY_X + 30, 300, 26, '#eda93c', 'leaf');
    }
  }

  moveTurkey(dt, control) {
    const turkey = this.turkey;
    if (control.up && turkey.lane > 0) {
      turkey.lane -= 1;
      this.lastSwapAt = this.time;
      this.events.push('swap');
    }
    if (control.down && turkey.lane < LANE_COUNT - 1) {
      turkey.lane += 1;
      this.lastSwapAt = this.time;
      this.events.push('swap');
    }
    const swapRate = dt / LANE_SWAP_SECONDS;
    if (turkey.laneFloat < turkey.lane) turkey.laneFloat = Math.min(turkey.lane, turkey.laneFloat + swapRate);
    if (turkey.laneFloat > turkey.lane) turkey.laneFloat = Math.max(turkey.lane, turkey.laneFloat - swapRate);

    if (control.jump && turkey.grounded) {
      turkey.vy = JUMP_VELOCITY;
      turkey.grounded = false;
      this.events.push('jump');
    }
    if (!turkey.grounded) {
      turkey.vy -= GRAVITY * dt;
      turkey.jumpY += turkey.vy * dt;
      if (turkey.jumpY <= 0) {
        turkey.jumpY = 0;
        turkey.vy = 0;
        turkey.grounded = true;
        this.burst(TURKEY_X + 20, this.turkeyGroundY() + 4, 5, '#c9a15f', 'dust', 70);
      }
    }
  }

  /** The turkey's ground line right now, interpolated between the outer lanes. */
  turkeyGroundY() {
    const span = LANE_Y[LANE_COUNT - 1] - LANE_Y[0];
    return LANE_Y[0] + span * (this.turkey.laneFloat / (LANE_COUNT - 1));
  }

  moveFarmer(dt) {
    const farmer = this.farmer;
    farmer.retarget -= dt;
    if (farmer.retarget <= 0) {
      farmer.retarget = 0.55;
      farmer.laneTarget = this.turkey.lane; // he reads the turkey's lane a beat late
    }
    const swapRate = dt / (LANE_SWAP_SECONDS * 1.7);
    if (farmer.laneFloat < farmer.laneTarget) farmer.laneFloat = Math.min(farmer.laneTarget, farmer.laneFloat + swapRate);
    if (farmer.laneFloat > farmer.laneTarget) farmer.laneFloat = Math.max(farmer.laneTarget, farmer.laneFloat - swapRate);

    const creep = FARMER_CREEP * (this.stage === 2 ? 1.5 : 1);
    farmer.gap += (FARMER_RECOVER - creep) * dt;
    farmer.gap = Math.min(FARMER_MAX_GAP, farmer.gap);
    farmer.lunge = farmer.gap < 110 ? Math.min(1, farmer.lunge + dt * 3) : Math.max(0, farmer.lunge - dt * 2);

    if (farmer.gap <= FARMER_GRAB_GAP) this.getCaught("The farmer's hand closes on a tail feather…");
  }

  spawnAndScroll(dt, metres) {
    this.nextSpawnIn -= metres;
    if (this.nextSpawnIn <= 0) {
      this.spawnPattern();
      const base = this.stage === 0 ? 30 : this.stage === 1 ? 25 : 20.5;
      this.nextSpawnIn = base * this.random.range(0.75, 1.25) * (START_SPEED / this.speed + 0.55);
    }
    const scroll = this.speed * PIXELS_PER_METER * dt;
    for (const entity of this.entities) {
      entity.x -= scroll + entity.extraSpeed * dt;
      if (entity.kind === KIND_KNIFE) entity.spin += dt * 9;
      if (entity.x + entity.width < -80) entity.gone = true;
    }
    this.entities = this.entities.filter((entity) => !entity.gone);
  }

  /** Collisions, pickups and near misses, checked once a step against every live entity. */
  checkEncounters() {
    const turkey = this.turkey;
    const turkeyLane = Math.round(turkey.laneFloat);
    const turkeyLeft = TURKEY_X - TURKEY_WIDTH / 2 + 10;
    const turkeyRight = TURKEY_X + TURKEY_WIDTH / 2 - 6;

    for (const entity of this.entities) {
      if (entity.gone) continue;
      const overlapX = entity.x < turkeyRight && entity.x + entity.width > turkeyLeft;
      const sameLane = entity.lane === turkeyLane;

      if (!entity.passed && entity.x + entity.width < turkeyLeft) {
        entity.passed = true;
        if (sameLane && DANGER_KINDS.has(entity.kind)) {
          const jumpedIt = JUMPABLE.has(entity.kind) && turkey.jumpY > 12;
          const dodgedLate = this.time - this.lastSwapAt < 0.35;
          if (jumpedIt || dodgedLate || entity.kind === KIND_KNIFE) {
            this.score += SCORE_NEAR_MISS;
            this.popup(TURKEY_X + 44, this.turkeyGroundY() - 110, 'CLOSE! +5', '#fff3b0');
            this.events.push('near');
          }
        }
        continue;
      }
      if (!overlapX || !sameLane) continue;

      if (entity.kind === KIND_CORN || entity.kind === KIND_PUMPKIN) {
        const airborneSnack = entity.airHeight > 0;
        const reached = airborneSnack ? turkey.jumpY > 38 : turkey.jumpY < 52;
        if (!reached) continue;
        entity.gone = true;
        const points = entity.kind === KIND_CORN ? SCORE_CORN : SCORE_PUMPKIN;
        this.score += points;
        this.popup(entity.x + 14, this.turkeyGroundY() - entity.airHeight - 84, `+${points}`, '#ffd93c');
        this.burst(entity.x + entity.width / 2, this.turkeyGroundY() - entity.airHeight - 24, 6, '#ffd93c', 'spark');
        if (entity.kind === KIND_PUMPKIN) {
          this.farmer.gap = Math.min(FARMER_MAX_GAP, this.farmer.gap + 26);
          this.popup(TURKEY_X + 30, this.turkeyGroundY() - 128, 'FARMER SLIPS!', '#ffb35c');
        }
        this.events.push(entity.kind);
        continue;
      }

      // Something dangerous in the turkey's lane, at the turkey's x.
      let hit = false;
      if (entity.kind === KIND_KNIFE) {
        // The knife flies at head height: it connects unless the turkey is at the very top
        // of a jump, where its body has risen clear of the blade's line.
        const bodyTop = turkey.jumpY + 62; // turkey height above its ground line
        const bodyBottom = turkey.jumpY;
        hit = bodyBottom < 58 && bodyTop > 40;
      } else {
        hit = turkey.jumpY < entity.jumpHeight - 8;
      }
      if (hit && this.invulnerable <= 0) this.stumble(entity);
    }
  }

  stumble(entity) {
    this.hearts -= 1;
    this.invulnerable = INVULNERABLE_SECONDS;
    this.shake = 11;
    this.farmer.gap = Math.max(FARMER_GRAB_GAP - 4, this.farmer.gap - FARMER_STUMBLE_GAIN);
    this.burst(TURKEY_X + 26, this.turkeyGroundY() - 44, 12, '#e8ddc8', 'feather');
    this.popup(TURKEY_X + 30, this.turkeyGroundY() - 118, 'OUCH!', '#ff9d8a');
    this.events.push('stumble');
    entity.gone = true; // the thing that tripped the turkey is behind it now
    if (this.hearts <= 0) this.getCaught('One stumble too many — the farmer has his bird.');
  }

  getCaught(reason) {
    if (this.mode !== MODE_PLAYING) return;
    this.mode = MODE_CAUGHT;
    this.endTimer = 0;
    this.caughtReason = reason;
    this.finishScore();
    this.events.push('caught');
  }

  finishScore() {
    const total = Math.floor(this.score);
    this.score = total;
    if (total > this.best) this.best = total;
  }

  spawnDust(dt) {
    if (!this.turkey.grounded) return;
    this.dustTimer -= dt;
    if (this.dustTimer <= 0) {
      this.dustTimer = 0.09;
      this.particles.push({
        x: TURKEY_X - 18, y: this.turkeyGroundY() + 2,
        vx: -this.random.range(30, 80), vy: -this.random.range(4, 30),
        life: 0, maxLife: this.random.range(0.3, 0.55),
        size: this.random.range(2, 4.5), color: '#c9a15f', shape: 'dust',
        spin: 0,
      });
    }
  }

  spawnLeaf(dt) {
    this.leafTimer -= dt;
    if (this.leafTimer <= 0) {
      this.leafTimer = this.random.range(0.5, 1.4);
      this.particles.push({
        x: VIEW.width + 20, y: this.random.range(30, 260),
        vx: -this.random.range(40, 95), vy: this.random.range(8, 30),
        life: 0, maxLife: this.random.range(2.5, 4.5),
        size: this.random.range(3.5, 6.5),
        color: this.random.pick(['#e07b2a', '#c1442e', '#eda93c']),
        shape: 'leaf', spin: this.random.range(0, 6),
      });
    }
  }

  updateParticles(dt) {
    for (const particle of this.particles) {
      particle.life += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.shape === 'feather' || particle.shape === 'dust') particle.vy += 260 * dt;
      if (particle.shape === 'leaf') particle.spin += dt * 2.4;
    }
    this.particles = this.particles.filter((particle) => particle.life < particle.maxLife && particle.x > -40);
  }

  updatePopups(dt) {
    for (const popup of this.popups) {
      popup.life += dt;
      popup.y -= 34 * dt;
    }
    this.popups = this.popups.filter((popup) => popup.life < 0.95);
  }
}
