// Prism Breaker — boot and the main loop. Screens: title -> playing ->
// paused / game over, with instant restart. ?shot=<scene> renders one
// deterministic frame for screenshots instead of starting the loop.

import { SoundBank } from './audio.js';
import { VIEW } from './config.js';
import { createState, startGame, update } from './engine.js';
import { Input } from './input.js';
import { buildWave } from './level.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const state = createState();
const input = new Input(canvas);
const sound = new SoundBank();
// Exposed for play-testing only; the game never reads it back.
window.__prismState = state;

// The title screen shows a full wave behind it so the game reads at a glance.
state.bricks = buildWave(1, state.rng);

canvas.addEventListener('pointerdown', () => {
  sound.ensure();
  if (state.screen === 'title') {
    startGame(state);
    sound.startMusic();
  }
});

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.wasPressed('Enter', 'Space')) {
    sound.ensure();
    if (state.screen === 'title') {
      startGame(state);
      sound.startMusic();
    } else if (state.screen === 'gameover') {
      startGame(state);
      sound.startMusic();
    }
  }
  if (input.wasPressed('KeyR') && (state.screen === 'gameover' || state.screen === 'playing')) {
    sound.ensure();
    startGame(state);
    sound.startMusic();
  }
  if (input.wasPressed('KeyP') && (state.screen === 'playing' || state.screen === 'paused')) {
    state.screen = state.screen === 'playing' ? 'paused' : 'playing';
  }
  if (input.wasPressed('KeyM')) {
    sound.ensure();
    sound.toggleMute();
  }

  update(state, dt, input, sound);
  draw(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotMode) {
  // Screenshot mode: one fixed frame, no loop, no audio.
  const ok = stageShot(shotMode, ctx);
  if (!ok) {
    document.title = 'Prism Breaker — unknown shot';
    window.__shotReady = true;
  }
} else {
  document.title = 'Prism Breaker — a neon arcade game';
  requestAnimationFrame(frame);
}

// Keep the canvas crisp on hidpi displays without changing its game size.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height, 1.4);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
