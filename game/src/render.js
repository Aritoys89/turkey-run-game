// All drawing for Wattle on the Run: hand-drawn-style canvas art, every shape made in code.
// The scene is layered back to front — sky, sun and clouds, hills, stage scenery, the dirt track
// with its three lanes, then entities, the farmer and the turkey — and the HUD and menu screens
// are drawn over the top. Nothing here changes the world; it only reads it.

import {
  ESCAPE_METERS, FARMER_GRAB_GAP, FARMER_MAX_GAP, KIND_CORN, KIND_FENCE, KIND_HAY, KIND_KNIFE,
  KIND_OVEN, KIND_PUMPKIN, LANE_COUNT, LANE_Y, PALETTE as P, STAGE_NAMES, TURKEY_X, VIEW,
} from './config.js';
import { MODE_CAUGHT, MODE_ESCAPED, MODE_PLAYING, MODE_TITLE } from './world.js';

export const SCREEN_TITLE = MODE_TITLE;
export const SCREEN_PLAY = MODE_PLAYING;
export const SCREEN_OVER = MODE_CAUGHT;
export const SCREEN_ESCAPED = MODE_ESCAPED;

const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
const FONT_BODY = 'Verdana, Geneva, sans-serif';

/** Lane depth scale: back lane smaller, front lane full size. */
function laneScale(laneFloat) {
  return 0.8 + 0.1 * laneFloat;
}

