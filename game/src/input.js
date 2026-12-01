// Prism Breaker — keyboard and mouse input, one job: turn raw events into
// "move left/right", "action pressed this frame" and a pointer x position.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered: cleared once per frame by the loop
    this.pointerX = null;
    this.pointerActive = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerActive = false;
    });

    canvas.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.pointerActive = true;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.pointerActive = true;
      this.pressed.add('PointerDown');
    });
  }

  // -1 (left) .. +1 (right) from held keys.
  axis() {
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA');
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  endFrame() {
    this.pressed.clear();
  }
}
