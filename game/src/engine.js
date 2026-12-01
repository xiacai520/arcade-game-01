// Prism Breaker — the game state and its physics. No drawing here, no DOM:
// update() advances one frame of play; render.js draws the state it returns.

import {
  BALL,
  GAME,
  KIND,
  KIND_POINTS,
  PADDLE,
  POWER,
  VIEW,
  WALL,
} from './config.js';
import { buildWave, randomBonusKind, randomDropKind, randomLaunchAngle, servePosition, waveBallSpeed, waveBonus } from './level.js';
import { mulberry32, range } from './random.js';

export function createState(seed = 20261201) {
  const rng = mulberry32(seed);
  return {
    screen: 'title', // title | playing | paused | gameover
    rng,
    seed,
    wave: 1,
    score: 0,
    best: 0,
    lives: GAME.startLives,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    bricksBroken: 0,
    balls: [],
    ballServed: false,
    paddle: {
      x: (VIEW.width - PADDLE.width) / 2,
      y: PADDLE.y,
      width: PADDLE.width,
      height: PADDLE.height,
      wideTimer: 0,
      laserTimer: 0,
      laserCooldown: 0,
    },
    bricks: [],
    powerups: [],
    bolts: [],
    particles: [],
    floats: [],
    stars: makeStars(rng),
    shake: 0,
    time: 0,
    waveBanner: 0,
    nextExtraLifeAt: GAME.extraLifeEvery,
    flash: 0,
    message: '',
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: range(rng, 0, VIEW.width),
      y: range(rng, 0, VIEW.height),
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }
  return stars;
}

export function startGame(state) {
  state.screen = 'playing';
  state.wave = 1;
  state.score = 0;
  state.lives = GAME.startLives;
  state.combo = 0;
  state.maxCombo = 0;
  state.comboTimer = 0;
  state.bricksBroken = 0;
  state.powerups = [];
  state.bolts = [];
  state.particles = [];
  state.floats = [];
  state.nextExtraLifeAt = GAME.extraLifeEvery;
  state.paddle.width = PADDLE.width;
  state.paddle.wideTimer = 0;
  state.paddle.laserTimer = 0;
  state.paddle.x = (VIEW.width - state.paddle.width) / 2;
  loadWave(state);
}

export function loadWave(state) {
  state.bricks = buildWave(state.wave, state.rng);
  state.ballServed = false;
  state.balls = [newBall(state, servePosition(state.paddle))];
  state.waveBanner = 1.8;
  state.message = `WAVE ${state.wave}`;
}

function newBall(state, pos) {
  const speed = waveBallSpeed(state.wave, BALL.baseSpeed, BALL.speedPerWave, BALL.maxSpeed);
  return { x: pos.x, y: pos.y, vx: 0, vy: 0, radius: BALL.radius, speed, stuck: true };
}

function launchBall(state, ball) {
  const dir = randomLaunchAngle(state.rng);
  ball.vx = dir.vx * ball.speed;
  ball.vy = dir.vy * ball.speed;
  ball.stuck = false;
}

export function addFloat(state, x, y, text, color = '#eef1ff') {
  state.floats.push({ x, y, text, color, life: 1.1 });
}

export function burst(state, x, y, color, count = 14, speed = 220) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const v = range(state.rng, speed * 0.3, speed);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(state.rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: range(state.rng, 2, 5),
    });
  }
}

function awardScore(state, base, x, y) {
  const multiplier = Math.max(1, state.combo);
  const gained = base * multiplier;
  state.score += gained;
  addFloat(state, x, y, `+${gained}`, '#ffd32a');
  if (state.score >= state.nextExtraLifeAt && state.lives < GAME.maxLives) {
    state.lives += 1;
    state.nextExtraLifeAt += GAME.extraLifeEvery;
    addFloat(state, VIEW.width / 2, 300, 'EXTRA LIFE!', '#2ed573');
  } else if (state.score >= state.nextExtraLifeAt) {
    state.nextExtraLifeAt += GAME.extraLifeEvery;
  }
  return gained;
}

function breakBrick(state, brick, sound) {
  brick.hp -= 1;
  if (brick.hp > 0) {
    sound?.brickHit(true);
    burst(state, brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color, 5, 120);
    return;
  }
  brick.alive = false;
  state.bricksBroken += 1;
  state.combo += 1;
  state.comboTimer = GAME.comboWindowSeconds;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  const cx = brick.x + brick.width / 2;
  const cy = brick.y + brick.height / 2;
  burst(state, cx, cy, brick.color, 18, 260);
  awardScore(state, KIND_POINTS[brick.kind], cx, cy);

  if (brick.kind === KIND.PRISM) {
    sound?.prismSplit();
    splitBalls(state);
    addFloat(state, cx, cy - 22, 'PRISM SPLIT!', '#00e5ff');
  } else {
    sound?.brickHit(false);
  }

  // Drops: bonus bricks always drop, others sometimes.
  const drop = brick.kind === KIND.BONUS ? randomBonusKind(state.rng) : randomDropKind(state.rng);
  if (drop) {
    state.powerups.push({ x: cx, y: cy, vy: 130, kind: drop, width: 44, height: 18 });
  }
}

