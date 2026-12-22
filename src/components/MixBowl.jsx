import { useEffect, useRef } from "react";
import { blendRgb, spiceColor, spiceTexture } from "../lib/data.js";
import { teaspoons } from "../lib/format.js";

const SIZE = 1000;
const css = (rgb, by) => `rgb(${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * by)))).join(" ")})`;

// Paints the finished rub: every spice in the blend stirred together. The bowl
// is filled with their mixed colour, then grains, seeds and flakes of each are
// scattered over it in proportion to how much of it went in.
function paint(canvas, mix) {
  const ctx = canvas?.getContext("2d");
  if (!ctx || !mix.length) return;
  const parts = mix.map((s) => ({
    n: teaspoons(s.amount) || 1, kind: { leaf: "herb", grit: "powder" }[spiceTexture(s.spice)] || spiceTexture(s.spice),
    rgb: spiceColor(s.spice).match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16)),
  }));
  const total = parts.reduce((t, p) => t + p.n, 0);
  const base = blendRgb(mix.map((s, i) => ({ name: s.spice, share: parts[i].n / total })));
  let seed = 90210; // same blend, same picture
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const blob = (x, y, l, w, angle, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, l, w, angle, 0, 6.2832);
    ctx.fill();
  };
  ctx.fillStyle = css(base, 0.86);
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Ground powder: thousands of tiny grains of the mixed colour
  for (let i = 0; i < 26000; i++) {
    blob(rand() * SIZE, rand() * SIZE, 1.6 + rand() * 2.6, 1.3 + rand() * 1.8, rand() * 3.14, css(base, 0.72 + rand() * 0.56));
  }
  const marks = parts.flatMap((p) => {
    const share = p.n / total, count = Math.round((p.kind === "powder" ? 7000 : p.kind === "seed" ? 1500 : 2200) * (0.12 + share));
    return Array.from({ length: count }, () => p);
  });
  for (let i = marks.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [marks[i], marks[j]] = [marks[j], marks[i]]; }
  for (const p of marks) {
    const x = rand() * SIZE, y = rand() * SIZE, a = rand() * 3.14, tone = 0.82 + rand() * 0.4;
    if (p.kind === "powder") { blob(x, y, 1.5 + rand() * 2, 1.2 + rand() * 1.4, a, css(p.rgb, tone)); continue; }
    const [l, w] = p.kind === "seed" ? [7 + rand() * 3, 2.6 + rand() * 0.9] : [5 + rand() * 6, 1.3 + rand() * 1.1];
    blob(x + 1.6, y + 2.2, l, w, a, css(base, 0.42));
    blob(x, y, l, w, a, css(p.rgb, tone));
    blob(x - w * 0.25, y - w * 0.35, l * 0.7, w * 0.35, a, css(p.rgb, tone * 1.35));
  }
}

export default function MixBowl({ mix }) {
  const ref = useRef(null);
  useEffect(() => paint(ref.current, mix), [mix]);
  return <span className="mixbowl" aria-hidden="true"><canvas ref={ref} width={SIZE} height={SIZE} /></span>;
}
