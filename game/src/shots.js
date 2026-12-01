// Prism Breaker — deterministic screenshot scenes for ?shot=.
// Each scene builds a fixed mid-game state from the seeded stream, renders
// one frame, and raises window.__shotReady so the capture script can shoot.
// Nothing here runs the live loop: the frame you see is the frame you get.

import { GAME, VIEW } from './config.js';
import { burst, createState, addFloat, loadWave, startGame } from './engine.js';
import { draw } from './render.js';
import { mulberry32, range } from './random.js';

function breakSomeBricks(state, count) {
  const alive = state.bricks.filter((b) => b.alive);
  for (let i = 0; i < Math.min(count, alive.length); i++) {
    alive[i].alive = false;
  }
}

function placeBall(state, x, y, vx, vy) {
  const ball = state.balls[0];
  ball.stuck = false;
  ball.x = x;
  ball.y = y;
  ball.vx = vx;
  ball.vy = vy;
  state.ballServed = true;
}

export function stageShot(mode, ctx) {
  const state = createState(20261201);
  if (mode === 'title') {
    // Title over a full, fresh wave so the cover shows the whole field.
    state.bricks = [];
    loadWave(state);
    state.screen = 'title';
    draw(ctx, state);
  } else if (mode === 'play') {
    startGame(state);
    state.wave = 2;
    loadWave(state);
    state.waveBanner = 0; // a staged shot shows the field, not the banner
    breakSomeBricks(state, 10);
    state.score = 1250;
    state.combo = 4;
    state.comboTimer = 2.0;
    state.maxCombo = 4;
    state.lives = 3;
    state.paddle.x = 430;
    placeBall(state, 520, 420, 240, -260);
    burst(state, 400, 230, '#ff9f43', 16, 240);
    burst(state, 620, 150, '#1e90ff', 12, 200);
    addFloat(state, 400, 258, '+200', '#ffd32a');
    draw(ctx, state);
  } else if (mode === 'power') {
    startGame(state);
    state.wave = 3;
    loadWave(state);
    state.waveBanner = 0; // a staged shot shows the field, not the banner
    breakSomeBricks(state, 8);
    state.score = 3420;
    state.combo = 6;
    state.comboTimer = 2.2;
    state.maxCombo = 6;
    state.lives = 2;
    state.paddle.x = 380;
    state.paddle.laserTimer = 7;
    state.paddle.wideTimer = 9;
    state.paddle.width = 176;
    // Three balls in flight: the prism split paying off.
    placeBall(state, 300, 380, -220, -280);
    state.balls.push({ x: 480, y: 300, vx: 200, vy: -300, radius: 7, speed: 380, stuck: false });
    state.balls.push({ x: 640, y: 420, vx: 280, vy: -220, radius: 7, speed: 380, stuck: false });
    state.powerups.push({ x: 520, y: 470, vy: 130, kind: 'multi', width: 44, height: 18 });
    state.bolts.push({ x: 420, y: 520, vy: -620, width: 5, height: 16 });
    state.bolts.push({ x: 520, y: 500, vy: -620, width: 5, height: 16 });
    burst(state, 520, 190, '#a55eea', 18, 260);
    draw(ctx, state);
  } else if (mode === 'gameover') {
    startGame(state);
    state.wave = 4;
    state.score = 4860;
    state.best = 4860;
    state.bricksBroken = 87;
    state.maxCombo = 6;
    state.lives = 0;
    state.bricks = [];
    state.balls = [];
    state.screen = 'gameover';
    draw(ctx, state);
  } else {
    return false;
  }
  // The canvas is painted synchronously above; signal the capture script.
  window.__shotReady = true;
  window.__shotScore = state.score;
  window.__shotTargets = state.bricks.filter((b) => b.alive).length;
  return true;
}

// Keep the seeded stream honest: a shot scene must not depend on wall time.
export function shotSeed() {
  return 20261201;
}

export { GAME, VIEW, mulberry32, range };
