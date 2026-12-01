// Prism Breaker — all drawing. One canvas, one draw(state) entry point:
// the field, the HUD (score top, lives in a corner, wave number), and the
// title / pause / game-over overlays. Nothing here changes game state.

import { HUD_HEIGHT, KIND, PALETTE, PADDLE, POWER_COLORS, POWER_LABELS, VIEW, WALL } from './config.js';

const FONT = (px, weight = 700) => `${weight} ${px}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
const MONO = (px) => `700 ${px}px "Consolas", "SF Mono", Menlo, monospace`;

function drawBackground(ctx, state) {
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Twinkling starfield.
  for (const star of state.stars) {
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cdd6ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // Playfield frame.
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(WALL.left, WALL.top, WALL.right - WALL.left, VIEW.height - WALL.top - 12);
}

function drawHud(ctx, state) {
  ctx.textBaseline = 'middle';
  // Score, top left.
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(13);
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 20, 20);
  ctx.fillStyle = PALETTE.text;
  ctx.font = MONO(26);
  ctx.fillText(String(state.score).padStart(6, '0'), 20, 44);
  // Wave, top centre.
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(13);
  ctx.textAlign = 'center';
  ctx.fillText('WAVE', VIEW.width / 2, 20);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = MONO(26);
  ctx.fillText(String(state.wave), VIEW.width / 2, 44);
  // Lives (credits) top right, as paddle icons.
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(13);
  ctx.textAlign = 'right';
  ctx.fillText('LIVES', VIEW.width - 20, 20);
  for (let i = 0; i < state.lives; i++) {
    const x = VIEW.width - 24 - i * 26;
    ctx.fillStyle = i === 0 ? PALETTE.danger : '#ff8fb0';
    roundRect(ctx, x - 20, 34, 20, 7, 3);
    ctx.fill();
  }
  // Combo meter under the score when a combo is running.
  if (state.combo >= 2) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd32a';
    ctx.font = FONT(16);
    ctx.fillText(`COMBO x${state.combo}`, 20, 70);
    ctx.fillStyle = '#3a4270';
    ctx.fillRect(20, 80, 120, 5);
    ctx.fillStyle = '#ffd32a';
    ctx.fillRect(20, 80, 120 * (state.comboTimer / 2.5), 5);
  }
  // Active power-up timers, under the lives in the top-right corner.
  let timerY = 70;
  ctx.textAlign = 'right';
  ctx.font = FONT(13);
  if (state.paddle.laserTimer > 0) {
    ctx.fillStyle = '#ff5d8f';
    ctx.fillText(`LASER ${Math.ceil(state.paddle.laserTimer)}s`, VIEW.width - 20, timerY);
    timerY += 18;
  }
  if (state.paddle.wideTimer > 0) {
    ctx.fillStyle = '#2ed573';
    ctx.fillText(`WIDE ${Math.ceil(state.paddle.wideTimer)}s`, VIEW.width - 20, timerY);
  }
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBricks(ctx, state) {
  for (const brick of state.bricks) {
    if (!brick.alive) continue;
    const glow = brick.kind === 'prism' ? 14 : brick.kind === 'bonus' ? 10 : 6;
    ctx.save();
    ctx.shadowColor = brick.color;
    ctx.shadowBlur = glow;
    ctx.fillStyle = brick.color;
    roundRect(ctx, brick.x, brick.y, brick.width, brick.height, 5);
    ctx.fill();
    ctx.restore();
    // Hard bricks show a crack line and a darker core; hp 2 reads at a glance.
    if (brick.kind === 'hard') {
      ctx.fillStyle = 'rgba(7,10,26,0.45)';
      roundRect(ctx, brick.x + 6, brick.y + 6, brick.width - 12, brick.height - 12, 4);
      ctx.fill();
      if (brick.hp === 1) {
        ctx.strokeStyle = 'rgba(238,241,255,0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(brick.x + 14, brick.y + 4);
        ctx.lineTo(brick.x + 38, brick.y + 13);
        ctx.lineTo(brick.x + 30, brick.y + 22);
        ctx.stroke();
      }
    }
    if (brick.kind === 'prism') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      const cx = brick.x + brick.width / 2;
      const cy = brick.y + brick.height / 2;
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy + 6);
      ctx.lineTo(cx - 8, cy + 6);
      ctx.closePath();
      ctx.fill();
    }
    if (brick.kind === 'bonus') {
      ctx.fillStyle = '#070a1a';
      ctx.font = FONT(13);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', brick.x + brick.width / 2, brick.y + brick.height / 2 + 1);
    }
    if (brick.kind === 'mover') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = FONT(11);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('‹ ›', brick.x + brick.width / 2, brick.y + brick.height / 2 + 1);
    }
  }
}

function drawPaddle(ctx, state) {
  const paddle = state.paddle;
  ctx.save();
  ctx.shadowColor = paddle.laserTimer > 0 ? '#ff5d8f' : '#00e5ff';
  ctx.shadowBlur = 12;
  const gradient = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.width, 0);
  gradient.addColorStop(0, '#00e5ff');
  gradient.addColorStop(0.5, '#7c5cff');
  gradient.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = gradient;
  roundRect(ctx, paddle.x, paddle.y, paddle.width, paddle.height, 7);
  ctx.fill();
  ctx.restore();
  if (paddle.laserTimer > 0) {
    ctx.fillStyle = '#ff5d8f';
    ctx.fillRect(paddle.x + 8, paddle.y - 8, 5, 8);
    ctx.fillRect(paddle.x + paddle.width - 13, paddle.y - 8, 5, 8);
  }
}

function drawBalls(ctx, state) {
  for (const ball of state.balls) {
    ctx.save();
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, state) {
  for (const drop of state.powerups) {
    ctx.save();
    ctx.shadowColor = POWER_COLORS[drop.kind];
    ctx.shadowBlur = 10;
    ctx.fillStyle = POWER_COLORS[drop.kind];
    roundRect(ctx, drop.x - drop.width / 2, drop.y, drop.width, drop.height, 9);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#070a1a';
    ctx.font = FONT(11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(POWER_LABELS[drop.kind], drop.x, drop.y + drop.height / 2 + 1);
  }
}

function drawBolts(ctx, state) {
  ctx.save();
  ctx.shadowColor = '#ff5d8f';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffd7e6';
  for (const bolt of state.bolts) {
    roundRect(ctx, bolt.x - bolt.width / 2, bolt.y, bolt.width, bolt.height, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = FONT(17);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function overlayPanel(ctx, y, height) {
  ctx.fillStyle = 'rgba(7,10,26,0.82)';
  ctx.fillRect(0, y, VIEW.width, height);
  ctx.strokeStyle = PALETTE.panelLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(VIEW.width, y);
  ctx.moveTo(0, y + height);
  ctx.lineTo(VIEW.width, y + height);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  overlayPanel(ctx, 150, 340);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = VIEW.width / 2;
  ctx.save();
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#eafcff';
  ctx.font = FONT(64);
  ctx.fillText('PRISM BREAKER', cx, 210);
  ctx.restore();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT(18);
  ctx.fillText('— a neon brick-breaker with a splitting twist —', cx, 258);
  ctx.fillStyle = PALETTE.text;
  ctx.font = FONT(17);
  ctx.fillText('Smash every brick. Prism bricks split your ball in two.', cx, 312);
  ctx.fillText('Chain breaks to raise your COMBO multiplier (up to x8).', cx, 340);
  ctx.fillText('Catch falling capsules: WIDE · MULTI · LASER · SLOW · 1UP.', cx, 368);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(15);
  ctx.fillText('← → or A / D to move · mouse works too · SPACE to launch / fire', cx, 412);
  ctx.fillText('P pause · M mute · R instant restart', cx, 436);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = FONT(20);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS ENTER OR CLICK TO START', cx, 472);
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.font = FONT(15);
    ctx.fillText(`BEST SCORE ${state.best}`, cx, 500);
  }
}

function drawPaused(ctx) {
  overlayPanel(ctx, 250, 140);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = FONT(40);
  ctx.fillText('PAUSED', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(16);
  ctx.fillText('Press P to resume', VIEW.width / 2, 348);
}

function drawGameOver(ctx, state) {
  overlayPanel(ctx, 150, 340);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = FONT(52);
  ctx.fillText('GAME OVER', cx, 210);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(15);
  ctx.fillText('FINAL SCORE', cx, 268);
  ctx.fillStyle = PALETTE.text;
  ctx.font = MONO(48);
  ctx.fillText(String(state.score), cx, 312);
  ctx.fillStyle = PALETTE.text;
  ctx.font = FONT(18);
  ctx.fillText(`Wave reached: ${state.wave}    Bricks smashed: ${state.bricksBroken}    Best combo: x${state.maxCombo}`, cx, 368);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(16);
  ctx.fillText(state.score >= state.best && state.score > 0 ? '★ New best score! ★' : `Best score: ${state.best}`, cx, 404);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = FONT(20);
  if (Math.sin(state.time * 4) > -0.2) ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', cx, 452);
}

function drawWaveBanner(ctx, state) {
  if (state.waveBanner <= 0 || state.screen !== 'playing') return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveBanner);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT(44);
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, VIEW.height / 2 - 40);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT(16);
  ctx.fillText('Clear every brick to advance', VIEW.width / 2, VIEW.height / 2 + 4);
  ctx.restore();
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state);
  drawBricks(ctx, state);
  drawPowerups(ctx, state);
  drawBolts(ctx, state);
  drawPaddle(ctx, state);
  drawBalls(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,93,143,${state.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawWaveBanner(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'paused') drawPaused(ctx);
  if (state.screen === 'gameover') drawGameOver(ctx, state);
  ctx.restore();
}
