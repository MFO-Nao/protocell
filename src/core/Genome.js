// ============================================================
// Genome : traits héritables d'une cellule.
// - Construction depuis un parent : héritage + mutation gaussienne
// - Construction sans parent : génération aléatoire (souche fondatrice)
// ============================================================

import { CONFIG } from '../config.js';
import { rand, mutate } from '../utils/math.js';

export class Genome {
  /**
   * @param {Genome | null} parent - Parent à hériter (null = nouvelle souche)
   */
  constructor(parent = null) {
    if (parent) {
      const m = CONFIG.mutationRates;
      const b = CONFIG.traitBounds;

      this.radius   = mutate(parent.radius,   m.radius,   b.radius);
      this.maxSpeed = mutate(parent.maxSpeed, m.maxSpeed, b.maxSpeed);
      this.repro    = mutate(parent.repro,    m.repro,    b.repro);

      // Hue : pas de bornes, modulo 360 (cyclique)
      const hueNoise = ((Math.random() + Math.random()) - 1) * m.hue;
      this.hue = (parent.hue + hueNoise + 360) % 360;

      this.generation = parent.generation + 1;
    } else {
      // Souche fondatrice : valeurs raisonnables aléatoires
      this.radius     = rand(3.5, 5);
      this.maxSpeed   = rand(0.8, 1.6);
      this.repro      = rand(65, 85);
      this.hue        = Math.random() * 360;
      this.generation = 0;
    }
  }
}
