// Boot and main loop for Wattle on the Run.
// Owns the canvas, the clock and the wiring between input, world, sound and drawing; the world
// itself (world.js) knows nothing of the browser, and the drawing (render.js) changes nothing.

import { VIEW } from './config.js';
import { Input, ACTION_CONFIRM, ACTION_DOWN, ACTION_JUMP, ACTION_MUTE, ACTION_UP } from './input.js';
import { SoundBank } from './audio.js';
import { World, MODE_CAUGHT, MODE_ESCAPED, MODE_PLAYING, MODE_TITLE } from './world.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = new Input(canvas);
const sound = new SoundBank();
const world = new World(20261127);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') ?? 7) || 7;

let viewScale = 1;
let viewOffsetX = 0;
let viewOffsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  viewScale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  viewOffsetX = (canvas.width - VIEW.width * viewScale) / 2;
  viewOffsetY = (canvas.height - VIEW.height * viewScale) / 2;
}
window.addEventListener('resize', resize);
resize();

function announce(message) {
  if (status) status.textContent = message;
}

const EVENT_SOUNDS = {
  jump: () => sound.jump(),
  swap: () => sound.laneSwap(),
  corn: () => sound.collectCorn(),
  pumpkin: () => sound.collectPumpkin(),
  near: () => sound.nearMiss(),
  stumble: () => sound.stumble(),
  caught: () => sound.caught(),
  escaped: () => sound.escaped(),
};

let lastMode = world.mode;
let modeAge = 0;

function handleModeEdges(dt) {
  modeAge += dt;
  if (world.mode !== lastMode) {
    lastMode = world.mode;
    modeAge = 0;
    input.clear();
    if (world.mode === MODE_CAUGHT) announce(`Caught! Final score ${Math.floor(world.score)}. Press space to run again.`);
    if (world.mode === MODE_ESCAPED) announce(`Escaped! Final score ${Math.floor(world.score)}. Press space to run again.`);
    if (world.mode === MODE_PLAYING) announce('Running! Dodge the ovens and knives, grab corn, reach Freedom Woods.');
  }
}

function readControl() {
  return {
    up: input.consume(ACTION_UP),
    down: input.consume(ACTION_DOWN),
    jump: input.consume(ACTION_JUMP),
  };
}

let previousTime = performance.now();
const shotMode = Boolean(shotName);

function drawFrame() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#1d1208';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOffsetX, viewOffsetY);
  drawScene(ctx, world);
}

function frame(now) {
  const dt = Math.min(0.05, (now - previousTime) / 1000);
  previousTime = now;

  if (shotMode) {
    // The staged scene is held exactly as shots.js left it: draw, never step.
    drawFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (input.consume(ACTION_MUTE)) {
    sound.unlock();
    announce(sound.toggleMute() ? 'Sound off.' : 'Sound on.');
  }

  if (world.mode === MODE_TITLE) {
    world.step(dt, {});
    if (modeAge > 0.3 && (input.consume(ACTION_CONFIRM) || input.consumeClick())) {
      sound.unlock();
      sound.click();
      world.startRun();
    }
  } else if (world.mode === MODE_PLAYING) {
    world.step(dt, readControl());
    if (input.consumeClick()) {
      // A click during the run is a jump, for mouse-only players.
      world.step(0, { jump: true });
    }
  } else {
    world.step(dt, {});
    if (modeAge > 0.5 && (input.consume(ACTION_CONFIRM) || input.consumeClick())) {
      sound.unlock();
      sound.click();
      world.startRun();
    }
  }

  for (const eventName of world.events.splice(0)) {
    const play = EVENT_SOUNDS[eventName];
    if (play) play();
  }
  sound.updateMusic(dt, world.mode === MODE_PLAYING);
  handleModeEdges(dt);

  drawFrame();

  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage a deterministic scene and hold it, redrawing the same frame.
  import('./shots.js').then(({ stageShot }) => {
    stageShot(shotName, world, shotSeed);
    lastMode = world.mode;
    announce(`Screenshot scene: ${shotName}`);
    requestAnimationFrame(frame);
  });
} else {
  announce('Wattle on the Run. Press space or click to start the escape.');
  requestAnimationFrame(frame);
}
