// ============================================================
// World : conteneur principal de la simulation.
// ============================================================

import { CONFIG }      from '../config.js';
import { UPGRADES }    from '../upgrades.js';
import { Cell }        from '../entities/Cell.js';
import { Resource }    from '../entities/Resource.js';
import { EnemyCell }   from '../entities/EnemyCell.js';
import { Thermocline } from '../entities/Thermocline.js';
import { clamp }       from '../utils/math.js';

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');

    this.cells        = [];
    this.resources    = [];
    this.enemies      = [];
    this.thermoclines = [];

    this.tick            = 0;
    this.paused          = false;
    this.speedMultiplier = 1;

    this.deathCount     = 0;
    this.birthCount     = 0;
    this.sacrificeCount = 0;
    this.predationCount = 0;
    this.enemyKillCount = 0;
    this.maxGeneration  = 0;
    this.maxPopReached  = 0;

    this.gameOver     = false;
    this.everHadCells = false;
    this.feedCooldown = 0;

    this.popHistory      = [];
    this.cellScale       = CONFIG.cellScaleMax;
    this.targetCellScale = CONFIG.cellScaleMax;
    this.upgrades        = { feed: 0, speed: 0, longevity: 0 };

    // Cache vivants — null = invalide (recalcul au prochain livingCount())
    this._liveCount = null;
    // Grille spatiale des ressources — reconstruite chaque tick
    this._resGrid     = null;
    this._resGridSize = 44;

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.width  = this.canvas.width;
    this.height = this.canvas.height;
  }

  populate(cellCount = CONFIG.initialCellCount) {
    this.cells        = [];
    this.resources    = [];
    this.enemies      = [];
    this.thermoclines = [];

    this.deathCount     = 0;
    this.birthCount     = 0;
    this.sacrificeCount = 0;
    this.predationCount = 0;
    this.enemyKillCount = 0;
    this.maxGeneration  = 0;
    this.maxPopReached  = cellCount;
    this.popHistory     = [];
    this.tick           = 0;
    this.gameOver       = false;
    this.everHadCells   = true;
    this.feedCooldown   = 0;
    this.cellScale       = CONFIG.cellScaleMax;
    this.targetCellScale = CONFIG.cellScaleMax;
    this.upgrades = { feed: 0, speed: 0, longevity: 0, thermocline: 0 };
    this._liveCount = null;

    const margin = 50;
    for (let i = 0; i < cellCount; i++) {
      this.cells.push(new Cell(
        margin + Math.random() * (this.width  - margin * 2),
        margin + Math.random() * (this.height - margin * 2)
      ));
    }
    for (let i = 0; i < CONFIG.initialResources; i++) {
      this.resources.push(new Resource(
        Math.random() * this.width,
        Math.random() * this.height
      ));
    }
  }

  // ----- Actions joueur -------------------------------------

  feedAt(x, y) {
    if (this.gameOver || this.feedCooldown > 0) return false;
    const bonus = this.upgrades.feed * UPGRADES.feed.perLevel;
    const total = CONFIG.feedClusterSize + bonus;
    for (let i = 0; i < total; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist  = Math.random() * CONFIG.feedClusterSpread * Math.sqrt(Math.random());
      this.resources.push(new Resource(
        x + Math.cos(angle) * dist,
        y + Math.sin(angle) * dist
      ));
    }
    this.feedCooldown = CONFIG.feedCooldownTicks;
    return true;
  }

  buyUpgrade(key) {
    const def = UPGRADES[key];
    if (!def) return false;
    const lvl = this.upgrades[key];
    if (lvl >= def.maxLevel) return false;
    const cost   = def.costs[lvl];
    const living = this.cells.filter(c => c.alive);
    if (living.length <= cost) return false;
    const indices = new Set();
    while (indices.size < cost) {
      indices.add(Math.floor(Math.random() * living.length));
    }
    indices.forEach(i => living[i].sacrifice());
    this.sacrificeCount += cost;
    this._liveCount = null;
    this.upgrades[key]++;
    return true;
  }

  // ----- Boucle de simulation -------------------------------

  step() {
    if (this.paused || this.gameOver) return;
    for (let s = 0; s < this.speedMultiplier; s++) {
      this.tick++;
      if (this.feedCooldown > 0) this.feedCooldown--;

      this._liveCount = null;       // invalider le cache en debut de tick

      this._spawnNaturalResources();
      this._updateResources();
      this._buildResourceGrid();    // grille spatiale avant _updateCells
      this._updateCells();
      this._handleReproduction();
      this._updateThermoclines();
      this._applyThermoclineEnergy();
      this._spawnEnemies();
      this._updateEnemies();
      this._handleAllyAttack();
      this._cleanup();
      this._liveCount = null;       // invalider apres cleanup (morts retires)
      this._updateScale();
      this._checkGameOver();
      this._recordHistory();
    }
  }

  // ----- Grille spatiale des ressources ----------------------
  // Reduit _tryEat de O(n*m) a O(1) par cellule.
  // Cle entiere : (gx << 14) | (gy & 0x3FFF) — supporte jusqu'a 655 000 px

  _buildResourceGrid() {
    const gs   = this._resGridSize;
    const grid = {};
    for (const r of this.resources) {
      if (r.consumed) continue;
      const key = (Math.floor(r.x / gs) << 14) | (Math.floor(r.y / gs) & 0x3FFF);
      if (!grid[key]) grid[key] = [];
      grid[key].push(r);
    }
    this._resGrid = grid;
  }

  _spawnNaturalResources() {
    if (Math.random() < CONFIG.resourceSpawnRate
        && this.resources.length < CONFIG.maxResources) {
      this.resources.push(new Resource(
        Math.random() * this.width,
        Math.random() * this.height
      ));
    }
  }

  _updateResources() {
    for (const r of this.resources) r.update();
  }

  _updateCells() {
    for (const c of this.cells) {
      const wasAlive = c.alive;
      c.update(this);
      if (wasAlive && !c.alive && !c.sacrificed) this.deathCount++;
    }
  }

  _handleReproduction() {
    const newborns = [];
    for (const c of this.cells) {
      if (c.canReproduce(this)) {
        const child = c.reproduce();
        newborns.push(child);
        this.birthCount++;
        if (child.genome.generation > this.maxGeneration) {
          this.maxGeneration = child.genome.generation;
        }
      }
    }
    if (newborns.length) {
      this.cells.push(...newborns);
      this._liveCount = null;
    }
  }

  // ---- Thermoclines ----------------------------------------

  _spawnThermocline() {
    const margin = 80;
    const t = new Thermocline(
      margin + Math.random() * (this.width  - margin * 2),
      margin + Math.random() * (this.height - margin * 2),
      this.width,
      this.height
    );
    this.thermoclines.push(t);
    return t;
  }

  _updateThermoclines() {
    for (const t of this.thermoclines) {
      t.update(this.width, this.height);
    }
    this.thermoclines = this.thermoclines.filter(t => !t.isDead);
    const target = this.upgrades.thermocline;
    while (this.thermoclines.length < target) {
      this._spawnThermocline();
    }
  }

  _applyThermoclineEnergy() {
    for (const c of this.cells) {
      if (!c.alive) continue;
      for (const t of this.thermoclines) {
        if (t.contains(c.x, c.y)) {
          c.energy = Math.min(
            CONFIG.maxEnergy,
            c.energy + CONFIG.thermoclineEnergy * t.intensity
          );
        }
      }
    }
  }

  // ---- Spawn des ennemis ----------------------------------

  _spawnEnemies() {
    const pop         = this.livingCount();
    // Max ennemis scale avec la pop : 1 pour 50 cellules, min 3
    const maxEnemies  = Math.max(3, Math.floor(pop / 50));
    const liveEnemies = this.enemies.filter(e => e.alive).length;
    if (liveEnemies >= maxEnemies)                       return;
    if (pop < CONFIG.enemySpawnThreshold)                return;
    if (Math.random() > CONFIG.enemySpawnRate)           return;

    let x, y;
    const edge = Math.floor(Math.random() * 4);
    const r = CONFIG.enemyRadius;
    switch (edge) {
      case 0: x = Math.random() * this.width;  y = -r;               break;
      case 1: x = Math.random() * this.width;  y = this.height + r;  break;
      case 2: x = -r;                           y = Math.random() * this.height; break;
      case 3: x = this.width + r;               y = Math.random() * this.height; break;
    }
    this.enemies.push(new EnemyCell(x, y));
  }

  _updateEnemies() {
    for (const e of this.enemies) e.update(this);
  }

  // ---- Combat : allies -> ennemis -------------------------

  _handleAllyAttack() {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      let dmg = 0;
      for (const c of this.cells) {
        if (!c.alive) continue;
        const dx    = c.x - enemy.x;
        const dy    = c.y - enemy.y;
        const reach = (enemy.radius + c.genome.radius) * 1.1;
        if (dx * dx + dy * dy < reach * reach) {
          dmg += CONFIG.allyCellDps;
        }
      }
      if (dmg > 0) {
        enemy.takeDamage(dmg);
        if (!enemy.alive) this.enemyKillCount++;
      }
    }
  }

  // ---- Nettoyage ------------------------------------------

  _cleanup() {
    this.resources = this.resources.filter(r => !r.consumed);
    this.cells     = this.cells.filter(c => !c.isFinished());
    this.enemies   = this.enemies.filter(e => !e.isFinished());
    const live = this.livingCount();
    if (live > this.maxPopReached) this.maxPopReached = live;
  }

  _updateScale() {
    const pop = this.livingCount();
    const t   = clamp(
      (pop - CONFIG.cellScalePopLow) / (CONFIG.cellScalePopHigh - CONFIG.cellScalePopLow),
      0, 1
    );
    this.targetCellScale = CONFIG.cellScaleMax + (CONFIG.cellScaleMin - CONFIG.cellScaleMax) * t;
    this.cellScale += (this.targetCellScale - this.cellScale) * CONFIG.cellScaleLerpRate;
  }

  _checkGameOver() {
    if (this.livingCount() === 0 && this.everHadCells) {
      this.gameOver = true;
    }
  }

  _recordHistory() {
    if (this.tick % 2 !== 0) return;
    this.popHistory.push(this.livingCount());
    if (this.popHistory.length > CONFIG.popHistoryMax) this.popHistory.shift();
  }

  // ----- Rendu ----------------------------------------------

  render() {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(10, 14, 26, ${1 - CONFIG.trailFade})`;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Thermoclines en premier (derriere tout le reste)
    for (const t of this.thermoclines) t.draw(ctx);

    // LOD bases sur l'echelle courante
    // scale >= 0.85 : LOD 0 (complet)   ~<200 cellules
    // scale >= 0.50 : LOD 1 (sans halo) ~200-400 cellules
    // scale <  0.50 : LOD 2 (point)     ~400+ cellules
    const lod = this.cellScale < 0.50 ? 2 : (this.cellScale < 0.85 ? 1 : 0);

    // Ressources — rendu batch quand il y en a beaucoup (LOD > 0)
    this._drawResources(ctx, lod);

    for (const c of this.cells)   c.draw(ctx, this.cellScale, lod);
    for (const e of this.enemies) e.draw(ctx);
  }

  /**
   * Dessine les ressources.
   * LOD 0 : gradient par ressource (detail complet)
   * LOD 1-2 : deux passes batch (halo unique + coeur), zero gradient cree
   */
  _drawResources(ctx, lod) {
    const scale = this.cellScale;
    if (lod === 0) {
      for (const r of this.resources) r.draw(ctx, scale);
      return;
    }

    // Passe 1 — halo batch (un seul arc semi-transparent par ressource)
    ctx.fillStyle = 'rgba(255, 210, 60, 0.12)';
    ctx.beginPath();
    const haloR = CONFIG.resourceRadius * scale * 4;
    for (const r of this.resources) {
      ctx.moveTo(r.x + haloR, r.y);
      ctx.arc(r.x, r.y, haloR, 0, Math.PI * 2);
    }
    ctx.fill();

    // Passe 2 — coeur batch
    const dotR = Math.max(CONFIG.resourceRadius * scale, 1.2);
    ctx.fillStyle = 'rgba(255, 230, 120, 0.95)';
    ctx.beginPath();
    for (const r of this.resources) {
      ctx.moveTo(r.x + dotR, r.y);
      ctx.arc(r.x, r.y, dotR, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  // ----- Stats ---------------------------------------------

  /** Compte les cellules vivantes — resultat cache jusqu'a invalidation. */
  livingCount() {
    if (this._liveCount === null || this._liveCount === undefined) {
      this._liveCount = 0;
      for (const c of this.cells) if (c.alive) this._liveCount++;
    }
    return this._liveCount;
  }

  enemyCount() {
    return this.enemies.filter(e => e.alive).length;
  }

  averageEnergy() {
    let sum = 0, n = 0;
    for (const c of this.cells) {
      if (c.alive) { sum += c.energy; n++; }
    }
    return n ? sum / n : 0;
  }

  averageTrait(trait) {
    let sum = 0, n = 0;
    for (const c of this.cells) {
      if (c.alive) { sum += c.genome[trait]; n++; }
    }
    return n ? sum / n : 0;
  }
}
