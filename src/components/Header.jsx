import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import { clock } from "../lib/format.js";

function Popover({ icon, label, badge, className = "", children }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const btn = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div className={`pop ${className}`} ref={box}>
      <button type="button" ref={btn} className="barbtn" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <Icon name={icon} size={22} />{badge && <span className="barbadge">{badge}</span>}
      </button>
      {open && <div className="pop-panel">{children(() => setOpen(false))}</div>}
    </div>
  );
}

const PRESETS = [1, 3, 5, 10, 15, 30];

function TimerPanel({ timers }) {
  const [min, setMin] = useState("");
  const [sec, setSec] = useState("");
  const total = (Number(min) || 0) * 60 + (Number(sec) || 0);
  const digits = (set, max) => (e) => {
    const v = e.target.value.replace(/\D/g, "").slice(0, 3);
    set(v === "" ? "" : String(Math.min(max, Number(v))));
  };
  const begin = (s) => timers.start(`q${Date.now()}`, `${clock(s)} timer`, s, true);
  return (
    <>
      {timers.timers.length > 0 && (
        <ul className="timerlist">
          {timers.timers.map((t) => (
            <li key={t.id}>
              <span><b>{t.done ? "Time’s up" : clock(t.left)}</b><small>{t.label}</small></span>
              {!t.done && (
                <button type="button" className="iconbtn" onClick={() => timers.toggle(t.id)} aria-label={`${t.running ? "Pause" : "Resume"} ${t.label}`}>
                  <Icon name={t.running ? "pause" : "play"} filled />
                </button>
              )}
              <button type="button" className="iconbtn" onClick={() => { if (t.done) timers.silence(); timers.remove(t.id); }} aria-label={`Remove ${t.label}`}><Icon name="x" /></button>
            </li>
          ))}
        </ul>
      )}
      <h2>New timer</h2>
      <div className="presets">
        {PRESETS.map((m) => <button key={m} type="button" className="btn" onClick={() => begin(m * 60)}>{m} min</button>)}
      </div>
      <form className="custom-time" onSubmit={(e) => { e.preventDefault(); if (total > 0) { begin(total); setMin(""); setSec(""); } }}>
        <div><label className="label" htmlFor="t-min">Minutes</label>
          <input id="t-min" className="field num" inputMode="numeric" autoComplete="off" placeholder="0" value={min} onChange={digits(setMin, 600)} /></div>
        <div><label className="label" htmlFor="t-sec">Seconds</label>
          <input id="t-sec" className="field num" inputMode="numeric" autoComplete="off" placeholder="00" value={sec} onChange={digits(setSec, 59)} /></div>
        <button type="submit" className="btn primary" disabled={!total}>Start</button>
      </form>
    </>
  );
}

function Switch({ icon, label, on, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="menurow" onClick={() => onChange(!on)}>
      <Icon name={icon} />{label}<span className="switch" aria-hidden="true" />
    </button>
  );
}

export default function Header({ split, plain, tab, go, count, timers, user, dark, setDark, sound, setSound, onSignIn, onSignOut, onDelete }) {
  const next = timers.timers.filter((t) => t.running).sort((a, b) => a.left - b.left)[0];
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email;
  const tabs = [["create", "New recipe", ""], ["library", "My recipes", count ? ` ${count}` : ""]];
  return (
    <header className={split ? "bar two" : plain ? "bar onpage" : "bar"}>
      <div className="bar-in">
        <button type="button" className="wordmark" translate="no" onClick={() => go("create")} aria-label="SpiceSight, new recipe">SpiceSight</button>
        <nav aria-label="Main">
          {tabs.map(([id, label, n]) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
              {label}{n && <span className="count">{n}</span>}
            </button>
          ))}
        </nav>
        <Popover icon="timer" className="wide" label={next ? `Timers, next in ${clock(next.left)}` : "Kitchen timers"} badge={next && clock(next.left)}>
          {() => <TimerPanel timers={timers} />}
        </Popover>
        <Popover icon="menu" label="Account and settings">
          {(close) => (
            <>
              {user ? (
                <div className="who">
                  {user.user_metadata?.avatar_url
                    ? <img src={user.user_metadata.avatar_url} alt="" width="40" height="40" referrerPolicy="no-referrer" />
                    : <Icon name="user" size={24} />}
                  <p><b>{name}</b><small>Recipes save to your account</small></p>
                </div>
              ) : (
                <button type="button" className="menurow strong" onClick={() => { close(); onSignIn(); }}><Icon name="user" />Sign in</button>
              )}
              <Switch icon="moon" label="Dark mode" on={dark} onChange={setDark} />
              <Switch icon="volume-2" label="Music and chime" on={sound} onChange={setSound} />
              {user && <>
                <button type="button" className="menurow" onClick={() => { close(); onSignOut(); }}><Icon name="log-out" />Sign out</button>
                <button type="button" className="menurow danger" onClick={() => { close(); onDelete(); }}><Icon name="trash-2" />Delete my account</button>
              </>}
              <a className="menurow" href="/privacy.html" target="_blank" rel="noopener"><Icon name="external-link" />Privacy policy</a>
              <p className="credit">Animal icons from <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, recolored</p>
            </>
          )}
        </Popover>
      </div>
    </header>
  );
}
