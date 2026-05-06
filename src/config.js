export const CONFIG = {
  // ----- Population -----
  initialCellCount: 8,
  // maxPopulation supprime : les predateurs sont le regulateur naturel

  // ----- Energie -----
  maxEnergy: 100,
  startingEnergy: 70,
  baseMetabolism: 0.045,
  movementCostFactor: 0.018,

  // ----- Mouvement -----
  jitter: 0.08,
  friction: 0.985,
  wrapEdges: true,

  // ----- Ressources -----
  initialResources: 80,
  maxResources: 400,            // augmente pour soutenir les grandes populations
  resourceSpawnRate: 0.65,      // etait 0.45 — plus de ressources disponibles
  resourceEnergyValue: 25,
  resourceRadius: 1.8,

  // ----- Nourrissage joueur -----
  feedClusterSize: 18,
  feedClusterSpread: 70,
  feedCooldownTicks: 90,

  // ----- Reproduction & mutation -----
  reproductionCooldown: 40,
  reproductionProbability: 0.025,
  mutationRates: {
    radius:   0.4,
    maxSpeed: 0.08,
    repro:    3,
    hue:      6,
  },
  traitBounds: {
    radius:   [2, 9],
    maxSpeed: [0.3, 3],
    repro:    [40, 95],
  },

  // ----- Echelle visuelle dynamique -----
  cellScaleMax: 1.5,
  cellScaleMin: 0.25,           // etait 0.6 — permet de gerer des centaines de cellules
  cellScalePopLow:  20,
  cellScalePopHigh: 600,        // etait 150 — echelle s'adapte jusqu'a ~600 cellules
  cellScaleLerpRate: 0.005,

  // ----- Visuel -----
  trailFade: 0.25,
  deathFadeTicks: 60,
  spawnFlashTicks: 20,
  sacrificeFlashTicks: 25,

  // ----- Historique -----
  popHistoryMax: 1000,

  // ----- Cellules ennemies (Predateurs) -----
  // Le nombre max d'ennemis est DYNAMIQUE dans World._spawnEnemies()
  // Formula : Math.max(3, Math.floor(pop / 50))
  enemySpawnThreshold: 60,      // etait 100 — spawn possible plus tot
  enemySpawnRate:      0.007,   // etait 0.004 — pression accrue
  enemyMaxCount:       6,       // gardé comme fallback min, remplace par calcul dyn.
  enemyMaxHp:          160,
  enemyRadius:         8,
  enemySpeed:          2.8,
  enemyDps:            4,
  enemyDigestTime:     200,
  enemyHpOnKill:       50,
  enemyHungerTimeout:  600,
  enemyDeathFadeTicks: 50,

  // ----- Reponse des cellules alliees -----
  allyCellDps: 2.0,

  // ----- Thermoclines (zones d'energie passive) -----
  thermoclineCount:    3,
  thermoclineMaxAge:   900,
  thermoclineRxRange:  [70, 150],
  thermoclineRyRange:  [45, 105],
  thermoclineSpeed:    0.35,
  thermoclineEnergy:   0.9,
};
