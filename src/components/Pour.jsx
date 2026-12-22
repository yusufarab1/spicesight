import { useEffect, useRef } from "react";
import { spiceColor, spiceTexture } from "../lib/data.js";

const SIZE = 640, R = SIZE / 2, TAU = Math.PI * 2;
const FALL = 260; // ms a grain is in the air
const rgb = (hex) => hex.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
const tone = (c, by) => `rgb(${c.map((v) => Math.min(255, Math.round(v * by))).join(" ")})`;

function grain(ctx, x, y, kind, color, angle, scale = 1) {
  const [l, w] = { seed: [6, 2.5], herb: [6.5, 1.5], leaf: [13, 4.5], grit: [2.6, 2.1], powder: [2.5, 2] }[kind];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, l * scale, w * scale, angle, 0, TAU);
  ctx.fill();
}

// Your spices pouring into a slowly turning bowl, seen from above. Each one
// falls from its own spot and drifts in and out, so the turning bowl draws it
// into a spiral. Runs until the recipe is ready.
export default function Pour({ spices }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !spices.length) return;
    const parts = spices.map((s) => ({ kind: spiceTexture(s), color: rgb(spiceColor(s)) }));
    const bed = document.createElement("canvas"); // what has landed, in the bowl's own frame
    bed.width = bed.height = SIZE;
    const bc = bed.getContext("2d");
    let turn = 0, clock = 0, air = [], frame = 0, last = 0;

    const spot = (i, t) => {
      const a = (i / parts.length) * TAU - Math.PI / 2;
      const r = R * (0.47 + 0.42 * Math.sin(t / 1500 + i * 1.9));
      return [R + Math.cos(a) * r, R + Math.sin(a) * r];
    };
    function land(x, y, p, angle) {
      const c = Math.cos(-turn), s = Math.sin(-turn), dx = x - R, dy = y - R;
      const bx = R + dx * c - dy * s, by = R + dx * s + dy * c;
      grain(bc, bx + 0.8, by + 1.2, p.kind, tone(p.color, 0.6), angle);
      grain(bc, bx, by, p.kind, tone(p.color, 0.84 + Math.random() * 0.38), angle);
    }
    function heap(i, t) { // the soft body of powder under the loose grains
      const [x, y] = spot(i, t), c = Math.cos(-turn), s = Math.sin(-turn), dx = x - R, dy = y - R;
      bc.fillStyle = tone(parts[i].color, 0.72 + Math.random() * 0.2);
      bc.beginPath();
      bc.arc(R + dx * c - dy * s + (Math.random() - 0.5) * 38, R + dx * s + dy * c + (Math.random() - 0.5) * 38, 3 + Math.random() * 6, 0, TAU);
      bc.fill();
    }
    const scatter = () => (Math.random() + Math.random() + Math.random() - 1.5) * 34;
    const perPart = Math.max(4, Math.round(34 / parts.length));

    function step(dt) {
      clock += dt;
      turn += dt * 0.00135;
      parts.forEach((p, i) => {
        if (clock > FALL * 1.4) { heap(i, clock - FALL); heap(i, clock - FALL); }
        for (let k = 0; k < perPart; k++) {
          const [x, y] = spot(i, clock);
          air.push({ p, x: x + scatter(), y: y + scatter(), at: clock + Math.random() * dt, angle: Math.random() * 3.14, fromX: (Math.random() - 0.5) * 8, lit: 0.95 + Math.random() * 0.3 });
        }
      });
      const falling = [];
      for (const g of air) { if (clock - g.at >= FALL) land(g.x, g.y, g.p, g.angle); else falling.push(g); }
      air = falling;
    }
    function draw() {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath(); ctx.arc(R, R, R - 1, 0, TAU); ctx.clip();
      ctx.translate(R, R); ctx.rotate(turn); ctx.drawImage(bed, -R, -R);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const g of air) { // closer to you means bigger, and off to the upper left where it's poured from
        const h = 1 - Math.max(0, clock - g.at) / FALL;
        grain(ctx, g.x - h * h * 46 + g.fromX * h, g.y - h * h * 74, g.p.kind, tone(g.p.color, g.lit), g.angle + h * 3, 1 + h * 1.5);
      }
      ctx.restore();
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i < 420; i++) step(16);
      air = [];
      draw();
      return;
    }
    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 15) return;
      step(Math.min(34, last ? now - last : 16));
      last = now;
      draw();
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [spices]);
  return <span className="mixbowl pour" aria-hidden="true"><canvas ref={ref} width={SIZE} height={SIZE} /></span>;
}
