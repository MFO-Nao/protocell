// ============================================================
// Thermocline : zone elliptique derivante, source d'energie passive.
//
// Cycle de vie : naissance (intensite 0) → pic → extinction.
// Courbe : sin(PI × age/maxAge)  [0 → 1 → 0]
// ============================================================

import { CONFIG } from '../config.js';

export class Thermocline {
  constructor(x, y, worldW, worldH) {
    this.x = x;
    this.y = y;

    const [rxMin, rxMax] = CONFIG.thermoclineRxRange;
    const [ryMin, ryMax] = CONFIG.thermoclineRyRange;
    this.baseRx = rxMin + Math.random() * (rxMax - rxMin);
    this.baseRy = ryMin + Math.random() * (ryMax - ryMin);

    const angle = Math.random() * Math.PI * 2;
    const spd   = CONFIG.thermoclineSpeed * (0.5 + Math.random() * 0.5);
    this.vx = Math.cos(angle) * spd;
    this.vy = Math.sin(angle) * spd;

    this.angle     = Math.random() * Math.PI * 2;
    this.angleRate = (Math.random() - 0.5) * 0.003;

    this.age         = 0;
    this.maxAge      = CONFIG.thermoclineMaxAge * (0.8 + Math.random() * 0.4);
    this.deformPhase = Math.random() * Math.PI * 2;
  }

  get intensity() {
    return Math.sin(Math.PI * this.age / this.maxAge);
  }

  get isDead() { return this.age >= this.maxAge; }

  get rx() {
    return this.baseRx * (1 + Math.sin(this.deformPhase + this.age * 0.008) * 0.1);
  }

  get ry() {
    return this.baseRy * (1 + Math.cos(this.deformPhase + this.age * 0.011) * 0.1);
  }

  contains(px, py) {
    const dx  = px - this.x;
    const dy  = py - this.y;
    const cos = Math.cos(-this.angle);
    const sin = Math.sin(-this.angle);
    const lx  = dx * cos - dy * sin;
    const ly  = dx * sin + dy * cos;
    return (lx / this.rx) ** 2 + (ly / this.ry) ** 2 <= 1;
  }

  update(worldW, worldH) {
    this.age++;
    this.angle += this.angleRate;
    this.x += this.vx;
    this.y += this.vy;

    const margin = Math.max(this.rx, this.ry);
    if (this.x - margin < 0)       { this.x = margin;          this.vx =  Math.abs(this.vx); }
    if (this.x + margin > worldW)  { this.x = worldW - margin; this.vx = -Math.abs(this.vx); }
    if (this.y - margin < 0)       { this.y = margin;          this.vy =  Math.abs(this.vy); }
    if (this.y + margin > worldH)  { this.y = worldH - margin; this.vy = -Math.abs(this.vy); }
  }

  draw(ctx) {
    const i = this.intensity;
    if (i <= 0.01) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.scale(1, this.ry / this.rx);

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.rx);
    grad.addColorStop(0,    `rgba(255, 240,  90, ${0.60 * i})`);
    grad.addColorStop(0.30, `rgba(255, 200,  50, ${0.42 * i})`);
    grad.addColorStop(0.60, `rgba(255, 130,  20, ${0.22 * i})`);
    grad.addColorStop(0.85, `rgba(255,  80,   5, ${0.08 * i})`);
    grad.addColorStop(1,    'rgba(255,  40,   0, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.rx, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