function splitBalls(state) {
  const source = state.balls.find((b) => !b.stuck) ?? state.balls[0];
  if (!source || state.balls.length >= 5) return;
  const angle = Math.atan2(source.vy, source.vx);
  for (const delta of [-0.45, 0.45]) {
    const speed = source.speed;
    state.balls.push({
      x: source.x,
      y: source.y,
      vx: Math.cos(angle + delta) * speed,
      vy: Math.sin(angle + delta) * speed,
      radius: BALL.radius,
      speed,
      stuck: false,
    });
  }
}

function applyPowerup(state, kind, sound) {
  sound?.powerUp();
  const paddle = state.paddle;
  if (kind === POWER.WIDE) {
    paddle.width = PADDLE.wideWidth;
    paddle.wideTimer = GAME.wideSeconds;
    addFloat(state, paddle.x + paddle.width / 2, paddle.y - 24, 'WIDE PADDLE!', '#2ed573');
  } else if (kind === POWER.MULTI) {
    splitBalls(state);
    addFloat(state, paddle.x + paddle.width / 2, paddle.y - 24, 'MULTI BALL!', '#ff9f43');
  } else if (kind === POWER.LASER) {
    paddle.laserTimer = GAME.laserSeconds;
    addFloat(state, paddle.x + paddle.width / 2, paddle.y - 24, 'LASER ARMED — SPACE FIRES!', '#ff5d8f');
  } else if (kind === POWER.SLOW) {
    for (const ball of state.balls) ball.speed = Math.max(240, ball.speed * 0.7);
    addFloat(state, paddle.x + paddle.width / 2, paddle.y - 24, 'SLOW BALL!', '#1e90ff');
  } else if (kind === POWER.LIFE) {
    if (state.lives < GAME.maxLives) state.lives += 1;
    addFloat(state, paddle.x + paddle.width / 2, paddle.y - 24, '1UP!', '#ffd32a');
  }
}

function fireLaser(state, sound) {
  const paddle = state.paddle;
  if (paddle.laserCooldown > 0) return;
  paddle.laserCooldown = 0.22;
  sound?.laserShot();
  for (const dx of [-paddle.width / 2 + 12, paddle.width / 2 - 12]) {
    state.bolts.push({ x: paddle.x + paddle.width / 2 + dx, y: paddle.y - 6, vy: -620, width: 5, height: 16 });
  }
}

function loseBall(state, sound) {
  state.combo = 0;
  state.comboTimer = 0;
  state.lives -= 1;
  state.shake = 10;
  state.flash = 0.35;
  sound?.loseLife();
  if (state.lives <= 0) {
    state.screen = 'gameover';
    state.best = Math.max(state.best, state.score);
    sound?.gameOver();
    sound?.stopMusic();
    return;
  }
  state.balls = [newBall(state, servePosition(state.paddle))];
  state.ballServed = false;
  state.powerups = [];
  state.bolts = [];
  state.paddle.laserTimer = 0;
}

function circleHitsRect(ball, rect) {
  const nx = Math.max(rect.x, Math.min(ball.x, rect.x + rect.width));
  const ny = Math.max(rect.y, Math.min(ball.y, rect.y + rect.height));
  const dx = ball.x - nx;
  const dy = ball.y - ny;
  return dx * dx + dy * dy <= ball.radius * ball.radius;
}

function bounceOffRect(ball, rect) {
  const prevX = ball.x - ball.vx * 0.016;
  const prevY = ball.y - ball.vy * 0.016;
  const hitFromTop = prevY + ball.radius <= rect.y;
  const hitFromBottom = prevY - ball.radius >= rect.y + rect.height;
  if (hitFromTop || hitFromBottom) ball.vy = -ball.vy;
  else ball.vx = -ball.vx;
  // Nudge out so the next frame does not re-collide the same brick.
  if (hitFromTop) ball.y = rect.y - ball.radius - 0.5;
  else if (hitFromBottom) ball.y = rect.y + rect.height + ball.radius + 0.5;
  else if (prevX < rect.x) ball.x = rect.x - ball.radius - 0.5;
  else ball.x = rect.x + rect.width + ball.radius + 0.5;
}

