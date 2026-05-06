// ============================================================
// KeyboardControls : raccourcis clavier globaux.
//   R     : recommencer
//   Espace: pause / reprise
//   F     : fast-forward (×5)
//   H     : masquer/afficher l'interface
// ============================================================

import { toggleAllPanels } from '../ui/Panels.js';

export function setupKeyboardControls(world) {
  let allHidden = false;

  document.addEventListener('keydown', (e) => {
    switch (e.key.toLowerCase()) {
      case 'r':
        world.populate();
        break;

      case ' ':
        if (!world.gameOver) world.paused = !world.paused;
        e.preventDefault();
        break;

      case 'f':
        world.speedMultiplier = world.speedMultiplier === 1 ? 5 : 1;
        break;

      case 'h':
        allHidden = !allHidden;
        toggleAllPanels(allHidden);
        break;
    }
  });
}
