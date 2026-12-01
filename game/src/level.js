// Prism Breaker — wave layouts. Each wave is a pattern of bricks; later waves
// add rows, hard bricks, sliding movers and prism bricks that split the ball.

import { BRICK, FIELD_TOP, KIND, KIND_HP, ROW_COLORS, WALL } from './config.js';
import { int, pick, range } from './random.js';

const COLUMNS = 10;

function brickAt(col, row, kind) {
  const x = WALL.left + col * (BRICK.width + BRICK.gap);
  const y = FIELD_TOP + row * (BRICK.height + BRICK.gap);
  return {
    x,
    y,
    width: BRICK.width,
    height: BRICK.height,
    kind,
    hp: KIND_HP[kind],
    maxHp: KIND_HP[kind],
    color: ROW_COLORS[row % ROW_COLORS.length],
    // Movers slide sideways; buildWave sets their phase from the seeded stream.
    slide: 0,
    slideSpeed: 0,
    slideRange: 0,
    baseX: x,
    alive: true,
  };
}

// Pattern recipes: a function of (row, col) returning a kind or null (no brick).
const PATTERNS = [
  // Wave 1: solid wall, a gentle warm-up.
  () => 'normal',
  // Wave 2: checkerboard with a hard spine.
  (row, col) => (col === 4 || col === 5 ? 'hard' : (row + col) % 2 === 0 ? 'normal' : null),
  // Wave 3: diamond fortress, prism bricks at the points.
  (row, col) => {
    const d = Math.abs(col - 4.5) + Math.abs(row - 2);
    if (d === 0) return 'prism';
    if (d <= 1) return 'hard';
    if (d <= 2.5) return 'normal';
    return null;
  },
  // Wave 4: sliding rows — every second row is movers.
  (row, col) => (row % 2 === 1 ? 'mover' : col % 3 === 0 ? 'hard' : 'normal'),
  // Wave 5: prism cross through a hard frame.
  (row, col) => {
    if (row === 0 || row === 5 || col === 0 || col === 9) return 'hard';
    if (row === 2 || col === 4 || col === 5) return 'prism';
    return 'normal';
  },
];

export function buildWave(wave, rng) {
  const rows = Math.min(4 + Math.floor((wave - 1) / 2), 6);
  const pattern = PATTERNS[(wave - 1) % PATTERNS.length];
  const bricks = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < COLUMNS; col++) {
      let kind = pattern(row, col);
      if (!kind) continue;
      // Sprinkle bonus bricks (they always drop a power-up) and, from wave 2,
      // a few extra prisms so the split-ball payoff stays in reach.
      const roll = rng();
      if (kind === 'normal' && roll < 0.08) kind = 'bonus';
      else if (kind === 'normal' && wave >= 2 && roll < 0.16) kind = 'prism';
      const brick = brickAt(col, row, kind);
      // Movers get their own slide phase from the seeded stream, not Math.random.
      if (kind === 'mover') {
        brick.slide = range(rng, -1, 1);
        brick.slideSpeed = range(rng, 40, 90);
        brick.slideRange = range(rng, 20, 46);
      }
      bricks.push(brick);
    }
  }
  return bricks;
}

// A wave's starting ball speed, rising with the wave and capped in config.
export function waveBallSpeed(wave, baseSpeed, perWave, maxSpeed) {
  return Math.min(maxSpeed, baseSpeed + (wave - 1) * perWave);
}

// Where the ball waits before launch: glued above the paddle, centred.
export function servePosition(paddle) {
  return { x: paddle.x + paddle.width / 2, y: paddle.y - 12 };
}

export function randomLaunchAngle(rng) {
  // Upwards, 35–55 degrees off vertical so no serve is a straight drop.
  const tilt = range(rng, -0.6, 0.6);
  const angle = -Math.PI / 2 + tilt;
  return { vx: Math.cos(angle), vy: Math.sin(angle) };
}

export function waveTitle(wave) {
  return `WAVE ${wave}`;
}

export function waveBonus(wave) {
  return 250 * wave;
}

// Small helpers the engine uses when it needs a brick's centre.
export function brickCenter(brick) {
  return { x: brick.x + brick.width / 2, y: brick.y + brick.height / 2 };
}

export function randomBonusKind(rng) {
  return pick(rng, ['wide', 'multi', 'laser', 'slow', 'wide', 'multi', 'laser', 'slow', 'life']);
}

export function randomDropKind(rng) {
  // Most broken bricks drop nothing; ~1 in 7 drops a capsule.
  if (rng() > 0.14) return null;
  return pick(rng, ['wide', 'multi', 'laser', 'slow', 'wide', 'multi', 'laser']);
}

export { int };
