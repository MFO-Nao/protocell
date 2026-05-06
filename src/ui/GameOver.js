// ============================================================
// GameOver : affichage de l'overlay d'extinction.
// Composant pur : reçoit l'état du monde, met à jour le DOM.
// ============================================================

export class GameOver {
  constructor() {
    this.overlay = document.getElementById('gameover');
    this.fields = {
      tick:    document.getElementById('go-tick'),
      maxpop:  document.getElementById('go-maxpop'),
      maxgen:  document.getElementById('go-maxgen'),
      births:  document.getElementById('go-births'),
      deaths:  document.getElementById('go-deaths'),
      sacs:    document.getElementById('go-sacs'),
      pred:    document.getElementById('go-pred'),
      ekills:  document.getElementById('go-ekills'),
    };
    this._wasGameOver = false;
  }

  /** Synchronise l'overlay avec l'état du monde. */
  update(world) {
    if (world.gameOver && !this._wasGameOver) {
      this._show(world);
    } else if (!world.gameOver && this._wasGameOver) {
      this._hide();
    }
    this._wasGameOver = world.gameOver;
  }

  _show(world) {
    this.fields.tick.textContent   = world.tick + ' ticks';
    this.fields.maxpop.textContent = world.maxPopReached;
    this.fields.maxgen.textContent = world.maxGeneration;
    this.fields.births.textContent = world.birthCount;
    this.fields.deaths.textContent = world.deathCount;
    this.fields.sacs.textContent   = world.sacrificeCount;
    this.fields.pred.textContent   = world.predationCount;
    this.fields.ekills.textContent = world.enemyKillCount;
    this.overlay.classList.add('show');
  }

  _hide() {
    this.overlay.classList.remove('show');
  }
}
