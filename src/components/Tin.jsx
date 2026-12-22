import { spiceColor, spiceTexture } from "../lib/data.js";

// One steel bowl. With a spice it's filled; without one it's empty.
export function Bowl({ spice, color, children, style, className = "" }) {
  return (
    <span className={`bowl ${spice || color ? "full" : ""} ${className}`} style={style} aria-hidden="true">
      {spice && <i className={spiceTexture(spice)} style={{ backgroundColor: spiceColor(spice) }} />}
      {color && <i className="powder" style={{ backgroundColor: color }} />}
      {children}
    </span>
  );
}

const ring = (n, radius, start) => Array.from({ length: n }, (_, i) => {
  const a = ((start + (360 / n) * i) * Math.PI) / 180;
  return [50 + Math.cos(a) * radius, 50 + Math.sin(a) * radius];
});
const SMALL = { size: 29.5, at: [[50, 50], ...ring(6, 31, -90)] };          // up to 7
const LARGE = { size: 18.2, at: [[50, 50], ...ring(6, 19, -90), ...ring(12, 37, -90)] }; // up to 19

// A finished recipe's tin has exactly the bowls it needs, so every blend has
// its own arrangement and no empty wells.
function fitted(n) {
  const start = -90 + n * 13;
  if (n <= 1) return { size: 72, at: [[50, 50]] };
  if (n <= 5) {
    const k = Math.sin(Math.PI / n), r = 47.5 / (1 + k);
    return { size: Math.min(44, 2 * r * k - 2), at: ring(n, n === 2 ? 23.5 : r, start) };
  }
  if (n <= 9) {
    const m = n - 1, k = Math.sin(Math.PI / m), size = Math.min(30, (2 * k * 46.5) / (1 + k) - 1.6);
    return { size, at: [[50, 50], ...ring(m, 46.5 - size / 2, start)] };
  }
  return { size: LARGE.size, at: LARGE.at.slice(0, Math.max(n, 1)) };
}

// The round spice tin seen from above, holding the given spices.
export default function Tin({ spices, onTake, fit = false }) {
  const plan = fit && spices.length ? fitted(spices.length) : spices.length > SMALL.at.length ? LARGE : SMALL;
  return (
    <div className={"tin"} aria-hidden={onTake ? undefined : true}
      role={onTake ? "group" : undefined} aria-label={onTake ? "Spices in your tin" : undefined}>
      <div className="tin-in">
        {plan.at.map(([x, y], i) => {
          const spice = spices[i];
          const style = { left: `${x}%`, top: `${y}%`, width: `${plan.size}%`, "--i": i };
          return spice && onTake ? (
            <button key={i} type="button" className="slot" style={style} onClick={() => onTake(spice)} aria-label={`Take ${spice} out of the tin`} title={`Take out ${spice.toLowerCase()}`}>
              <Bowl key={spice} spice={spice} className="drop" />
            </button>
          ) : <span key={i} className="slot" style={style}><Bowl spice={spice} /></span>;
        })}
      </div>
    </div>
  );
}
