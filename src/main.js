// ============================================================
// main.js : point d'entrée de l'application.
//
// Rôle : instancier le monde, brancher les composants UI,
// démarrer la boucle d'animation. Aucune logique métier ici.
// ============================================================

import { World }        from './core/World.js';
import { HUD }          from './ui/HUD.js';
import { PopChart }     from './ui/PopChart.js';
import { GameOver }     from './ui/GameOver.js';
import { setupPanels }  from './ui/Panels.js';
import { setupKeyboardControls } from './input/KeyboardControls.js';

// ----- Instanciation --------------------------------------
const canvas    = document.getElementById('world');
const popCanvas = document.getElementById('popChart');

const world    = new World(canvas);
const hud      = new HUD(world);
const chart    = new PopChart(popCanvas);
const gameOver = new GameOver();

world.populate();

// ----- Branchement des inputs -----------------------------
setupPanels();
setupKeyboardControls(world);

// Clic sur le canvas = nourrir
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  world.feedAt(e.clientX - rect.left, e.clientY - rect.top);
});

// ----- Boucle principale ----------------------------------
function loop() {
  world.step();
  world.render();
  hud.update();
  chart.draw(world.popHistory);
  gameOver.update(world);
  requestAnimationFrame(loop);
}
loop();
