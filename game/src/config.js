// Prism Breaker — shared constants and the neon palette.
// One file, one job: every number the game tunes lives here.

export const VIEW = { width: 960, height: 640 };
export const HUD_HEIGHT = 56;
export const FIELD_TOP = 92;

export const PADDLE = {
  width: 116,
  height: 14,
  y: 596,
  speed: 620, // px per second at full key press
  wideWidth: 176,
  wideSeconds: 12,
};

export const BALL = {
  radius: 7,
  baseSpeed: 340,
  maxSpeed: 560,
  speedPerWave: 22,
};

export const BRICK = { width: 84, height: 26, gap: 8 };
export const WALL = { left: 16, right: 944, top: FIELD_TOP };

// Brick kinds. "prism" is the signature: breaking one splits the ball in two.
export const KIND = {
  NORMAL: 'normal',
  HARD: 'hard',
  PRISM: 'prism',
  MOVER: 'mover',
  BONUS: 'bonus',
};

export const KIND_POINTS = { normal: 50, hard: 100, prism: 150, mover: 120, bonus: 80 };
export const KIND_HP = { normal: 1, hard: 2, prism: 1, mover: 1, bonus: 1 };

// Row colours, top row first: the field reads as a prism spectrum.
export const ROW_COLORS = ['#ff5d8f', '#ff9f43', '#ffd32a', '#2ed573', '#1e90ff', '#a55eea'];

// Falling power-up capsule kinds.
export const POWER = {
  WIDE: 'wide', // wider paddle
  MULTI: 'multi', // one extra ball
  LASER: 'laser', // paddle guns for a while
  SLOW: 'slow', // ball slows down
  LIFE: 'life', // +1 credit, rare
};
export const POWER_COLORS = {
  wide: '#2ed573',
  multi: '#ff9f43',
  laser: '#ff5d8f',
  slow: '#1e90ff',
  life: '#ffd32a',
};
export const POWER_LABELS = {
  wide: 'WIDE',
  multi: 'MULTI',
  laser: 'LASER',
  slow: 'SLOW',
  life: '1UP',
};

export const GAME = {
  startLives: 3,
  maxLives: 5,
  comboWindowSeconds: 2.5,
  comboCap: 8,
  extraLifeEvery: 5000,
  waveClearBonus: 250,
  laserSeconds: 10,
  slowSeconds: 8,
};

export const PALETTE = {
  background: '#070a1a',
  panel: '#0d1230',
  panelLine: '#232a55',
  text: '#eef1ff',
  dim: '#8b93b8',
  accent: '#00e5ff',
  danger: '#ff5d8f',
  gold: '#ffd32a',
};
