// ============================================================
// PopChart : graphique de la population au cours du temps.
// Composant pur : reçoit un tableau d'entiers, affiche.
// ============================================================

export class PopChart {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = canvas.width;
    this.h = canvas.height;
  }

  /**
   * @param {number[]} history - Population à chaque échantillon
   */
  draw(history) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (history.length < 2) return;

    const max = Math.max(...history, 10);
    const step = this.w / Math.max(history.length, 1);

    // Aire sous la courbe
    ctx.fillStyle = 'rgba(79, 209, 197, 0.2)';
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    history.forEach((v, i) => {
      ctx.lineTo(i * step, this.h - (v / max) * this.h);
    });
    ctx.lineTo(this.w, this.h);
    ctx.closePath();
    ctx.fill();

    // Ligne
    ctx.strokeStyle = '#4fd1c5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    history.forEach((v, i) => {
      const x = i * step;
      const y = this.h - (v / max) * this.h;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#607080';
    ctx.font = '10px Courier New';
    ctx.fillText(`max: ${max}`, 4, 12);
    ctx.fillText(`now: ${history[history.length - 1]}`, 4, this.h - 4);
  }
}
