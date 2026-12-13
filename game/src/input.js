// input.js — keyboard, mouse, dan sentuh disatukan jadi niat permainan:
// tahan = isi tenaga lempar / gulung senar, lepas = lempar / kendurkan,
// ketuk = sentak joran saat sambaran, angka = ganti spot, B = toko, L = log.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.holding = false;       // tombol utama sedang ditahan
    this.holdStartedAt = 0;
    this.pointer = { x: 900, y: 300 };
    this.pressed = new Set();   // niat sesaat, dikonsumsi tiap frame
    this.bindPointer();
    this.bindKeys();
  }

  toGameCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * this.canvas.width,
      y: (event.clientY - rect.top) / rect.height * this.canvas.height,
    };
  }

  bindPointer() {
    this.canvas.addEventListener('pointermove', (e) => { this.pointer = this.toGameCoords(e); });
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointer = this.toGameCoords(e);
      this.beginHold();
    });
    const release = (e) => { this.pointer = this.toGameCoords(e); this.endHold(); };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', () => this.endHold());
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindKeys() {
    const holdKeys = new Set([' ', 'ArrowUp', 'w', 'W']);
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (holdKeys.has(e.key)) { e.preventDefault(); this.beginHold(); return; }
      const key = e.key.toLowerCase();
      if (key === '1') this.pressed.add('spot0');
      else if (key === '2') this.pressed.add('spot1');
      else if (key === '3') this.pressed.add('spot2');
      else if (key === 'b') this.pressed.add('shop');
      else if (key === 'l') this.pressed.add('log');
      else if (key === 'p' || key === 'escape') this.pressed.add('pause');
      else if (key === 'r') this.pressed.add('restart');
      else if (key === 'enter') this.pressed.add('confirm');
      else if (key === 'arrowleft' || key === 'a') this.pressed.add('left');
      else if (key === 'arrowright' || key === 'd') this.pressed.add('right');
    });
    window.addEventListener('keyup', (e) => {
      if (holdKeys.has(e.key)) { e.preventDefault(); this.endHold(); }
    });
  }

  beginHold() {
    if (this.holding) return;
    this.holding = true;
    this.holdStartedAt = performance.now();
    this.pressed.add('hold-start');
  }

  endHold() {
    if (!this.holding) return;
    this.holding = false;
    this.pressed.add('hold-end');
  }

  // Ambil niat sesaat frame ini lalu kosongkan.
  consume() {
    const intents = this.pressed;
    this.pressed = new Set();
    return intents;
  }
}
