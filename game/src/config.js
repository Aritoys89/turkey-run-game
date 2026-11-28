// Wattle on the Run — tuning constants and the autumn palette.
// Every number the game balances on lives here so world.js and render.js share one truth.

export const VIEW = { width: 960, height: 540 };

/** The three running lanes, as ground-line y coordinates in view space, back lane first. */
export const LANE_Y = [372, 436, 500];
export const LANE_COUNT = 3;

/** Where the turkey runs on screen; the world scrolls past it. */
export const TURKEY_X = 250;
export const TURKEY_WIDTH = 74;
export const TURKEY_HEIGHT = 62;

/** Metres of farm between the coop and Freedom Woods: reach them and the turkey is free. */
export const ESCAPE_METERS = 1500;
/** Stage boundaries in metres: farmyard, orchard, then the farmhouse kitchen yard. */
export const STAGE_TWO_AT = 500;
export const STAGE_THREE_AT = 1000;
export const STAGE_NAMES = ['The Farmyard', 'The Orchard', 'The Kitchen Yard'];

/** Scroll speed: metres per second at the start, the gain per 100 m run, and the cap. */
export const START_SPEED = 7.2;
export const SPEED_GAIN = 0.42;
export const MAX_SPEED = 15.5;
/** How many screen pixels one metre of ground is worth. */
export const PIXELS_PER_METER = 44;

/** Jump physics, in view pixels and seconds. */
export const JUMP_VELOCITY = 660;
export const GRAVITY = 1750;
export const LANE_SWAP_SECONDS = 0.13;

/** The farmer: how far behind the turkey he starts, the grabbing distance, and his creep. */
export const FARMER_START_GAP = 195;
export const FARMER_GRAB_GAP = 64;
export const FARMER_MAX_GAP = 222;
export const FARMER_CREEP = 7.4; // px per second he claws back while the run is clean
export const FARMER_STUMBLE_GAIN = 58; // px he gains when the turkey stumbles
export const FARMER_RECOVER = 8.8; // px per second the turkey wins back at full pace

export const START_HEARTS = 3;
export const INVULNERABLE_SECONDS = 1.25;

export const SCORE_PER_METER = 1;
export const SCORE_CORN = 10;
export const SCORE_PUMPKIN = 25;
export const SCORE_NEAR_MISS = 5;

/** Obstacle kinds. jumpable ones the turkey can hop; the rest must be dodged by lane. */
export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_PUMPKIN = 'pumpkin';
export const JUMPABLE = new Set([KIND_HAY, KIND_FENCE]);

/** Autumn palette, shared by every drawing routine. */
export const PALETTE = {
  skyTop: '#f7b733',
  skyLow: '#fde8c8',
  sun: '#fff3b0',
  cloud: '#fff8ea',
  hillFar: '#d98e4a',
  hillNear: '#b96a35',
  barnRed: '#a63d2f',
  barnRoof: '#6e2a20',
  treeTrunk: '#7a4a21',
  leafOrange: '#e07b2a',
  leafRed: '#c1442e',
  leafGold: '#eda93c',
  ground: '#9c6b30',
  groundDark: '#7d5223',
  groundLight: '#bb843f',
  turkeyBody: '#8a5a33',
  turkeyWing: '#6e4525',
  turkeyTail: '#54402c',
  turkeyNeck: '#7c4f2b',
  turkeyHead: '#96683c',
  beak: '#f2a007',
  wattle: '#d43a2a',
  farmerSkin: '#e8b08a',
  farmerShirt: '#3f6d4e',
  farmerPants: '#4a3b78',
  farmerHat: '#d9a441',
  ovenBody: '#3d3d46',
  ovenDoor: '#23232b',
  ovenGlow: '#ff7b2f',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#7a3b1e',
  cornYellow: '#ffd93c',
  cornHusk: '#5f9e3f',
  pumpkin: '#ef7d1a',
  pumpkinStem: '#5b7d2a',
  ink: '#2e1c10',
  paper: '#fff6e3',
  heart: '#e23b2e',
};
