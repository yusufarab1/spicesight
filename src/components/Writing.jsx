import { useEffect, useState } from "react";
import Chef from "./Chef.jsx";

const LINES = ["Heating the pot", "Stirring in your spices", "Adding a pinch more", "Tasting for balance"];

// Shown while the recipe is written: the chef at his pot, with the recipe's name and progress filling in as they arrive.
export default function Writing({ name, pct, onCancel }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % LINES.length), 3000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="writing" aria-busy="true">
      <div className="kitchen" aria-hidden="true"><Chef /></div>
      <div className="title">
        <h1 tabIndex={-1} key={name ? "named" : "waiting"}>{name || "Writing your recipe…"}</h1>
        <p className="said" role="status">{name ? "Writing the steps…" : `${LINES[i]}…`}</p>
        <div className={pct > 0 ? "progress" : "progress waiting"} aria-hidden="true"><span style={{ width: pct > 0 ? `${pct}%` : "34%" }} /></div>
        <button type="button" className="btn" onClick={onCancel}>Stop and go back</button>
      </div>
    </div>
  );
}
