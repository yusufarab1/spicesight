import { useState } from "react";
import Icon from "./Icon.jsx";
import Picker from "./Picker.jsx";
import Tin from "./Tin.jsx";
import AmountField from "./AmountField.jsx";
import {
  ALL_SPICES, DIETS, FLAVOR_PROFILES, MEATS, METHODS, MORE_MEATS, MORE_VEGGIES, QUICK_SPICES, QUICK_VEGGIES,
} from "../lib/data.js";
import { people, sentence } from "../lib/format.js";
import { useSections } from "../lib/useSections.js";

const METHOD_LABEL = { "Air Fryer": "Air fryer", "Pan-Fry": "Pan", "Slow Cook": "Slow cooker", "Smoke": "Smoker" };

function Fold({ title, value, isSet, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fold">
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span>{title}</span>
          <span className={isSet ? "fold-val set" : "fold-val"}>{value}</span>
          <Icon name="chevron-down" />
        </button>
      </h3>
      {open && <div className="fold-body">{children}</div>}
    </div>
  );
}

export default function CreateForm({ form, set, onGenerate, onReset, errors, failure, install }) {
  const { surprise, meats, method, customMethod, qty, unit, spices, veggies, veggieStyle, flavor, diets, servings } = form;
  const flavorItem = FLAVOR_PROFILES.find((f) => f.id === flavor);
  const touched = meats.length || spices.length || veggies.length || flavor || diets.length || qty;
  const said = sentence({ meats, spices, servings, surprise, veggies, veggieStyle, method: method === "custom" ? customMethod.trim() : method });

  const parts = [
    { id: "h-spices", label: "Spices", done: spices.length > 0 },
    { id: "h-meat", label: "Meat", done: meats.length > 0 },
    ...(surprise ? [] : [{ id: "h-method", label: "Heat", done: !!method }]),
    { id: "h-serves", label: "Servings", done: true },
    { id: "h-extras", label: "Extras", done: veggies.length > 0 || !!flavor || diets.length > 0 },
  ];
  const [here, jump] = useSections(parts.map((s) => s.id));
  const next = parts[here + 1];
  const write = surprise ? "Surprise me with a recipe" : "Write this recipe";

  return (
    <form className="split create" noValidate onSubmit={(e) => { e.preventDefault(); onGenerate(); }}>
      <div className="title">
        <h1 tabIndex={-1}>Fill the tin with what you’ve got.</h1>
        <div className="modes" role="group" aria-label="Who picks the meat">
          <button type="button" aria-pressed={!surprise} onClick={() => set({ surprise: false })}>I’ll pick the meat</button>
          <button type="button" aria-pressed={surprise} onClick={() => set({ surprise: true })}>Surprise me</button>
        </div>
      </div>

      <div className="counter">
        <div className="counter-in">
          <Tin spices={spices} onTake={(s) => set({ spices: spices.filter((x) => x !== s) })} />
          <div className="go">
            <p className="said" aria-live="polite">{said}</p>
            {failure && <p className="error" role="alert"><Icon name="circle-alert" size={18} />{failure}</p>}
            <div className="go-row">
              {next && (
                <button key="next" type="button" className="btn big next" onClick={() => jump(here + 1)}>
                  Next: {next.label}<Icon name="chevron-down" />
                </button>
              )}
              <button key="write" type="submit" className="btn primary big">{write}</button>
            </div>
          </div>
        </div>
      </div>

      <div className="side">
        <section className="block" aria-labelledby="h-spices">
          <h2 id="h-spices">On your shelf</h2>
          <Picker id="spice" shelf="spice" label="Add another spice" placeholder="Smoked paprika, sumac…"
            quick={QUICK_SPICES} more={ALL_SPICES}
            value={spices} onChange={(v) => set({ spices: v })} error={errors.spice} />
        </section>

        <section className="block" aria-labelledby="h-meat">
          <h2 id="h-meat">Meat{surprise && <span className="opt">, if you have some to use up</span>}</h2>
          <Picker id="meat" shelf="meat" label="Add another meat" placeholder="Brisket, duck, chicken thighs…" quick={MEATS} more={MORE_MEATS}
            value={meats} onChange={(v) => set({ meats: v })} error={errors.meat} />
          {meats.length > 0 && (
            <AmountField qty={qty} unit={unit} onQty={(v) => set({ qty: v })} onUnit={(v) => set({ unit: v })} />
          )}
        </section>

        {!surprise && (
          <section className="block" aria-labelledby="h-method">
            <h2 id="h-method">Heat</h2>
            <div className="words" role="radiogroup" aria-labelledby="h-method">
              {[...METHODS, "custom"].map((m) => (
                <label key={m} className="word">
                  <input type="radio" name="method" checked={method === m} onChange={() => set({ method: m })} />
                  {m === "custom" ? "Another way" : METHOD_LABEL[m] || m}
                </label>
              ))}
            </div>
            {method === "custom" && (
              <div className="under">
                <label className="label" htmlFor="custom-method">How are you cooking it?</label>
                <input id="custom-method" className="field" type="text" maxLength={40} autoComplete="off"
                  placeholder="Sous vide, steamed, deep fried…" value={customMethod} aria-invalid={!!errors.method}
                  aria-describedby={errors.method ? "method-err" : undefined}
                  onChange={(e) => set({ customMethod: e.target.value })} />
                {errors.method && <p className="error" id="method-err"><Icon name="circle-alert" size={18} />{errors.method}</p>}
              </div>
            )}
          </section>
        )}

        <section className="block row" aria-labelledby="h-serves">
          <h2 id="h-serves">Cooking for</h2>
          <div className="stepper" role="group" aria-labelledby="h-serves">
            <button type="button" aria-label="One fewer" disabled={servings <= 1} onClick={() => set({ servings: servings - 1 })}><Icon name="minus" size={24} /></button>
            <output aria-live="polite" aria-label={people(servings)}>{servings}</output>
            <button type="button" aria-label="One more" disabled={servings >= 10} onClick={() => set({ servings: servings + 1 })}><Icon name="plus" size={24} /></button>
          </div>
        </section>

        <section className="block" aria-labelledby="h-extras">
        <h2 id="h-extras">Extras<span className="opt">, only if you want them</span></h2>
        <div className="folds">
          <Fold title="Vegetables" isSet={veggies.length > 0} value={veggies.join(", ") || "None"}>
            <Picker id="veg" label="Add another vegetable" placeholder="Okra, leeks, kale…"
              quick={QUICK_VEGGIES} more={MORE_VEGGIES} value={veggies} onChange={(v) => set({ veggies: v })} />
            {veggies.length > 0 && (
              <div className="under">
              <p className="label" id="veg-how">How should they cook?</p>
              <div className="seg" role="group" aria-labelledby="veg-how">
                <button type="button" aria-pressed={veggieStyle === "with"} onClick={() => set({ veggieStyle: "with" })}>With the meat</button>
                <button type="button" aria-pressed={veggieStyle === "side"} onClick={() => set({ veggieStyle: "side" })}>On the side</button>
              </div>
              </div>
            )}
          </Fold>
          <Fold title="Flavor" isSet={!!flavor} value={flavorItem?.label || "No preference"}>
            <div className="words" role="radiogroup" aria-label="Flavor">
              {[{ id: null, label: "No preference" }, ...FLAVOR_PROFILES].map((f) => (
                <label key={f.label} className="word">
                  <input type="radio" name="flavor" checked={flavor === f.id} onChange={() => set({ flavor: f.id })} />{f.label}
                </label>
              ))}
            </div>
            <p className="hint" aria-live="polite">{flavorItem ? `${flavorItem.desc}.` : "The spices in your tin lead the way."}</p>
          </Fold>
          <Fold title="Diet" isSet={diets.length > 0} value={diets.join(", ") || "No restrictions"}>
            <div className="words" role="group" aria-label="Diet">
              {DIETS.map((d) => {
                const on = diets.includes(d);
                return (
                  <button key={d} type="button" className="word" aria-pressed={on}
                    onClick={() => set({ diets: on ? diets.filter((x) => x !== d) : [...diets, d] })}>{d}</button>
                );
              })}
            </div>
            {diets.includes("Vegan") && meats.length > 0 && (
              <p className="hint">Vegan recipes swap {meats.join(" and ").toLowerCase()} for a plant protein such as tofu or lentils.</p>
            )}
          </Fold>
        </div>
        </section>

        {(touched || install) ? (
          <div className="formfoot">
            {touched ? <button type="button" className="textbtn" onClick={onReset}><Icon name="rotate-ccw" size={18} />Empty the tin and start over</button> : null}
            {install && <button type="button" className="textbtn" onClick={install}><Icon name="download" size={18} />Install the app</button>}
          </div>
        ) : null}

        <nav className="stepbar" aria-label="Parts of the form">
          <ol>
            {parts.map((s, i) => (
              <li key={s.id}>
                <button type="button" aria-current={i === here ? "step" : undefined} onClick={() => jump(i)}>
                  {s.done && (i < here || i < 2) && <Icon name="check" size={16} />}{s.label}
                </button>
              </li>
            ))}
          </ol>
          {next
            ? <button key="next" type="button" className="btn big next" onClick={() => jump(here + 1)}>Next: {next.label}<Icon name="chevron-down" /></button>
            : <button key="write" type="submit" className="btn primary big">{write}</button>}
        </nav>
      </div>
    </form>
  );
}