function laneY(laneFloat) {
  return LANE_Y[0] + (LANE_Y[LANE_COUNT - 1] - LANE_Y[0]) * (laneFloat / (LANE_COUNT - 1));
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, { size = 20, font = FONT_BODY, color = P.paper, align = 'center', bold = false, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}

function outlinedText(ctx, value, x, y, { size = 40, color = P.paper, outline = P.ink, width = 6 } = {}) {
  ctx.save();
  ctx.font = `bold ${size}px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = width;
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}

// ---------------------------------------------------------------- sky and land

function drawSky(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (world.stage === 2) {
    gradient.addColorStop(0, '#e8903c');
    gradient.addColorStop(0.55, '#f7b733');
  } else {
    gradient.addColorStop(0, P.skyTop);
    gradient.addColorStop(0.55, '#fbd38d');
  }
  gradient.addColorStop(1, P.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun, low and golden.
  ctx.save();
  ctx.fillStyle = P.sun;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(838, 84, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(838, 84, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clouds drift slowest of all.
  ctx.fillStyle = P.cloud;
  const cloudOffset = (world.scrollPx * 0.08) % 480;
  for (let i = 0; i < 3; i += 1) {
    const cx = 140 + i * 330 - cloudOffset + Math.sin(world.time * 0.1 + i) * 6;
    const cy = 56 + (i % 2) * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 4, 36, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38, cy + 5, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills, two depths.
  ctx.fillStyle = P.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 300);
  const hillOffset = (world.scrollPx * 0.2) % 320;
  for (let x = -320; x <= VIEW.width + 320; x += 80) {
    ctx.quadraticCurveTo(x + 40 - hillOffset, 252 + Math.sin((x + hillOffset) * 0.01) * 10, x + 80 - hillOffset, 300);
  }
  ctx.lineTo(VIEW.width, 340);
  ctx.lineTo(0, 340);
  ctx.fill();
  ctx.fillStyle = P.hillNear;
  ctx.fillRect(0, 318, VIEW.width, 30);
}

function drawBarn(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = P.barnRed;
  ctx.fillRect(-52, -86, 104, 86);
  ctx.fillStyle = P.barnRoof;
  ctx.beginPath();
  ctx.moveTo(-62, -86);
  ctx.lineTo(0, -122);
  ctx.lineTo(62, -86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7e2f23';
  ctx.fillRect(-20, -52, 40, 52);
  ctx.strokeStyle = '#f3e2c7';
  ctx.lineWidth = 3;
  ctx.strokeRect(-20, -52, 40, 52);
  ctx.beginPath();
  ctx.moveTo(-20, -52);
  ctx.lineTo(20, 0);
  ctx.moveTo(20, -52);
  ctx.lineTo(-20, 0);
  ctx.stroke();
  ctx.fillStyle = '#f7d774';
  ctx.fillRect(-10, -104, 20, 16);
  ctx.restore();
}

function drawTree(ctx, x, baseY, scale, leafColor) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = P.treeTrunk;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(3, -34, -4, -58);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-3, -44);
  ctx.quadraticCurveTo(-18, -58, -26, -70);
  ctx.moveTo(-3, -50);
  ctx.quadraticCurveTo(12, -62, 20, -74);
  ctx.stroke();
  ctx.fillStyle = leafColor;
  for (const [cx, cy, r] of [[-24, -78, 22], [2, -92, 27], [26, -76, 21], [0, -66, 22]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFarmhouse(ctx, x, baseY, scale) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e8d9bd';
  ctx.fillRect(-120, -150, 240, 150);
  ctx.fillStyle = '#8a4b2a';
  ctx.beginPath();
  ctx.moveTo(-134, -150);
  ctx.lineTo(0, -196);
  ctx.lineTo(134, -150);
  ctx.closePath();
  ctx.fill();
  // Windows with warm light — dinner is cooking in there.
  for (const wx of [-84, 52]) {
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(wx, -118, 44, 48);
    ctx.fillStyle = '#ffca6a';
    ctx.fillRect(wx + 5, -113, 34, 38);
    ctx.strokeStyle = '#5d4028';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + 22, -113);
    ctx.lineTo(wx + 22, -75);
    ctx.stroke();
  }
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(-16, -78, 36, 78);
  // A painted sign over the door.
  ctx.fillStyle = '#fff6e3';
  roundedRect(ctx, -58, -140, 116, 24, 5);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = 'bold 13px ' + FONT_BODY;
  ctx.textAlign = 'center';
  ctx.fillText('TURKEY DINNER →', 0, -127);
  ctx.restore();
}

function drawScenery(ctx, world) {
  const stage = world.stage;
  const baseY = 348;
  if (stage === 0) {
    const off = (world.scrollPx * 0.45) % 620;
    drawBarn(ctx, 700 - off, baseY, 1);
    drawBarn(ctx, 700 - off + 620, baseY, 1);
    drawTree(ctx, 240 - ((world.scrollPx * 0.45) % 900), baseY, 0.9, P.leafOrange);
    drawTree(ctx, 240 - ((world.scrollPx * 0.45) % 900) + 900, baseY, 0.9, P.leafGold);
  } else if (stage === 1) {
    const spacing = 300;
    const off = (world.scrollPx * 0.45) % spacing;
    const colors = [P.leafOrange, P.leafRed, P.leafGold];
    for (let i = 0; i < 5; i += 1) {
      drawTree(ctx, 80 + i * spacing - off, baseY, 1.05, colors[i % 3]);
    }
    // Apples in the orchard canopy.
    ctx.fillStyle = '#c22f1d';
    for (let i = 0; i < 5; i += 1) {
      const tx = 80 + i * spacing - off;
      ctx.beginPath();
      ctx.arc(tx - 14, baseY - 84, 4, 0, Math.PI * 2);
      ctx.arc(tx + 16, baseY - 96, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const off = (world.scrollPx * 0.45) % 980;
    drawFarmhouse(ctx, 560 - off, baseY, 1);
    drawFarmhouse(ctx, 560 - off + 980, baseY, 1);
  }

  // Freedom Woods gate, sliding in over the last stretch of the run.
  const metresLeft = ESCAPE_METERS - world.distance;
  if (metresLeft < 26 || world.mode === MODE_ESCAPED) {
    const gateX = world.mode === MODE_ESCAPED ? 700 : VIEW.width - Math.max(0, 26 - metresLeft) * 40 + 120;
    drawTree(ctx, gateX - 60, 356, 1.5, '#4e7a2e');
    drawTree(ctx, gateX + 90, 356, 1.6, '#5d8a35');
    drawTree(ctx, gateX + 16, 356, 1.25, '#446e28');
    ctx.save();
    ctx.fillStyle = '#6e4525';
    roundedRect(ctx, gateX - 66, 196, 196, 30, 8);
    ctx.fill();
    ctx.fillStyle = P.paper;
    ctx.font = 'bold 16px ' + FONT_BODY;
    ctx.textAlign = 'center';
    ctx.fillText('FREEDOM WOODS', gateX + 32, 212);
    ctx.restore();
  }
}

function drawGround(ctx, world) {
  ctx.fillStyle = P.ground;
  ctx.fillRect(0, 340, VIEW.width, VIEW.height - 340);
  // Lane bands, alternating shades so the lanes read at a glance.
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    const top = lane === 0 ? 340 : LANE_Y[lane - 1] + 16;
    const bottom = lane === LANE_COUNT - 1 ? VIEW.height : LANE_Y[lane] + 16;
    ctx.fillStyle = lane % 2 === 0 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, top, VIEW.width, bottom - top);
  }
  // Scrolling dashes and pebbles sell the speed.
  ctx.fillStyle = P.groundLight;
  const dashOff = world.scrollPx % 90;
  for (let lane = 0; lane < LANE_COUNT; lane += 1) {
    for (let x = -90; x < VIEW.width + 90; x += 90) {
      ctx.fillRect(x - dashOff + (lane % 2) * 34, LANE_Y[lane] + 10, 30, 4);
    }
  }
  ctx.fillStyle = P.groundDark;
  const pebbleOff = (world.scrollPx * 1) % 170;
  for (let i = 0; i < 7; i += 1) {
    const x = i * 170 - pebbleOff + 40;
    const y = 356 + ((i * 53) % 160);
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- creatures

function drawTurkey(ctx, world) {
  const turkey = world.turkey;
  const scale = laneScale(turkey.laneFloat);
  const groundY = laneY(turkey.laneFloat);
  const x = TURKEY_X;
  const y = groundY - turkey.jumpY;
  const running = world.mode === MODE_PLAYING;
  const bob = running && turkey.grounded ? Math.sin(turkey.runPhase) * 2.4 : Math.sin(world.time * 2.4) * 1.6;
  const blink = world.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;

  // Shadow stays on the ground and shrinks as the turkey rises.
  ctx.save();
  ctx.fillStyle = 'rgba(46,28,16,0.3)';
  const shadowScale = Math.max(0.35, 1 - turkey.jumpY / 260);
  ctx.beginPath();
  ctx.ellipse(x, groundY + 8, 40 * scale * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  if (blink) ctx.globalAlpha = 0.35;
  const lean = turkey.grounded ? 0.06 : -0.1;
  ctx.rotate(lean);

  // Tail fan: five broad feathers wagging behind.
  ctx.fillStyle = P.turkeyTail;
  const wag = Math.sin(turkey.runPhase * 0.7) * 0.06;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(-26, -26);
    ctx.rotate(-0.5 + i * 0.26 + wag);
    ctx.beginPath();
    ctx.ellipse(-13, 0, 16, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: a running cycle on the ground, tucked in the air.
  ctx.strokeStyle = '#e08a1e';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 11 : 4;
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.lineTo(-4 + legSwing, 24);
  ctx.lineTo(-2 + legSwing, 26);
  ctx.moveTo(10, 8);
  ctx.lineTo(10 - legSwing, 24);
  ctx.lineTo(12 - legSwing, 26);
  ctx.stroke();

  // Plump body.
  ctx.fillStyle = P.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -16, 35, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a06a3a';
  ctx.beginPath();
  ctx.ellipse(4, -8, 24, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping for balance.
  ctx.save();
  ctx.translate(-2, -20);
  ctx.rotate(Math.sin(turkey.runPhase * 1.4) * 0.28 - 0.15);
  ctx.fillStyle = P.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 12, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, stretched forward — this bird is going somewhere.
  ctx.strokeStyle = P.turkeyNeck;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(22, -30);
  ctx.quadraticCurveTo(34, -40, 38, -46);
  ctx.stroke();
  ctx.fillStyle = P.turkeyHead;
  ctx.beginPath();
  ctx.arc(41, -48, 11.5, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = P.beak;
  ctx.beginPath();
  ctx.moveTo(50, -51);
  ctx.lineTo(63, -47);
  ctx.lineTo(50, -43);
  ctx.closePath();
  ctx.fill();
  // The famous red wattle, wobbling as he runs.
  ctx.fillStyle = P.wattle;
  const wobble = Math.sin(world.time * 9) * 1.6;
  ctx.beginPath();
  ctx.ellipse(47 + wobble * 0.3, -38 + Math.abs(wobble) * 0.4, 4.4, 8, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Eye: determined, or dizzy when caught.
  if (world.mode === MODE_CAUGHT) {
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, -52);
    ctx.lineTo(47, -45);
    ctx.moveTo(47, -52);
    ctx.lineTo(40, -45);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(44, -50, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.ink;
    ctx.beginPath();
    ctx.arc(45.6, -50, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const farmer = world.farmer;
  const scale = laneScale(farmer.laneFloat);
  const groundY = laneY(farmer.laneFloat);
  const x = TURKEY_X - farmer.gap;
  if (x < -90) return; // too far back to see
  const phase = world.time * 11;
  const bob = Math.abs(Math.sin(phase)) * 3;

  ctx.save();
  ctx.fillStyle = 'rgba(46,28,16,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 8, 30 * scale, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, groundY - bob);
  ctx.scale(scale, scale);

  // Legs in overalls, pumping.
  ctx.strokeStyle = P.farmerPants;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const swing = Math.sin(phase) * 13;
  ctx.beginPath();
  ctx.moveTo(-3, -38);
  ctx.lineTo(-3 + swing, -2);
  ctx.moveTo(5, -38);
  ctx.lineTo(5 - swing, -2);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(-8 + swing, -6, 13, 6);
  ctx.fillRect(0 - swing, -6, 13, 6);

  // Shirt torso.
  ctx.fillStyle = P.farmerShirt;
  roundedRect(ctx, -17, -82, 36, 48, 9);
  ctx.fill();
  ctx.fillStyle = P.farmerPants;
  ctx.fillRect(-17, -52, 36, 14);

  // Back arm pumps; front arm reaches for the turkey, knife in hand, when he lunges.
  ctx.strokeStyle = P.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-10, -74);
  ctx.lineTo(-20, -56 + Math.sin(phase) * 6);
  ctx.stroke();
  const reach = 20 + farmer.lunge * 22;
  ctx.beginPath();
  ctx.moveTo(12, -74);
  ctx.lineTo(12 + reach, -64 + Math.sin(phase * 0.5) * 2);
  ctx.stroke();
  // The carving knife in the reaching hand.
  ctx.save();
  ctx.translate(14 + reach, -64);
  ctx.rotate(-0.25 + Math.sin(phase * 0.5) * 0.06);
  ctx.fillStyle = P.knifeHandle;
  ctx.fillRect(0, -3, 10, 6);
  ctx.fillStyle = P.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(30, -1);
  ctx.lineTo(10, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head with a straw hat and a very determined face.
  ctx.fillStyle = P.farmerSkin;
  ctx.beginPath();
  ctx.arc(2, -96, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.farmerHat;
  ctx.beginPath();
  ctx.ellipse(2, -104, 21, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(2, -108, 11, 7, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2;
  ctx.beginPath(); // angry brow
  ctx.moveTo(6, -99);
  ctx.lineTo(13, -96);
  ctx.stroke();
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(10, -94, 1.9, 0, Math.PI * 2);
  ctx.fill();
  if (farmer.lunge > 0.4) { // shouting mouth
    ctx.beginPath();
    ctx.ellipse(11, -87, 3.4, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // A speech bubble when he is close enough to taste victory.
  if (farmer.lunge > 0.55 && world.mode === MODE_PLAYING) {
    ctx.save();
    ctx.fillStyle = '#fff6e3';
    roundedRect(ctx, x + 18, groundY - 168 * scale, 118, 30, 9);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 30, groundY - 140 * scale);
    ctx.lineTo(x + 22, groundY - 128 * scale);
    ctx.lineTo(x + 44, groundY - 140 * scale);
    ctx.closePath();
    ctx.fill();
    text(ctx, 'COME BACK HERE!', x + 77, groundY - 152 * scale, { size: 13, color: P.ink, bold: true });
    ctx.restore();
  }
}

// ---------------------------------------------------------------- things in the world

function drawHayBale(ctx, x, groundY, s) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = '#e3ac3f';
  ctx.beginPath();
  ctx.ellipse(29, -20, 29, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b9822c';
  ctx.lineWidth = 3;
  for (const r of [15, 9, 4]) {
    ctx.beginPath();
    ctx.ellipse(29, -20, r + 8, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFence(ctx, x, groundY, s) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(4, -48, 8, 48);
  ctx.fillRect(52, -48, 8, 48);
  ctx.fillStyle = '#a06a34';
  ctx.fillRect(0, -42, 66, 9);
  ctx.fillRect(0, -24, 66, 9);
  ctx.fillStyle = '#7c4c22';
  ctx.fillRect(0, -42, 66, 3);
  ctx.restore();
}

function drawOven(ctx, x, groundY, s, time) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = P.ovenBody;
  roundedRect(ctx, 2, -88, 60, 88, 6);
  ctx.fill();
  ctx.fillStyle = '#55555f';
  ctx.fillRect(2, -88, 60, 10);
  // Chimney pipe with a wisp of smoke.
  ctx.fillStyle = '#2c2c33';
  ctx.fillRect(44, -104, 12, 18);
  ctx.fillStyle = 'rgba(255,246,227,0.55)';
  const wisp = (time * 22) % 26;
  ctx.beginPath();
  ctx.ellipse(50, -110 - wisp, 6 + wisp * 0.3, 4 + wisp * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // The glowing door: dinner could be in there. It will not be Wattle.
  ctx.fillStyle = P.ovenDoor;
  roundedRect(ctx, 12, -66, 40, 44, 5);
  ctx.fill();
  const flicker = 0.75 + Math.sin(time * 11) * 0.25;
  ctx.fillStyle = P.ovenGlow;
  ctx.globalAlpha = flicker;
  roundedRect(ctx, 17, -60, 30, 26, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#17171d';
  ctx.fillRect(17, -46, 30, 3);
  // Knobs along the header band.
  ctx.fillStyle = '#c8ccd4';
  for (const kx of [16, 30, 44]) {
    ctx.beginPath();
    ctx.arc(kx, -82, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlyingKnife(ctx, entity, groundY, s) {
  const cx = entity.x + entity.width / 2;
  const cy = groundY - 50 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Motion streaks behind the blade.
  ctx.strokeStyle = 'rgba(255,246,227,0.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(16, -7);
  ctx.lineTo(44, -9);
  ctx.moveTo(16, 6);
  ctx.lineTo(38, 8);
  ctx.stroke();
  ctx.rotate(Math.sin(entity.spin) * 0.35);
  ctx.fillStyle = P.knifeHandle;
  ctx.fillRect(6, -3.5, 13, 7);
  ctx.fillStyle = P.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(6, -5);
  ctx.lineTo(-26, -1);
  ctx.lineTo(-30, 2);
  ctx.lineTo(6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCornCob(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = P.cornHusk;
  ctx.beginPath();
  ctx.ellipse(4, -6, 6, 14, 0.5, 0, Math.PI * 2);
  ctx.ellipse(26, -6, 6, 14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.cornYellow;
  roundedRect(ctx, 6, -38, 18, 36, 8);
  ctx.fill();
  ctx.strokeStyle = '#d9a91f';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    ctx.moveTo(7, -30 + row * 8);
    ctx.lineTo(23, -30 + row * 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPumpkin(ctx, x, groundY, s) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(s, s);
  ctx.fillStyle = P.pumpkin;
  ctx.beginPath();
  ctx.ellipse(23, -17, 23, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cf660f';
  ctx.lineWidth = 2.4;
  for (const off of [-13, 0, 13]) {
    ctx.beginPath();
    ctx.ellipse(23 + off * 0.4, -17, Math.max(3, 10 - Math.abs(off) * 0.4), 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = P.pumpkinStem;
  ctx.fillRect(20, -40, 6, 8);
  ctx.restore();
}

function drawEntity(ctx, world, entity) {
  const groundY = LANE_Y[entity.lane];
  const s = laneScale(entity.lane);
  switch (entity.kind) {
    case KIND_HAY: drawHayBale(ctx, entity.x, groundY, s); break;
    case KIND_FENCE: drawFence(ctx, entity.x, groundY, s); break;
    case KIND_OVEN: drawOven(ctx, entity.x, groundY, s, world.time); break;
    case KIND_KNIFE: drawFlyingKnife(ctx, entity, groundY, s); break;
    case KIND_CORN: drawCornCob(ctx, entity.x, groundY - entity.airHeight, s); break;
    case KIND_PUMPKIN: drawPumpkin(ctx, entity.x, groundY, s); break;
    default: break;
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    const fade = 1 - particle.life / particle.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade) * (particle.shape === 'dust' ? 0.5 : 0.95);
    ctx.translate(particle.x, particle.y);
    ctx.fillStyle = particle.color;
    if (particle.shape === 'feather') {
      ctx.rotate(particle.spin + particle.life * 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, particle.size * 1.5, particle.size * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.shape === 'leaf') {
      ctx.rotate(particle.spin);
      ctx.beginPath();
      ctx.ellipse(0, 0, particle.size, particle.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (particle.shape === 'spark') {
      ctx.beginPath();
      ctx.arc(0, 0, particle.size * fade + 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPopups(ctx, world) {
  for (const popup of world.popups) {
    const alpha = popup.life < 0.6 ? 1 : 1 - (popup.life - 0.6) / 0.35;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `bold 19px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = P.ink;
    ctx.lineJoin = 'round';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- HUD and screens

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = filled ? P.heart : 'rgba(46,28,16,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -3, -7, -12, 0, -6);
  ctx.bezierCurveTo(7, -12, 11, -3, 0, 6);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  // Score, top left.
  ctx.save();
  ctx.fillStyle = 'rgba(46,28,16,0.55)';
  roundedRect(ctx, 14, 12, 196, 64, 10);
  ctx.fill();
  text(ctx, 'SCORE', 30, 30, { size: 12, align: 'left', bold: true, color: '#f7cf7d' });
  text(ctx, String(Math.floor(world.score)).padStart(6, '0'), 30, 56, { size: 25, align: 'left', bold: true });
  text(ctx, `BEST ${String(world.best).padStart(6, '0')}`, 122, 30, { size: 11, align: 'left', color: '#e8d9bd' });

  // Distance and the road to Freedom Woods, top centre.
  ctx.fillStyle = 'rgba(46,28,16,0.55)';
  roundedRect(ctx, 300, 12, 360, 64, 10);
  ctx.fill();
  text(ctx, STAGE_NAMES[world.stage].toUpperCase(), 480, 29, { size: 12, bold: true, color: '#f7cf7d' });
  ctx.fillStyle = 'rgba(255,246,227,0.25)';
  roundedRect(ctx, 322, 44, 316, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fb069';
  const progress = Math.min(1, world.distance / ESCAPE_METERS);
  if (progress > 0.01) {
    roundedRect(ctx, 322, 44, 316 * progress, 12, 6);
    ctx.fill();
  }
  text(ctx, '🌲', 646, 51, { size: 15 });
  text(ctx, `${Math.floor(world.distance)} m / ${ESCAPE_METERS} m`, 480, 68, { size: 12.5, bold: true });

  // Hearts, top right.
  ctx.fillStyle = 'rgba(46,28,16,0.55)';
  roundedRect(ctx, 756, 12, 190, 64, 10);
  ctx.fill();
  text(ctx, 'LIVES', 772, 30, { size: 12, align: 'left', bold: true, color: '#f7cf7d' });
  for (let i = 0; i < 3; i += 1) drawHeart(ctx, 792 + i * 44, 56, 30, i < world.hearts);

  // The farmer meter, bottom left: how close dinner is to catching up.
  const closeness = 1 - (world.farmer.gap - FARMER_GRAB_GAP) / (FARMER_MAX_GAP - FARMER_GRAB_GAP);
  ctx.fillStyle = 'rgba(46,28,16,0.55)';
  roundedRect(ctx, 14, 486, 252, 42, 10);
  ctx.fill();
  text(ctx, 'FARMER', 28, 507, { size: 12, align: 'left', bold: true, color: '#f7cf7d' });
  ctx.fillStyle = 'rgba(255,246,227,0.25)';
  roundedRect(ctx, 108, 499, 140, 15, 7);
  ctx.fill();
  const danger = Math.max(0, Math.min(1, closeness));
  ctx.fillStyle = danger > 0.72 ? '#e23b2e' : danger > 0.45 ? '#ef7d1a' : '#7fb069';
  if (danger > 0.02) {
    roundedRect(ctx, 108, 499, 140 * danger, 15, 7);
    ctx.fill();
  }
  if (danger > 0.72 && Math.floor(world.time * 3) % 2 === 0) {
    text(ctx, 'HE\'S ON YOUR TAIL!', 480, 500, { size: 17, bold: true, color: '#ff6b57' });
  }
  text(ctx, 'M — sound on/off', 946, 522, { size: 11, align: 'right', color: 'rgba(46,28,16,0.75)' });
  ctx.restore();
}

function drawTitleScreen(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(46,24,8,0.28)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.fillStyle = '#a63d2f';
  roundedRect(ctx, 218, 58, 524, 66, 14);
  ctx.fill();
  ctx.strokeStyle = '#f7cf7d';
  ctx.lineWidth = 3;
  roundedRect(ctx, 226, 66, 508, 50, 10);
  ctx.stroke();
  text(ctx, '★ THANKSGIVING EVE ★', 480, 92, { size: 17, bold: true, color: '#ffe9b8' });

  outlinedText(ctx, 'WATTLE ON THE RUN', 480, 176, { size: 62, color: '#fff3d6', outline: '#5d2c12', width: 10 });
  text(ctx, 'The Great Turkey Breakout', 480, 222, { size: 24, font: FONT_DISPLAY, color: '#7a2d16', bold: false });

  ctx.fillStyle = 'rgba(255,246,227,0.92)';
  roundedRect(ctx, 168, 248, 624, 140, 14);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = `16.5px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  const lines = [
    'The oven is hot. The carving knife is sharp. Farmer Hank is',
    'warming up his running boots — and Wattle the turkey has',
    'other plans. Freedom Woods is 1,500 m of farm away.',
    '',
    '↑ ↓  change lane      SPACE  jump      grab 🌽 +10 · 🎃 +25',
    'Dodge ovens and flying knives. Three stumbles and it\'s dinner.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 480, 276 + i * 19));

  const pulse = 0.72 + Math.sin(world.time * 4.2) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#2e5d33';
  roundedRect(ctx, 318, 396, 324, 46, 23);
  ctx.fill();
  text(ctx, '▶  PRESS SPACE OR CLICK TO RUN', 480, 420, { size: 16.5, bold: true, color: '#fff6e3' });
  ctx.globalAlpha = 1;
  if (world.best > 0) text(ctx, `Best escape so far: ${world.best} points`, 480, 472, { size: 14, color: '#5d2c12', bold: true });
  ctx.restore();
}

function drawEndScreen(ctx, world, escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(24,52,20,0.45)' : 'rgba(52,14,8,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  outlinedText(ctx, escaped ? 'YOU ESCAPED!' : 'CAUGHT!', 480, 130, {
    size: 66,
    color: escaped ? '#cdeac0' : '#ffb59d',
    outline: escaped ? '#1d4020' : '#4d130a',
    width: 10,
  });
  text(ctx, escaped
    ? 'Wattle bursts through the gate into Freedom Woods — free, feathered and very much alive.'
    : (world.caughtReason || 'The farmer has his bird.'), 480, 182, { size: 16.5, color: '#fff6e3' });
  if (!escaped) {
    text(ctx, 'Tonight\'s menu has a last-minute change of plans… for Wattle, anyway.', 480, 208, { size: 14.5, color: '#ffd9c4' });
  }

  ctx.fillStyle = 'rgba(255,246,227,0.94)';
  roundedRect(ctx, 318, 238, 324, 128, 14);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = `bold 17px ${FONT_BODY}`;
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 356, 272);
  ctx.fillText('DISTANCE', 356, 306);
  ctx.fillText('BEST', 356, 340);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.floor(world.score)), 604, 272);
  ctx.fillText(`${Math.floor(world.distance)} m`, 604, 306);
  ctx.fillText(String(world.best), 604, 340);

  const pulse = 0.72 + Math.sin(world.time * 4.2) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = escaped ? '#2e5d33' : '#a63d2f';
  roundedRect(ctx, 330, 392, 300, 46, 23);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN — SPACE OR CLICK', 480, 416, { size: 15.5, bold: true, color: '#fff6e3' });
  ctx.restore();
}

/** Draw the whole scene for the world's current mode. */
export function drawScene(ctx, world) {
  ctx.save();
  if (world.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawScenery(ctx, world);
  drawGround(ctx, world);

  // Entities back lane first so nearer things overlap farther ones.
  const sorted = [...world.entities].sort((a, b) => a.lane - b.lane);
  for (const entity of sorted) drawEntity(ctx, world, entity);

  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawParticles(ctx, world);

  if (world.mode !== MODE_TITLE) drawHud(ctx, world);
  if (world.mode === MODE_PLAYING || world.mode === MODE_CAUGHT || world.mode === MODE_ESCAPED) drawPopups(ctx, world);
  if (world.mode === MODE_TITLE) drawTitleScreen(ctx, world);
  if (world.mode === MODE_CAUGHT) drawEndScreen(ctx, world, false);
  if (world.mode === MODE_ESCAPED) drawEndScreen(ctx, world, true);
  ctx.restore();
}
