// ============================================================
// Panels : logique de collapse/expand des panneaux d'info.
// Click sur le header (ou bouton −) -> toggle de la classe collapsed.
// ============================================================

export function setupPanels() {
  document.querySelectorAll('.panel-header').forEach(header => {
    header.addEventListener('click', () => {
      const panel = header.closest('.panel');
      panel.classList.toggle('collapsed');
      const btn = header.querySelector('.panel-toggle');
      if (btn) {
        btn.textContent = panel.classList.contains('collapsed') ? '+' : '−';
      }
    });
  });
}

/** Masque/affiche tous les panneaux (touche H). */
export function toggleAllPanels(hidden) {
  document.querySelectorAll('.panel').forEach(p => {
    p.style.display = hidden ? 'none' : '';
  });
}
