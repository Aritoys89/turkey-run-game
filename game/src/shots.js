// Screenshot scenes for Wattle on the Run, behind ?shot=title|play|kitchen|caught&seed=N.
// Each scene runs the real simulation forward from a seeded world at a fixed step, steered by a
// small autopilot, so the frame is an honest moment of play and the same seed always gives the
// same frame. The play and kitchen scenes use a careful pilot that survives; the caught scene
// uses a careless one that watches only a moment ahead, as a hurried player does.

import { KIND_KNIFE, LANE_COUNT, TURKEY_X } from './config.js';
import { MODE_CAUGHT, MODE_PLAYING } from './world.js';

const STEP = 1 / 60;
const DANGER = new Set(['hay', 'fence', 'oven', 'knife']);

/** The nearest dangerous entity in `lane` that is still ahead of the turkey, or null. */
function threatInLane(world, lane, withinPx) {
  let best = null;
  for (const entity of world.entities) {
    if (entity.lane !== lane || !DANGER.has(entity.kind) || entity.passed) continue;
    const ahead = entity.x - TURKEY_X;
    if (ahead > -40 && ahead < withinPx && (best === null || entity.x < best.x)) best = entity;
  }
  return best;
}

/** Is `lane` clear of danger for the next `withinPx` pixels? */
function laneIsClear(world, lane, withinPx) {
  return threatInLane(world, lane, withinPx) === null;
}

/**
 * One autopilot decision for this step. `careful` pilots look far ahead and keep their hearts;
 * the careless one looks a moment ahead and leaves its lane changes late.
 */
function pilot(world, careful) {
  const turkey = world.turkey;
  const lane = turkey.lane;
  const lookAhead = careful ? 330 : 130;
  const threat = threatInLane(world, lane, lookAhead);

  if (!threat) {
    // Nothing to dodge: drift toward the nearest snack lane when it is safe.
    if (careful && turkey.grounded) {
      for (const entity of world.entities) {
        if ((entity.kind === 'corn' || entity.kind === 'pumpkin') && entity.x > TURKEY_X && entity.x < TURKEY_X + 300) {
          if (entity.lane < lane && laneIsClear(world, entity.lane, 260)) return { up: true };
          if (entity.lane > lane && laneIsClear(world, entity.lane, 260)) return { down: true };
          if (entity.lane === lane && entity.airHeight > 0 && entity.x - TURKEY_X < 120) return { jump: true };
        }
      }
    }
    return {};
  }

  const distanceToThreat = threat.x - TURKEY_X;
  const canJump = threat.kind === 'hay' || threat.kind === 'fence';
  if (canJump && distanceToThreat < 105 && turkey.grounded) return { jump: true };
  if (threat.kind === KIND_KNIFE && distanceToThreat < 60 && turkey.grounded && !careful) return { jump: true };

  // Otherwise change lanes: prefer the clearer side, then the one nearer the middle.
  const options = [];
  if (lane > 0) options.push({ move: { up: true }, lane: lane - 1 });
  if (lane < LANE_COUNT - 1) options.push({ move: { down: true }, lane: lane + 1 });
  options.sort((a, b) => Math.abs(a.lane - 1) - Math.abs(b.lane - 1));
  for (const option of options) {
    if (laneIsClear(world, option.lane, careful ? 300 : 120)) return option.move;
  }
  if (canJump && turkey.grounded) return { jump: true };
  return options.length ? options[0].move : {};
}

function runUntil(world, pilotFn, stopWhen, maxSeconds) {
  const maxSteps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < maxSteps; i += 1) {
    if (stopWhen(world)) return;
    world.step(STEP, pilotFn(world));
  }
}

/**
 * Set `world` to the named scene. Returns nothing; the caller draws the frame.
 * Any name other than play, kitchen or caught stages the title screen.
 */
export function stageShot(name, world, seed) {
  world.reset(seed);
  if (name !== 'play' && name !== 'kitchen' && name !== 'caught') {
    for (let i = 0; i < 150; i += 1) world.step(STEP, {});
    return;
  }
  world.mode = MODE_PLAYING;
  // Stop on a frame that shows the game honestly: a danger on screen to dodge, not a gap.
  const dangerOnScreen = (w) => w.entities.some((e) => DANGER.has(e.kind) && e.x > 570 && e.x < 790);
  if (name === 'play') {
    runUntil(world, (w) => pilot(w, true), (w) => (w.distance > 270 && dangerOnScreen(w)) || w.distance > 430, 120);
  } else if (name === 'kitchen') {
    runUntil(world, (w) => pilot(w, true), (w) => (w.distance > 1100 && dangerOnScreen(w)) || w.distance > 1330, 300);
  } else {
    runUntil(world, (w) => pilot(w, false), (w) => w.mode === MODE_CAUGHT || w.distance > 1250, 300);
    if (world.mode !== MODE_CAUGHT) {
      // The careless pilot somehow survived: take its hearts and let the farm do the rest.
      world.hearts = 1;
      runUntil(world, () => ({}), (w) => w.mode === MODE_CAUGHT, 60);
    }
    // Let the end screen settle for a beat so the frame shows it fully formed.
    for (let i = 0; i < 40; i += 1) world.step(STEP, {});
  }
}
