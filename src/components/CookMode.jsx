import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import MixBowl from "./MixBowl.jsx";
import Tin from "./Tin.jsx";
import { StepTimer } from "./Steps.jsx";
import { stepSeconds } from "../lib/format.js";

// One step at a time in type you can read from across the counter.
export default function CookMode({ recipe, timers, onClose }) {
  const steps = recipe.cooking_instructions || [];
  const [idx, setIdx] = useState(0);
  const text = useRef(null);
  const last = idx === steps.length - 1;
  const secs = stepSeconds(steps[idx]);
  const timer = timers.get(`${recipe.key}-s${idx}`);
  const mix = recipe.spice_mix || [];
  // The picture follows the recipe: separate spices until the step that mixes
  // them, and the finished rub from then on.
  const mixedAt = steps.findIndex((s) => /\b(mix|combine|stir|blend|whisk)/i.test(s));
  const separate = idx <= Math.max(mixedAt, 0);

  // Keep the screen awake while cooking, where the phone supports it
  useEffect(() => {
    let lock, gone = false;
    const get = async () => {
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (gone) l?.release(); else lock = l;
      } catch { /* not supported */ }
    };
    const again = () => { if (document.visibilityState === "visible") get(); };
    get();
    document.addEventListener("visibilitychange", again);
    return () => { gone = true; document.removeEventListener("visibilitychange", again); lock?.release().catch(() => {}); };
  }, []);

  useEffect(() => { text.current?.focus({ preventScroll: true }); text.current?.parentElement.scrollTo(0, 0); }, [idx]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "ArrowRight") setIdx((i) => Math.min(steps.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [steps.length, onClose]);

  return (
    <div className="cook">
      <header>
        <p><b>{recipe.recipe_name}</b><span>Step {idx + 1} of {steps.length}</span></p>
        <button type="button" className="iconbtn" onClick={onClose} aria-label="Leave cooking mode"><Icon name="x" size={24} /></button>
      </header>
      <div className="cook-progress" aria-hidden="true">
        {steps.map((_, i) => <span key={i} className={i <= idx ? "on" : ""} />)}
      </div>
      <main>
        <p className="cook-step" ref={text} tabIndex={-1}>{steps[idx]}</p>
        {secs && <StepTimer large id={`${recipe.key}-s${idx}`} label={`Recipe step ${idx + 1}`} secs={secs} timers={timers} />}
      </main>
      {mix.length > 0 && (
        <div className="cook-pic">
          <div className="cook-dish">
            {separate ? <Tin fit spices={mix.map((s) => s.spice)} /> : <MixBowl mix={mix} />}
            {timer && (
              <svg className="cook-ring" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="48" pathLength="1" />
                <circle cx="50" cy="50" r="48" pathLength="1" className="left" strokeDasharray={`${timer.left / timer.total} 1`} />
                <circle cx="98" cy="50" r="2.6" className="hand" style={{ transform: `rotate(${(timer.left / timer.total) * 360}deg)` }} />
              </svg>
            )}
          </div>
        </div>
      )}
      <footer>
        <button type="button" className="btn big" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><Icon name="arrow-left" />Back</button>
        {last
          ? <button type="button" className="btn primary big" onClick={onClose}>Finish cooking</button>
          : <button type="button" className="btn primary big" onClick={() => setIdx(idx + 1)}>Next step<Icon name="arrow-right" /></button>}
      </footer>
    </div>
  );
}
