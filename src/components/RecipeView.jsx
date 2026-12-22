import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";
import Tin, { Bowl } from "./Tin.jsx";
import Rise from "./Rise.jsx";
import Steps, { SpiceDots } from "./Steps.jsx";
import { listOf, niceAmount, people, scoreWord } from "../lib/format.js";

const shown = new Set(); // recipes already revealed, so coming back is instant

// One layout for a fresh recipe and a saved one.
export default function RecipeView({ recipe: r, timers, actions, back, fresh = false }) {
  const [reveal] = useState(() => fresh && !shown.has(r.key));
  useEffect(() => { shown.add(r.key); }, [r.key]);
  const n = r.nutrition;
  const score = Number(r.health_score);
  const mix = r.spice_mix || [];
  const facts = [
    ["Meat", r.meatQty ? `${r.meatQty} ${r.meat?.toLowerCase()}` : r.meat],
    ["Heat", r.method],
    ["With", listOf((r.veggies || []).map((v, i) => (i ? v.toLowerCase() : v)))],
    ["Marinate", r.marinate_time],
    ["Serves", r.servings ? people(r.servings) : ""],
  ].filter(([, v]) => v);

  return (
    <article className={`split recipe${reveal ? " reveal" : ""}`}>
      <div className="title">
        <button type="button" className="backlink" onClick={back.go}><Icon name="arrow-left" size={18} />{back.label}</button>
        <h1 tabIndex={-1}>{reveal ? <Rise text={r.recipe_name} from={60} /> : r.recipe_name}</h1>
        <dl className="facts">
          {facts.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      </div>

      <div className="counter">
        <div className="counter-in" tabIndex={0} role="group" aria-label="Spice blend">
          <Tin fit spices={mix.map((s) => s.spice)} />
          <section aria-labelledby="h-mix">
            <h2 id="h-mix">The blend</h2>
            <ul className="mix">
              {mix.map((s, i) => (
                <li key={i} style={{ "--i": i }}>
                  <Bowl spice={s.spice} />
                  <span className="mix-name"><b>{s.spice}</b><small>{s.role}</small></span>
                  <span className="mix-amt">{niceAmount(s.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <div className="side">
        {r.ai_reasoning && (
          <section className="block" aria-labelledby="h-why">
            <h2 id="h-why">Why this meat, this way</h2>
            <p>{r.ai_reasoning}</p>
          </section>
        )}
        <section className="block" aria-labelledby="h-steps">
          <h2 id="h-steps">Method</h2>
          {r.pro_tip && <p className="tip"><SpiceDots text={r.pro_tip} mix={mix} /><span><strong>Chef’s tip</strong> {r.pro_tip}</span></p>}
          <Steps steps={r.cooking_instructions} timers={timers} prefix={`${r.key}-s`} name="Recipe" mix={mix} />
        </section>
        {r.veggie_prep?.instructions?.length > 0 && (
          <section className="block" aria-labelledby="h-veg">
            <h2 id="h-veg">{listOf((r.veggies || []).map((v, i) => (i ? v.toLowerCase() : v))) || "Vegetables"}, {r.veggie_prep.style === "With the Meat" ? "cooked with the meat" : "on the side"}</h2>
            {r.veggie_prep.tip && <p className="tip"><span><strong>Vegetable tip</strong> {r.veggie_prep.tip}</span></p>}
            <Steps steps={r.veggie_prep.instructions} timers={timers} prefix={`${r.key}-v`} name="Vegetable" />
          </section>
        )}
        <section className="block health" aria-labelledby="h-health">
          <h2 id="h-health">How healthy is it?</h2>
          {score > 0 && (
            <p className="score"><b>{score}</b><span>out of 100<strong>{scoreWord(score)}</strong></span></p>
          )}
          {r.health_notes && <p>{r.health_notes}</p>}
          {n && (
            <dl className="nutri" aria-label="Nutrition per serving">
              {[["Calories", n.calories, ""], ["Protein", n.protein, "g"], ["Carbs", n.carbs, "g"], ["Fat", n.fat, "g"], ["Fiber", n.fiber, "g"]]
                .filter(([, v]) => v != null)
                .map(([k, v, u]) => <div key={k}><dt>{k}</dt><dd>{v}{u && <small>{u}</small>}</dd></div>)}
            </dl>
          )}
          <p className="hint">Per serving. Score and nutrition are AI estimates, not medical advice.</p>
        </section>
        <div className="tools">{actions.tools}</div>
      </div>
      <div className="dock">{actions.dock}</div>
    </article>
  );
}
