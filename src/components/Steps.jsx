import { useState } from "react";
import Icon from "./Icon.jsx";
import { Bowl } from "./Tin.jsx";
import { blendRgb } from "../lib/data.js";
import { clock, stepSeconds, teaspoons } from "../lib/format.js";

export function StepTimer({ id, label, secs, timers, large = false }) {
  const t = timers.get(id);
  if (!t) {
    return (
      <button type="button" className={large ? "btn big" : "btn small"} onClick={() => timers.start(id, label, secs)}>
        <Icon name="timer" size={large ? 20 : 16} />Start {clock(secs)}
      </button>
    );
  }
  const reset = () => { if (t.done) timers.silence(); timers.remove(id); };
  return (
    <div className={`steptimer${large ? " large" : ""}${t.done ? " done" : ""}`}>
      {large && !t.done && <span className="steptimer-state">{t.running ? "Counting down" : "Paused"}</span>}
      <span className="steptimer-time" role="timer">{t.done ? "Time’s up" : clock(t.left)}</span>
      {!t.done && (
        <button type="button" className={large ? "btn" : "iconbtn"} onClick={() => timers.toggle(id)} aria-label={t.running ? "Pause timer" : "Resume timer"}>
          <Icon name={t.running ? "pause" : "play"} filled />{large && (t.running ? "Pause" : "Resume")}
        </button>
      )}
      <button type="button" className={large ? "btn" : "iconbtn"} aria-label="Reset timer" onClick={reset}>
        <Icon name="rotate-ccw" />{large && "Reset"}
      </button>
    </div>
  );
}

// The spices a step calls for: the ones it names, or all of them for "the spice mix".
function spicesIn(text, mix) {
  const t = text.toLowerCase();
  const named = mix.filter((s) => t.includes(s.spice.toLowerCase()) || t.includes(s.spice.toLowerCase().replace(/ (powder|seeds?|leaf)$/, "")));
  if (named.length) return named;
  return /\b(all (of )?the spices|the spices|spices)\b/.test(t) ? mix : [];
}

export function SpiceDots({ text, mix = [] }) {
  const used = spicesIn(text, mix);
  if (!used.length && mix.length && /\b(spice (mix|blend|rub|mixture)|seasoning|the rub)\b/i.test(text)) {
    const amounts = mix.map((s) => teaspoons(s.amount) || 1), total = amounts.reduce((a, b) => a + b, 0);
    const rgb = blendRgb(mix.map((s, i) => ({ name: s.spice, share: amounts[i] / total })));
    return <span className="dots" aria-hidden="true"><Bowl color={`rgb(${rgb.join(" ")})`} /></span>;
  }
  return used.length > 0 && (
    <span className="dots" aria-hidden="true">{used.slice(0, 8).map((s, i) => <Bowl key={i} spice={s.spice} />)}</span>
  );
}

export default function Steps({ steps, timers, prefix, name, mix }) {
  const [done, setDone] = useState([]);
  if (!steps?.length) return null;
  const toggle = (i) => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]));
  return (
    <>
      <p className="hint tally" aria-live="polite">
        {done.length === steps.length ? "All done" : `${done.length} of ${steps.length} done`}
      </p>
      <ol className="steps">
        {steps.map((step, i) => {
          const secs = stepSeconds(step);
          const isDone = done.includes(i);
          return (
            <li key={i} className={isDone ? "done" : ""}>
              <label>
                <input type="checkbox" checked={isDone} onChange={() => toggle(i)} aria-label={`Step ${i + 1} done`} />
                <span className="stepmark" aria-hidden="true">{isDone ? <Icon name="check" size={18} /> : i + 1}</span>
                <span className="steptext">{step}</span>
              </label>
              <div className="step-extra">
                <SpiceDots text={step} mix={mix} />
                {secs && <StepTimer id={`${prefix}${i}`} label={`${name} step ${i + 1}`} secs={secs} timers={timers} />}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
