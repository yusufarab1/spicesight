import { useState } from "react";
import Icon from "./Icon.jsx";
import { SIZE_GUIDE } from "../lib/data.js";

const UNITS = [["oz", "oz"], ["g", "g"], ["pieces", "pieces"]];

export default function AmountField({ qty, unit, onQty, onUnit }) {
  const [guide, setGuide] = useState(false);
  const q = Number(qty);

  function addPortion(row) {
    if (unit === "pieces") { onUnit("oz"); onQty(String(row.oz)); return; }
    const total = (q > 0 ? q : 0) + (unit === "g" ? row.g : row.oz);
    onQty(String(Math.round(total * 10) / 10));
  }

  return (
    <div className="amount">
      <label className="label" htmlFor="amount">How much do you have? <span className="opt">Optional</span></label>
      <div className="amount-row">
        <input id="amount" className="field num" type="text" inputMode="decimal" autoComplete="off" maxLength={6}
          value={qty} placeholder="0" aria-describedby="amount-help"
          onChange={(e) => { const v = e.target.value.replace(",", "."); if (/^\d*\.?\d*$/.test(v)) onQty(v); }} />
        <div className="seg" role="group" aria-label="Unit">
          {UNITS.map(([v, l]) => (
            <button key={v} type="button" aria-pressed={unit === v} onClick={() => onUnit(v)}>{l}</button>
          ))}
        </div>
      </div>
      <p className="hint" id="amount-help" aria-live="polite">
        {!(q > 0) && "Leave it blank to size the recipe by servings."}
        {q > 0 && unit === "oz" && `About ${Math.round(q * 28.35)} g`}
        {q > 0 && unit === "g" && `About ${(q / 28.35).toFixed(1)} oz`}
        {q > 0 && unit === "pieces" && `Roughly ${Math.round(q * 5)} oz or ${Math.round(q * 142)} g`}
      </p>
      <button type="button" className="textbtn" aria-expanded={guide} aria-controls="size-guide" onClick={() => setGuide((g) => !g)}>
        No scale? Estimate by eye <Icon name="chevron-down" size={16} />
      </button>
      {guide && (
        <ul className="guide" id="size-guide">
          {SIZE_GUIDE.map((row) => (
            <li key={row.label}>
              <span>{row.label}</span>
              <span className="guide-amt">{row.oz} oz, {row.g} g</span>
              <button type="button" className="btn small" onClick={() => addPortion(row)} aria-label={`Add ${row.label.toLowerCase()}, ${row.oz} ounces`}>
                <Icon name="plus" size={16} />Add
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
