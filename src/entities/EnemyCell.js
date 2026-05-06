// ============================================================
// EnemyCell : prédateur envahisseur.
//
// Machine à états :
//   hunting   → se dirige rapidement vers la cellule alliée la plus proche
//   eating    → verrouillée sur la proie, DPS rapide, vitesse réduite
//   digesting → lente et vulnérable, anneau violet visible
//
// Les cellules alliées en contact infligent des DPS passifs (géré dans World).
// L'ennemi meurt si ses HP tombent à 0 ou si sa faim dépasse hungerTimeout.
// ============================================================

import { CONFIG } from '../config.js';

export class EnemyCell {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;

    this.hp      = CONFIG.enemyMaxHp;
    this.radius  = CONFIG.enemyRadius;

    // Machine à états
    this.state       = 'hunting';  // 'hunting' | 'eating' | 'digesting'
    this.prey        = null;       // Référence à la Cell ciblée
    this.digestTimer = 0;
    this.hungerTimer = 0;          // Ticks sans manger → mort par famine

    // Animation
    this.phase     = Math.random() * Math.PI * 2;
    this.flashTimer = 0;           // Bref flash blanc quand touché

    // Cycle de vie
    this.alive      = true;
    this.deathTimer = 0;
    this.killCount  = 0;           // Cellules alliées dévorées
  }

  // ─── Boucle principale ────────────────────────────────────

  update(world) {
    if (!this.alive) {
      this.deathTimer++;
      return;
    }

    this.phase += 0.07;
    if (this.flashTimer > 0) this.flashTimer--;

    switch (this.state) {
      case 'hunting':   this._hunt(world);   break;
      case 'eating':    this._eat(world);    break;
      case 'digesting': this._digest(world); break;
    }
  }

  // ─── États ───────────────────────────────────────────────

  _hunt(world) {
    this.hungerTimer++;
    if (this.hungerTimer > CONFIG.enemyHungerTimeout) {
      this.alive = false;   // famine
      return;
    }

    // Trouver la cellule alliée vivante la plus proche
    let nearest = null;
    let minDist2 = Infinity;
    for (const c of world.cells) {
      if (!c.alive) continue;
      const dx = c.x - this.x;
      const dy = c.y - this.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < minDist2) { minDist2 = d2; nearest = c; }
    }

    if (!nearest) return;

    const dist = Math.sqrt(minDist2) || 0.1;
    const nx = (nearest.x - this.x) / dist;
    const ny = (nearest.y - this.y) / dist;

    // Accélération vers la cible
    this.vx += nx * 0.35;
    this.vy += ny * 0.35;

    // Plafonner la vitesse
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.enemySpeed) {
      this.vx = (this.vx / speed) * CONFIG.enemySpeed;
      this.vy = (this.vy / speed) * CONFIG.enemySpeed;
    }

    this._applyPosition(world);

    // Contact → passer en mode manger
    const contactDist = this.radius + nearest.genome.radius;
    if (dist < contactDist * 0.95) {
      this.state = 'eating';
      this.prey  = nearest;
    }
  }

  _eat(world) {
    // Proie morte ou déjà consommée ailleurs
    if (!this.prey || !this.prey.alive) {
      this._startDigestion();
      return;
    }

    // Se verrouiller sur la proie (la suivre)
    const dx   = this.prey.x - this.x;
    const dy   = this.prey.y - this.y;
    const dist = Math.hypot(dx, dy) || 0.1;
    const pullSpeed = Math.min(dist, 4);
    this.x += (dx / dist) * pullSpeed;
    this.y += (dy / dist) * pullSpeed;

    // Amortissement fort pendant la mastication
    this.vx *= 0.25;
    this.vy *= 0.25;

    // Infliger les DPS
    this.prey.energy -= CONFIG.enemyDps;

    if (this.prey.energy <= 0) {
      this.prey.energy = 0;
      this.prey.alive  = false;
      this.killCount++;
      world.predationCount++;
      // Regain de HP après un repas
      this.hp = Math.min(CONFIG.enemyMaxHp, this.hp + CONFIG.enemyHpOnKill);
      this._startDigestion();
    }
  }

  _digest(world) {
    // Mouvement très lent
    this.vx *= 0.92;
    this.vy *= 0.92;
    this._applyPosition(world);

    this.digestTimer--;
    if (this.digestTimer <= 0) {
      this.state = 'hunting';
    }
  }

  _startDigestion() {
    this.state       = 'digesting';
    this.digestTimer = CONFIG.enemyDigestTime;
    this.hungerTimer = 0;   // repas pris → compteur faim remis à zéro
    this.prey        = null;
  }

  // ─── Mouvement / position ────────────────────────────────

  _applyPosition(world) {
    this.x += this.vx;
    this.y += this.vy;
    // Bords toriques
    if (this.x < 0)            this.x += world.width;
    if (this.x > world.width)  this.x -= world.width;
    if (this.y < 0)            this.y += world.height;
    if (this.y > world.height) this.y -= world.height;
  }

  // ─── Combat ──────────────────────────────────────────────

  takeDamage(amount) {
    this.hp -= amount;
    this.flashTimer = 6;
    if (this.hp <= 0) {
      this.hp    = 0;
      this.alive = false;
      this.prey  = null;   // libère la proie si elle était en train d'être mangée
    }
  }

  isFinished() {
    return !this.alive && this.deathTimer > CONFIG.enemyDeathFadeTicks;
  }

  // ─── Rendu ───────────────────────────────────────────────

  draw(ctx) {
    let alpha = 1;
    if (!this.alive) {
      alpha = 1 - (this.deathTimer / CONFIG.enemyDeathFadeTicks);
      if (alpha <= 0) return;
    }

    const r      = this.radius;
    const pulse  = 1 + Math.sin(this.phase) * 0.12;
    const rp     = r * pulse;
    const x      = this.x;
    const y      = this.y;

    // ── Aura rouge ──
    const aura = ctx.createRadialGradient(x, y, 0, x, y, rp * 3.5);
    aura.addColorStop(0, `rgba(220, 20, 60, ${0.45 * alpha})`);
    aura.addColorStop(1, 'rgba(220, 20, 60, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, y, rp * 3.5, 0, Math.PI * 2);
    ctx.fill();

    // ── Corps étoilé (spiky) ──
    const spikes    = 7;
    const outerR    = rp;
    const innerR    = rp * 0.5;
    const spinAngle = this.phase * 0.4;

    // Couleur : blanc clignotant si touché, sinon rouge foncé
    const hitT = this.flashTimer / 6;
    const bodyR = Math.round(170 + hitT * 85);
    const bodyG = Math.round(10  + hitT * 245);
    const bodyB = Math.round(30  + hitT * 225);
    ctx.fillStyle = `rgba(${bodyR}, ${bodyG}, ${bodyB}, ${alpha})`;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i / (spikes * 2)) * Math.PI * 2 + spinAngle;
      const rr    = i % 2 === 0 ? outerR : innerR;
      const px    = x + Math.cos(angle) * rr;
      const py    = y + Math.sin(angle) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // ── Anneau digestion (violet, vulnérabilité visible) ──
    if (this.state === 'digesting') {
      const t = this.digestTimer / CONFIG.enemyDigestTime;
      ctx.strokeStyle = `rgba(180, 60, 240, ${t * 0.9 * alpha})`;
      ctx.lineWidth   = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, rp * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ── Anneau de chasse (rouge tournant) ──
    if (this.state === 'hunting') {
      ctx.strokeStyle = `rgba(255, 60, 60, ${0.35 * alpha})`;
      ctx.lineWidth   = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(x, y, rp * 2.2, this.phase * 0.6, this.phase * 0.6 + Math.PI * 1.5);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ── Barre de HP ──
    if (this.alive && this.hp < CONFIG.enemyMaxHp) {
      const barW = r * 3;
      const barH = 3;
      const bx   = x - barW / 2;
      const by   = y - rp * 2.5;
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(bx, by, barW, barH);
      const hpRatio = this.hp / CONFIG.enemyMaxHp;
      // Couleur : rouge → jaune selon HP restants
      const hpHue = hpRatio * 40;
      ctx.fillStyle = `hsla(${hpHue}, 100%, 55%, ${alpha})`;
      ctx.fillRect(bx, by, barW * hpRatio, barH);
    }
  }
}
