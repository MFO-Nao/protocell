// ============================================================
// Cell : entite principale de la simulation.
// ============================================================

import { CONFIG } from '../config.js';
import { Genome } from '../core/Genome.js';
import { clamp } from '../utils/math.js';

export class Cell {
  constructor(x, y, genome = null) {
    this.x = x;
    this.y = y;
    this.genome = genome ?? new Genome();

    this.vx = (Math.random() - 0.5) * this.genome.maxSpeed;
    this.vy = (Math.random() - 0.5) * this.genome.maxSpeed;

    this.energy     = CONFIG.startingEnergy;
    this.alive      = true;
    this.deathTimer = 0;
    this.spawnTimer = CONFIG.spawnFlashTicks;
    this.reproTimer = CONFIG.reproductionCooldown;

    this.phase      = Math.random() * Math.PI * 2;

    this.sacrificed    = false;
    this.sacrificeTimer = 0;
  }

  // ----- Cycle de vie ---------------------------------------

  update(world) {
    if (!this.alive) {
      this.deathTimer++;
      if (this.sacrificed) this.sacrificeTimer++;
      return;
    }
    if (this.spawnTimer > 0) this.spawnTimer--;
    if (this.reproTimer > 0) this.reproTimer--;

    this._move(world);
    this._consumeEnergy(world);
    this._tryEat(world);

    if (this.energy <= 0) {
      this.alive  = false;
      this.energy = 0;
    }

    this.phase += 0.05;
  }

  canReproduce(world) {
    return this.alive
      && this.reproTimer === 0
      && this.energy >= this.genome.repro
      && Math.random() < CONFIG.reproductionProbability;
  }

  reproduce() {
    this.energy    *= 0.5;
    this.reproTimer = CONFIG.reproductionCooldown;

    const angle  = Math.random() * Math.PI * 2;
    const offset = this.genome.radius * 1.5;
    const child  = new Cell(
      this.x + Math.cos(angle) * offset,
      this.y + Math.sin(angle) * offset,
      new Genome(this.genome)
    );
    child.energy = this.energy;
    return child;
  }

  sacrifice() {
    this.alive         = false;
    this.energy        = 0;
    this.sacrificed    = true;
    this.sacrificeTimer = 0;
  }

  isFinished() {
    return !this.alive && this.deathTimer > CONFIG.deathFadeTicks;
  }

  // ----- Logique interne ------------------------------------

  _move(world) {
    const speedBonus  = 1 + world.upgrades.speed * 0.06;
    const maxSpeedEff = this.genome.maxSpeed * speedBonus;

    this.vx += (Math.random() - 0.5) * CONFIG.jitter;
    this.vy += (Math.random() - 0.5) * CONFIG.jitter;
    this.vx *= CONFIG.friction;
    this.vy *= CONFIG.friction;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > maxSpeedEff) {
      this.vx = (this.vx / speed) * maxSpeedEff;
      this.vy = (this.vy / speed) * maxSpeedEff;
    }

    this.x += this.vx;
    this.y += this.vy;
    this._currentSpeed = speed;

    if (CONFIG.wrapEdges) {
      if (this.x < 0)            this.x += world.width;
      if (this.x > world.width)  this.x -= world.width;
      if (this.y < 0)            this.y += world.height;
      if (this.y > world.height) this.y -= world.height;
    }
  }

  _consumeEnergy(world) {
    const metabReduction = Math.max(0.10, 1 - world.upgrades.longevity * 0.04);
    const sizeRatio      = this.genome.radius / 4;

    this.energy -= CONFIG.baseMetabolism * sizeRatio * sizeRatio * metabReduction;
    this.energy -= (this._currentSpeed ** 2) * CONFIG.movementCostFactor;
  }

  /**
   * Recherche de ressources via la grille spatiale du monde.
   * O(1) au lieu de O(ressources) — reduction massive a grande echelle.
   */
  _tryEat(world) {
    const grid = world._resGrid;
    const gs   = world._resGridSize;
    if (!grid) return;

    const reach0 = this.genome.radius + CONFIG.resourceRadius + 1;
    const gx0 = Math.floor((this.x - reach0) / gs);
    const gx1 = Math.floor((this.x + reach0) / gs);
    const gy0 = Math.floor((this.y - reach0) / gs);
    const gy1 = Math.floor((this.y + reach0) / gs);

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gy = gy0; gy <= gy1; gy++) {
        const bucket = grid[(gx << 14) | (gy & 0x3FFF)];
        if (!bucket) continue;
        for (const r of bucket) {
          if (r.consumed) continue;
          const dx    = r.x - this.x;
          const dy    = r.y - this.y;
          const reach = this.genome.radius + r.radius;
          if (dx * dx + dy * dy < reach * reach) {
            this.energy = Math.min(CONFIG.maxEnergy, this.energy + r.energy);
            r.consumed  = true;
          }
        }
      }
    }
  }

  // ----- Rendu ----------------------------------------------

  _healthHue() {
    const e = clamp(this.energy / CONFIG.maxEnergy, 0, 1);
    return e * 220;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} scale
   * @param {number} lod  0=complet  1=sans halo  2=point simple
   */
  draw(ctx, scale, lod = 0) {
    let alpha = 1;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / CONFIG.deathFadeTicks);
      if (alpha <= 0) return;
    }

    const pulse   = lod < 2 ? 1 + Math.sin(this.phase) * 0.15 : 1;
    let   r       = this.genome.radius * pulse * scale;
    const hHealth = this._healthHue();

    // ---- LOD 2 : point colore, zero gradient --------------------
    if (lod >= 2) {
      ctx.fillStyle = `hsla(${hHealth}, 80%, 60%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(r, 1.5), 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // ---- Aura de sacrifice (tous LOD) ---------------------------
    if (this.sacrificed && this.sacrificeTimer < CONFIG.sacrificeFlashTicks) {
      const t     = 1 - this.sacrificeTimer / CONFIG.sacrificeFlashTicks;
      const auraR = this.genome.radius * scale * (3 + t * 4);
      const auraGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, auraR);
      auraGrad.addColorStop(0, `rgba(255, 50, 50, ${t * 0.6})`);
      auraGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- Anneau de naissance (tous LOD) -------------------------
    if (this.spawnTimer > 0) {
      const t  = this.spawnTimer / CONFIG.spawnFlashTicks;
      r *= (1 - t * 0.5);
      ctx.strokeStyle = `hsla(${hHealth}, 100%, 80%, ${t})`;
      ctx.lineWidth   = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.genome.radius * scale * (1 + t * 2), 0, Math.PI * 2);
      ctx.stroke();
    }

    // ---- LOD 1 : corps + noyau, sans halo radial ----------------
    if (lod >= 1) {
      ctx.fillStyle = `hsla(${hHealth}, 75%, 60%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${this.genome.hue}, 90%, 80%, ${alpha})`;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // ---- LOD 0 : rendu complet avec halos -----------------------
    const halo = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r * 3);
    halo.addColorStop(0, `hsla(${hHealth}, 75%, 60%, ${0.35 * alpha})`);
    halo.addColorStop(1, `hsla(${hHealth}, 75%, 60%, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `hsla(${hHealth}, 75%, 60%, ${alpha})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `hsla(${this.genome.hue}, 90%, 80%, ${alpha})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
