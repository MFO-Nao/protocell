// ============================================================
// UPGRADES : définitions des améliorations achetables.
//
// 20 niveaux pour feed / speed / longevity.
// 5  niveaux pour thermocline (1 zone par niveau, 100 cellules chacune).
//
// Coûts : progression quadratique — accessible en début de partie,
// exigeant en fin de partie.
// ============================================================

// Génère un tableau de 'n' coûts à partir d'une base et d'un incrément croissant.
// coûts[i] ≈ base + i*(i+1)/2 * step  (triangulaire)
function makeCosts(n, base, step) {
  return Array.from({ length: n }, (_, i) =>
    Math.round(base + (i * (i + 1) / 2) * step)
  );
}

export const UPGRADES = {
  feed: {
    name:     'NOURRISSAGE',
    color:    '#f6ad55',
    maxLevel: 20,
    costs:    makeCosts(20, 2, 1.4),   // 2 → ~190 cellules au niveau 20
    perLevel: 3,                        // +3 ressources/clic par niveau
  },
  speed: {
    name:     'MOBILITE',
    color:    '#4fd1c5',
    maxLevel: 20,
    costs:    makeCosts(20, 3, 1.8),   // 3 → ~240 cellules au niveau 20
    perLevel: 0.06,                     // +6% vitesse max par niveau
  },
  longevity: {
    name:     'LONGEVITE',
    color:    '#68d391',
    maxLevel: 20,
    costs:    makeCosts(20, 3, 2.0),   // 3 → ~270 cellules au niveau 20
    perLevel: 0.04,                     // -4% cout metabolique par niveau (plafonne a -80%)
  },
  thermocline: {
    name:     'THERMOCLINE',
    color:    '#f6d860',
    maxLevel: 5,
    costs:    [100, 100, 100, 100, 100], // Plat : 100 cellules par zone
    perLevel: 1,                          // +1 zone active permanente par niveau
  },
};

export const UPGRADE_KEYS = Object.keys(UPGRADES);
