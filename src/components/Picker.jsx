import { useId, useMemo, useState } from "react";
import Icon from "./Icon.jsx";
import Plate from "./Plate.jsx";
import { Bowl } from "./Tin.jsx";

const same = (a, b) => a.toLowerCase() === b.toLowerCase();

// Type to find or add anything; tap the common ones. What you've picked stays
// highlighted in place, so nothing jumps around while you choose.
export default function Picker({ id, label, hint, error, placeholder, quick, more = [], value, onChange, shelf = false }) {
  // shelf: "spice" or "meat" shows a picture of each choice; otherwise just words
  const pic = (name, extra) => (shelf === "meat" ? <Plate meat={name}>{extra}</Plate> : <Bowl spice={name}>{extra}</Bowl>);
  const auto = useId();
  const inputId = id || auto;
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const has = (item) => value.some((v) => same(v, item));
  const query = text.trim();
  const known = useMemo(() => [...new Set([...quick, ...more])], [quick, more]);
  const matches = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return known
      .filter((k) => k.toLowerCase().includes(q))
      .sort((a, b) => (b.toLowerCase().startsWith(q) - a.toLowerCase().startsWith(q)) || a.localeCompare(b))
      .slice(0, 6);
  }, [query, known]);
  const options = query && !known.some((k) => same(k, query))
    ? [...matches.map((m) => ({ name: m })), { name: query, isNew: true }]
    : matches.map((m) => ({ name: m }));
  const showing = open && options.length > 0;

  function add(names) {
    const next = [...value];
    for (const raw of names) {
      const name = raw.trim().slice(0, 40);
      if (!name || next.some((v) => same(v, name))) continue;
      const nice = known.find((k) => same(k, name)) || name[0].toUpperCase() + name.slice(1);
      next.push(nice);
    }
    if (next.length !== value.length) onChange(next);
    setText(""); setActive(-1); setOpen(false);
  }
  const toggle = (item) => onChange(has(item) ? value.filter((v) => !same(v, item)) : [...value, item]);

  function type(e) {
    const v = e.target.value;
    // "cumin, paprika," adds as you go, and pasted lists work too
    if (/[,\n;]/.test(v)) {
      const parts = v.split(/[,\n;]/);
      const rest = parts.pop();
      add(parts);
      setText(rest.trimStart()); setOpen(!!rest.trim());
      return;
    }
    setText(v); setOpen(true); setActive(-1);
  }
  function key(e) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" && options.length) {
      e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp" && options.length) {
      e.preventDefault(); setOpen(true); setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      if (!query) return;
      e.preventDefault();
      add([active >= 0 ? options[active].name : query]);
    } else if (e.key === "Escape" && showing) {
      e.preventDefault(); e.stopPropagation(); setOpen(false); setActive(-1);
    }
  }

  // Leaving the field keeps a finished word ("mint") but not a half-typed one
  function leave() {
    if (query && (matches.length === 0 || matches.some((m) => same(m, query)))) add([query]);
    setOpen(false);
  }

  const custom = value.filter((v) => !quick.some((q) => same(q, v)));
  const chips = [...custom, ...quick];
  const describedBy = [hint && `${inputId}-hint`, error && `${inputId}-err`].filter(Boolean).join(" ") || undefined;

  const choices = (
    <div className={shelf ? "shelf" : "words"} role="group" aria-label={`${label}, common choices`}>
      {chips.map((c) => {
        const on = has(c);
        return shelf ? (
          <button key={c} type="button" className="jar" aria-pressed={on} onClick={() => toggle(c)}>
            {pic(c, on && <span className="picked"><Icon name="check" size={16} /></span>)}
            <span>{c}</span>
          </button>
        ) : (
          <button key={c} type="button" className="word" aria-pressed={on} onClick={() => toggle(c)}>{c}</button>
        );
      })}
    </div>
  );

  return (
    <div className="picker">
      {error && <p className="error" id={`${inputId}-err`}><Icon name="circle-alert" size={18} />{error}</p>}
      {choices}
      <label className="label" htmlFor={inputId}>{label}</label>
      <div className="combo">
        <Icon name="search" size={18} />
        <input id={inputId} type="text" className="field" value={text} maxLength={200}
          onChange={type} onKeyDown={key} onFocus={() => setOpen(true)}
          onBlur={leave}
          placeholder={placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="done"
          role="combobox" aria-expanded={showing} aria-controls={`${inputId}-list`} aria-autocomplete="list"
          aria-activedescendant={showing && active >= 0 ? `${inputId}-opt-${active}` : undefined}
          aria-invalid={!!error} aria-describedby={describedBy} />
        <ul className="options" id={`${inputId}-list`} role="listbox" aria-label={label} hidden={!showing}>
          {showing && options.map((o, i) => (
            <li key={o.name + (o.isNew ? "+" : "")} id={`${inputId}-opt-${i}`} role="option" aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()} onClick={() => add([o.name])}>
              {shelf && !o.isNew && pic(o.name)}
              <span>{o.isNew ? <>Add “{o.name}”</> : o.name}</span>
              {has(o.name) && <span className="opt-note">Added</span>}
            </li>
          ))}
        </ul>
      </div>
      {hint && <p className="hint" id={`${inputId}-hint`}>{hint}</p>}
    </div>
  );
}
