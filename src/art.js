// Layered ink landscape, drawn at display resolution.
export function landscape(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  let seed = 27;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sun = w * 0.7,
    horizon = h * 0.72;
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  for (let i = 0; i < w * 0.24; i++)
    dot(rand() * w, rand() * h, 0.2 + rand() * 0.65, "#ffe2aa88");
  dot(sun, h * 0.46, h * 0.246, "#ffb600");
  for (let i = 0; i < 25; i++) {
    c.fillStyle = "#24212028";
    c.fillRect(
      sun - 80 + rand() * 100,
      h * 0.45 + rand() * 40,
      rand() * 110,
      rand() * 1.4,
    );
  }
  function ridge(base, color, k, front = false) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    let rough = 0;
    for (let x = 0; x <= w; x++) {
      rough = rough * 0.88 + (rand() - 0.5) * 2.2;
      const t = x / w;
      const y =
        base +
        h *
          (0.05 * Math.sin(22 * t + k) +
            0.021 * Math.cos(51 * t + k) -
            Math.min(0.47, Math.abs(t - 0.7) * (front ? 1.45 : 0.95))) +
        rough;
      c.lineTo(x, y);
      if (front && rand() < 0.15) {
        let a = rand() * Math.min(34, Math.abs(t - 0.7) * 100);
        for (let j = 0; j < 8; j++) {
          c.lineTo(x - j * 0.75, y - a + (j * a) / 8);
          c.lineTo(x + j * 0.75, y - a + (j * a) / 8);
        }
        c.lineTo(x, y);
      }
    }
    c.lineTo(w, h);
    c.fill();
  }
  ridge(h * 0.73, "#3574c4", 1);
  ridge(h * 0.78, "#265390", 3);
  ridge(h * 0.84, "#223c67", 5);
  c.fillStyle = "#1a3050";
  c.fillRect(0, horizon, w, h);
  for (let i = 0; i < 750; i++) {
    let y = rand() * h * 0.28,
      x = rand() * w;
    c.fillStyle = Math.abs(x - sun) < rand() * 55 ? "#edb66b99" : "#3385ff55";
    c.fillRect(x, horizon + y, rand() * 22, rand() * 1.2);
  }
  ridge(h * 1.16, "#14223a", 2, true);
  ridge(h * 1.31, "#0e1728", 4, true);
  for (let i = 0; i < (w * h) / 8; i++) {
    c.fillStyle = rand() < 0.5 ? "#ffffff0e" : "#00000022";
    c.fillRect(rand() * w, rand() * h, 1, 1);
  }
  c.strokeStyle = "#c69d68";
  for (let i = 0; i < 4; i++) {
    const x = w * 0.46 + rand() * w * 0.12,
      y = 20 + rand() * h * 0.22;
    c.beginPath();
    c.moveTo(x - 6, y - 2);
    c.lineTo(x, y + 1);
    c.lineTo(x + 5, y - 3);
    c.stroke();
  }
}
