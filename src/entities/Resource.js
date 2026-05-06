// ============================================================
// Resource : pastille de nourriture statique.
// Consommée à la collision avec une cellule (flag `consumed`).
// ============================================================

import { CONFIG } from '../config.js';

export class Resource {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = CONFIG.resourceRadius;
    this.energy = CONFIG.resourceEnergyValue;
    this.consumed = false;
    this.phase = Math.random() * Math.PI * 2;
  }

  update() {
    this.phase += 0.08;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} scale - Multiplicateur de taille (échelle dynamique)
   */
  draw(ctx, scale = 1) {
    const pulse = 0.7 + Math.sin(this.phase) * 0.3;
    const r = this.radius * scale;

    // Halo doré
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 4);
    grad.addColorStop(0, `rgba(255, 200, 80, ${pulse * 0.4})`);
    grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 4, 0, Math.PI * 2);
    ctx.fill();

    // Cœur
    ctx.fillStyle = `rgba(255, 220, 130, ${pulse})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
