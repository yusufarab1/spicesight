import { useState } from "react";
import Icon from "./Icon.jsx";
import Tin from "./Tin.jsx";

export default function Library({ recipes, signedIn, onOpen, onMadeIt, onCreate, onSignIn }) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = recipes
    .filter((f) => !needle || [f.recipe_name, f.meat, f.method, ...(f.spices || [])].some((x) => x?.toLowerCase().includes(needle)))
    .sort((a, b) => (b.madeIt ? 1 : 0) - (a.madeIt ? 1 : 0));

  return (
    <div className="library">
      <div className="lib-head">
        <h1 tabIndex={-1}>My recipes</h1>
        {recipes.length >= 3 && (
          <div className="libsearch">
            <label className="label" htmlFor="libq">Find one by name, meat or spice</label>
            <div className="combo">
              <Icon name="search" size={20} />
              <input id="libq" type="search" className="field" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Lamb, sumac…" autoComplete="off" />
            </div>
          </div>
        )}
      </div>
      {recipes.length === 0 && (
        <div className="empty">
          <Tin spices={[]} />
          <div>
            <h2>No tins on the counter yet</h2>
            <p>Save a recipe you like and its spices will sit here, ready for next time.</p>
            <button type="button" className="btn primary big" onClick={onCreate}>Make your first recipe</button>
          </div>
        </div>
      )}
      {recipes.length > 0 && shown.length === 0 && (
        <div className="nomatch">
          <h2>Nothing saved with “{q.trim()}”</h2>
          <button type="button" className="btn" onClick={() => setQ("")}>Show all recipes</button>
        </div>
      )}
      <ul className="saved">
        {shown.map((f) => (
          <li key={f._dbId || f.id}>
            <button type="button" className="saved-open" onClick={() => onOpen(f.id)}>
              <Tin fit spices={(f.spice_mix || []).map((s) => s.spice)} />
              <span className="saved-name">{f.recipe_name}</span>
              <span className="saved-meta">{[f.meat, f.method?.toLowerCase()].filter(Boolean).join(", ")}</span>
              {f.savedAt && <span className="saved-date">Saved {f.savedAt.replace(`, ${new Date().getFullYear()}`, "")}</span>}
            </button>
            <button type="button" className="iconbtn made" aria-pressed={!!f.madeIt} onClick={() => onMadeIt(f.id)}
              aria-label={`Favorite ${f.recipe_name}`}><Icon name="heart" size={24} filled={!!f.madeIt} /></button>
          </li>
        ))}
      </ul>
      {!signedIn && (
        <p className="lib-foot">These are kept on this device only. <button type="button" className="textbtn" onClick={onSignIn}>Sign in to keep them everywhere</button></p>
      )}
    </div>
  );
}