function updateBall(state, ball, dt, sound) {
  if (ball.stuck) {
    ball.x = state.paddle.x + state.paddle.width / 2;
    ball.y = state.paddle.y - ball.radius - 2;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Walls.
  if (ball.x - ball.radius < WALL.left) {
    ball.x = WALL.left + ball.radius;
    ball.vx = Math.abs(ball.vx);
    sound?.wallHit();
  }
  if (ball.x + ball.radius > WALL.right) {
    ball.x = WALL.right - ball.radius;
    ball.vx = -Math.abs(ball.vx);
    sound?.wallHit();
  }
  if (ball.y - ball.radius < WALL.top) {
    ball.y = WALL.top + ball.radius;
    ball.vy = Math.abs(ball.vy);
    sound?.wallHit();
  }

  // Paddle: angle depends on where the ball lands, so the player aims.
  const paddle = state.paddle;
  if (
    ball.vy > 0 &&
    ball.y + ball.radius >= paddle.y &&
    ball.y - ball.radius <= paddle.y + paddle.height &&
    ball.x >= paddle.x - ball.radius &&
    ball.x <= paddle.x + paddle.width + ball.radius
  ) {
    const offset = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
    const angle = -Math.PI / 2 + Math.max(-1.1, Math.min(1.1, offset * 1.1));
    ball.vx = Math.cos(angle) * ball.speed;
    ball.vy = Math.sin(angle) * ball.speed;
    ball.y = paddle.y - ball.radius - 0.5;
    sound?.paddleHit();
  }

  // Bricks: first live brick the ball overlaps this frame.
  for (const brick of state.bricks) {
    if (!brick.alive) continue;
    if (!circleHitsRect(ball, brick)) continue;
    bounceOffRect(ball, brick);
    breakBrick(state, brick, sound);
    break;
  }
}

function updateMovers(state, dt) {
  for (const brick of state.bricks) {
    if (!brick.alive || brick.kind !== KIND.MOVER) continue;
    brick.slide += dt;
    brick.x = brick.baseX + Math.sin(brick.slide * brick.slideSpeed * 0.02) * brick.slideRange;
  }
}

function updatePowerups(state, dt, sound) {
  const paddle = state.paddle;
  for (const drop of state.powerups) {
    drop.y += drop.vy * dt;
    const caught =
      drop.y + drop.height >= paddle.y &&
      drop.y <= paddle.y + paddle.height &&
      drop.x + drop.width / 2 >= paddle.x &&
      drop.x - drop.width / 2 <= paddle.x + paddle.width;
    if (caught) {
      drop.caught = true;
      applyPowerup(state, drop.kind, sound);
    }
  }
  state.powerups = state.powerups.filter((d) => !d.caught && d.y < VIEW.height + 30);
}

function updateBolts(state, dt, sound) {
  for (const bolt of state.bolts) {
    bolt.y += bolt.vy * dt;
    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      if (
        bolt.x >= brick.x &&
        bolt.x <= brick.x + brick.width &&
        bolt.y >= brick.y &&
        bolt.y <= brick.y + brick.height
      ) {
        bolt.spent = true;
        breakBrick(state, brick, sound);
        break;
      }
    }
  }
  state.bolts = state.bolts.filter((b) => !b.spent && b.y > WALL.top - 40);
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
}

export function update(state, dt, input, sound) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.waveBanner > 0) state.waveBanner = Math.max(0, state.waveBanner - dt);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  updateParticles(state, dt);

  if (state.screen !== 'playing') return;

  const paddle = state.paddle;
  if (paddle.wideTimer > 0) {
    paddle.wideTimer -= dt;
    if (paddle.wideTimer <= 0) paddle.width = PADDLE.width;
  }
  if (paddle.laserTimer > 0) paddle.laserTimer -= dt;
  if (paddle.laserCooldown > 0) paddle.laserCooldown -= dt;

  // Paddle movement: mouse wins when it moved recently, keys otherwise.
  const axis = input.axis();
  if (axis !== 0) {
    paddle.x += axis * PADDLE.speed * dt;
    input.pointerActive = false;
  } else if (input.pointerActive && input.pointerX !== null) {
    paddle.x = input.pointerX - paddle.width / 2;
  }
  paddle.x = Math.max(WALL.left, Math.min(WALL.right - paddle.width, paddle.x));

  if (input.wasPressed('Space', 'Enter')) {
    if (!state.ballServed) {
      state.ballServed = true;
      for (const ball of state.balls) if (ball.stuck) launchBall(state, ball);
    } else if (paddle.laserTimer > 0) {
      fireLaser(state, sound);
    }
  }

  updateMovers(state, dt);
  for (const ball of state.balls) updateBall(state, ball, dt, sound);
  updatePowerups(state, dt, sound);
  updateBolts(state, dt, sound);

  // All balls gone: lose a life (or the game).
  state.balls = state.balls.filter((b) => b.y - b.radius < VIEW.height + 20);
  if (state.balls.length === 0) {
    loseBall(state, sound);
    return;
  }

  // Wave cleared: bonus, then the next wave (the banner announces it).
  if (state.bricks.every((b) => !b.alive)) {
    const bonus = waveBonus(state.wave);
    state.score += bonus;
    addFloat(state, VIEW.width / 2, 300, `WAVE CLEAR +${bonus}`, '#2ed573');
    sound?.waveClear();
    state.wave += 1;
    loadWave(state);
  }
}
