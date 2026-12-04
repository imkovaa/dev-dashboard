// Petite explosion de confettis sur un canvas, puis nettoyage.

export function confetti(colors = ["#7c5cff", "#22b8cf", "#f72585", "#fbbf24", "#2ee6a6"]) {
  if (document.documentElement.dataset.motion === "off") return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  document.body.append(canvas);
  const g = canvas.getContext("2d");
  g.scale(ratio, ratio);

  const pieces = Array.from({ length: 160 }, () => ({
    x: window.innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: window.innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    size: 5 + Math.random() * 6,
    rotation: Math.random() * Math.PI,
    spin: (Math.random() - 0.5) * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const start = performance.now();
  function frame(now) {
    const t = now - start;
    g.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of pieces) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.spin;
      g.save();
      g.globalAlpha = Math.max(0, 1 - t / 2600);
      g.translate(p.x, p.y);
      g.rotate(p.rotation);
      g.fillStyle = p.color;
      g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      g.restore();
    }
    if (t < 2600) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
