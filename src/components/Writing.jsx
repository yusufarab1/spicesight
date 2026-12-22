import { useEffect, useState } from "react";
import Pour from "./Pour.jsx";

const LINES = ["Reading your spices", "Balancing the blend", "Working out the steps", "Checking nutrition"];

// Shown while the recipe is written: your spices pouring into one bowl, with the
// recipe's name and progress filling in as they arrive.
export default function Writing({ name, pct, spices, onCancel }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % LINES.length), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="split writing" aria-busy="true">
      <div className="title">
        <h1 tabIndex={-1} key={name ? "named" : "waiting"}>{name || "Writing your recipe…"}</h1>
        <p className="said" role="status">{name ? "Writing the steps…" : `${LINES[i]}…`}</p>
        <div className={pct > 0 ? "progress" : "progress waiting"} aria-hidden="true"><span style={{ width: pct > 0 ? `${pct}%` : "34%" }} /></div>
        <button type="button" className="btn" onClick={onCancel}>Stop and go back</button>
      </div>
      <div className="counter"><div className="counter-in"><Pour spices={spices} /></div></div>
    </div>
  );
}
