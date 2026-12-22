import { useEffect, useId, useRef } from "react";
import Icon from "./Icon.jsx";

// Native <dialog>: focus stays inside, Escape closes, focus returns after.
// Slides up from the bottom on phones, sits centered on larger screens.
export default function Sheet({ title, onClose, locked = false, children, footer }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); if (!locked) onClose(); }}
      onClick={(e) => { if (e.target === ref.current && !locked) onClose(); }}>
      <div className="sheet-in">
        <header className="sheet-head">
          <h2 id={id} tabIndex={-1}>{title}</h2>
          {!locked && (
            <button type="button" className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
          )}
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
