// Keyboard + mouse + touch input. Discrete actions go in a queue the sim drains
// once per tick; held keys (sprint) are readable live. No dependencies.
export class Input {
  constructor(el) {
    this.q = [];
    this.held = new Set();
    this.el = el;
    this._onKeyDown = (e) => {
      if (e.repeat) return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') this.push('left');
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') this.push('right');
      else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { this.push('jump'); e.preventDefault(); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') this.push('duck');
      else if (k === 'Shift') this.held.add('sprint');
      else if (k === 'p' || k === 'P' || k === 'Escape') this.push('pause');
      else if (k === 'm' || k === 'M') this.push('mute');
      else if (k === 'r' || k === 'R') this.push('restart');
      else if (k === 'Enter') this.push('start');
      else if (k === 'c' || k === 'C') this.push('mode');
    };
    this._onKeyUp = (e) => { if (e.key === 'Shift') this.held.delete('sprint'); };
    this._onDown = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (y < 0.82) {
        if (x < 0.33) this.push('left');
        else if (x > 0.67) this.push('right');
        else this.push('jump');
      } else {
        this.push('duck');
      }
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    el.addEventListener('pointerdown', this._onDown);
  }
  push(a) { if (this.q.length < 24) this.q.push(a); }
  drain() { const out = this.q; this.q = []; return out; }
  sprintHeld() { return this.held.has('sprint'); }
  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.el.removeEventListener('pointerdown', this._onDown);
  }
}
