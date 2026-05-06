// ============================================================
// HUD : affichage des stats + interface des améliorations.
// - Lit l'état du monde, met à jour le DOM.
// - Gère les clics sur les boutons d'amélioration.
// - Construit dynamiquement les barres de niveaux (pips).
// ============================================================

import { CONFIG } from '../config.js';
import { UPGRADES, UPGRADE_KEYS } from '../upgrades.js';

export class HUD {
  /**
   * @param {World} world - Pour déclencher les achats d'amélioration
   */
  constructor(world) {
    this.world = world;

    const id = (s) => document.getElementById(s);
    this.el = {
      cellCount:  id('cellCount'),
      avgEnergy:  id('avgEnergy'),
      resCount:   id('resCount'),
      maxGen:     id('maxGen'),
      birthCount: id('birthCount'),
      deathCount: id('deathCount'),
      sacCount:   id('sacCount'),
      enemyCount: id('enemyCount'),
      predCount:  id('predCount'),
      enemyKills: id('enemyKills'),
      avgRadius:  id('avgRadius'),
      avgSpeed:   id('avgSpeed'),
      avgRepro:   id('avgRepro'),
      tick:       id('tick'),
      zoom:       id('zoom'),
      speed:      id('speed'),
      feedBar:    id('feed-bar'),
    };

    this.lvlBars = Object.fromEntries(
      UPGRADE_KEYS.map(k => [k, id(`lvl-${k}`)])
    );

    this._initLevelBars();
    this._wireUpgradeButtons();
  }

  _initLevelBars() {
    for (const key of UPGRADE_KEYS) {
      const def = UPGRADES[key];
      const bar = this.lvlBars[key];
      bar.innerHTML = '';
      for (let i = 0; i < def.maxLevel; i++) {
        const pip = document.createElement('div');
        pip.className = 'upgrade-pip';
        bar.appendChild(pip);
      }
    }
  }

  _wireUpgradeButtons() {
    document.querySelectorAll('.upgrade-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.world.buyUpgrade(btn.dataset.key);
      });
    });
  }

  /** Synchronise tout le HUD avec l'état actuel du monde. */
  update() {
    const w = this.world;
    const avg = w.averageEnergy();

    this.el.cellCount.textContent  = w.livingCount();
    this.el.avgEnergy.textContent  = avg.toFixed(1);
    this.el.resCount.textContent   = w.resources.length;
    this.el.maxGen.textContent     = w.maxGeneration;
    this.el.birthCount.textContent = w.birthCount;
    this.el.deathCount.textContent = w.deathCount;
    this.el.sacCount.textContent   = w.sacrificeCount;
    this.el.enemyCount.textContent = w.enemyCount();
    this.el.predCount.textContent  = w.predationCount;
    this.el.enemyKills.textContent = w.enemyKillCount;
    this.el.avgRadius.textContent  = w.averageTrait('radius').toFixed(2);
    this.el.avgSpeed.textContent   = w.averageTrait('maxSpeed').toFixed(2);
    this.el.avgRepro.textContent   = w.averageTrait('repro').toFixed(1);
    this.el.tick.textContent       = w.tick;
    this.el.zoom.textContent       = w.cellScale.toFixed(2);
    this.el.speed.textContent      = w.speedMultiplier + '×';

    // Code couleur sur l'énergie moyenne
    this.el.avgEnergy.className = avg < 25 ? 'stat-bad'
                                : avg < 50 ? 'stat-warn'
                                           : 'stat-good';

    // Barre de cooldown de nourrissage
    const ratio = 1 - (w.feedCooldown / CONFIG.feedCooldownTicks);
    this.el.feedBar.style.width = (ratio * 100) + '%';

    this._updateLevelBars();
    this._updateUpgradeButtons();
  }

  _updateLevelBars() {
    for (const key of UPGRADE_KEYS) {
      const lvl = this.world.upgrades[key];
      const pips = this.lvlBars[key].children;
      for (let i = 0; i < pips.length; i++) {
        const filled = i < lvl;
        pips[i].classList.toggle('filled', filled);
        pips[i].classList.toggle(key, filled);
      }
    }
  }

  _updateUpgradeButtons() {
    const w = this.world;
    document.querySelectorAll('.upgrade-btn').forEach(btn => {
      const key = btn.dataset.key;
      const def = UPGRADES[key];
      const lvl = w.upgrades[key];

      if (lvl >= def.maxLevel) {
        btn.textContent = 'NIVEAU MAX';
        btn.classList.add('maxed');
        btn.disabled = true;
        return;
      }
      const cost = def.costs[lvl];
      btn.textContent = `Coût : ${cost} cellules`;
      btn.classList.remove('maxed');
      btn.disabled = w.livingCount() <= cost || w.gameOver;
    });
  }
}
