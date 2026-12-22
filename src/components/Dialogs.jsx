import { useState } from "react";
import Icon from "./Icon.jsx";
import Sheet from "./Sheet.jsx";
import { signInWithGoogle } from "../lib/useAccount.js";
import { niceAmount, people } from "../lib/format.js";

const AFFILIATE_TAG = "spicesight-20"; // your Amazon Associates tag
const buyUrl = (spice) => `https://www.amazon.com/s?k=${encodeURIComponent(`${spice} spice`)}&tag=${AFFILIATE_TAG}`;

export function ShoppingList({ recipe, onClose }) {
  const [checked, setChecked] = useState([]);
  const [copied, setCopied] = useState("");
  const toggle = (k) => setChecked((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]));
  const sections = [
    { title: "Meat", items: [{ name: recipe.meat, amount: recipe.amount || `for ${people(recipe.servings)}` }] },
    { title: "Spices", buy: true, items: (recipe.spice_mix || []).map((s) => ({ name: s.spice, amount: niceAmount(s.amount) })) },
    ...(recipe.veggies?.length ? [{ title: "Vegetables", items: recipe.veggies.map((v) => ({ name: v, amount: "" })) }] : []),
  ];
  const total = sections.reduce((n, s) => n + s.items.length, 0);

  async function copy() {
    const text = [
      `Shopping list: ${recipe.recipe_name}`, `Serves ${people(recipe.servings)}`, "",
      ...sections.flatMap((s) => [s.title, ...s.items.map((i) => `- ${[i.amount, i.name].filter(Boolean).join(" ")}`), ""]),
      "Made with SpiceSight, spicesight.app",
    ].join("\n");
    try { await navigator.clipboard.writeText(text); setCopied("Copied"); } catch { setCopied("Couldn’t copy"); }
    setTimeout(() => setCopied(""), 2500);
  }

  return (
    <Sheet title="Shopping list" onClose={onClose} footer={
      <button type="button" className="btn primary big" onClick={copy}><Icon name={copied === "Copied" ? "check" : "copy"} /><span aria-live="polite">{copied || "Copy list"}</span></button>
    }>
      <p className="hint" aria-live="polite">{checked.length} of {total} ticked off</p>
      {sections.map((s) => (
        <section key={s.title} className="shop">
          <h3>{s.title}</h3>
          <ul>
            {s.items.map((it, i) => {
              const k = `${s.title}${i}`;
              return (
                <li key={k}>
                  <label className="tick">
                    <input type="checkbox" checked={checked.includes(k)} onChange={() => toggle(k)} />
                    <span className="box" aria-hidden="true"><Icon name="check" size={16} /></span>
                    <span className="tick-name">{it.name}<small>{it.amount}</small></span>
                  </label>
                  {s.buy && (
                    <a className="textbtn" href={buyUrl(it.name)} target="_blank" rel="noopener noreferrer sponsored" aria-label={`Buy ${it.name} on Amazon`}>
                      Buy<Icon name="external-link" size={16} />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="hint">As an Amazon Associate, SpiceSight earns from qualifying purchases made through Buy links.</p>
    </Sheet>
  );
}

export function SignIn({ onClose }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try { await signInWithGoogle(); }
    catch (e) { setErr(`${e.message || "Google sign-in didn’t open."} Check your connection and try again.`); }
    setBusy(false);
  }
  return (
    <Sheet title="Sign in" onClose={onClose}>
      <p>Your saved recipes will follow you to any phone or computer. Recipes already on this device move into your account.</p>
      <button type="button" className="btn big google" onClick={go} disabled={busy}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
        </svg>
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {err && <p className="error" role="alert"><Icon name="circle-alert" size={16} />{err}</p>}
    </Sheet>
  );
}

export function DeleteAccount({ onDelete, onClose }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try { await onDelete(); onClose(); }
    catch { setErr("That didn’t go through, and your account is unchanged. Try again, or email futurespicesight@gmail.com."); setBusy(false); }
  }
  return (
    <Sheet title="Delete your account?" onClose={onClose} locked={busy} footer={<>
      <button type="button" className="btn big" onClick={onClose} disabled={busy}>Keep account</button>
      <button type="button" className="btn danger big" onClick={go} disabled={busy}>{busy ? "Scheduling…" : "Schedule deletion"}</button>
    </>}>
      <p>You’ll be signed out now. Your account and every saved recipe are permanently deleted in <strong>14 days</strong>.</p>
      <p>Sign back in before then if you change your mind.</p>
      {err && <p className="error" role="alert"><Icon name="circle-alert" size={16} />{err}</p>}
    </Sheet>
  );
}

export function PendingDeletion({ purgeAt, onRestore, onLeave }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const date = purgeAt ? new Date(purgeAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }) : "the scheduled date";
  async function restore() {
    setBusy(true); setErr("");
    try { await onRestore(); } catch { setErr("Your account couldn’t be restored just now. Check your connection and try again."); setBusy(false); }
  }
  return (
    <Sheet title="This account is set to be deleted" locked onClose={() => {}} footer={<>
      <button type="button" className="btn big" onClick={onLeave} disabled={busy}>Sign out</button>
      <button type="button" className="btn primary big" onClick={restore} disabled={busy}>{busy ? "Restoring…" : "Keep my account"}</button>
    </>}>
      <p>Your account and saved recipes will be permanently deleted on <strong>{date}</strong>. Keep your account and everything stays as it was.</p>
      <p>If you sign out, deletion goes ahead as scheduled.</p>
      {err && <p className="error" role="alert"><Icon name="circle-alert" size={16} />{err}</p>}
    </Sheet>
  );
}

export function IosInstall({ onClose }) {
  return (
    <Sheet title="Install SpiceSight" onClose={onClose} footer={<button type="button" className="btn primary big" onClick={onClose}>Got it</button>}>
      <ol className="plain">
        <li>Tap Safari’s <strong>Share</strong> button, the square with an upward arrow.</li>
        <li>Choose <strong>Add to Home Screen</strong>. Scroll down if you don’t see it.</li>
      </ol>
    </Sheet>
  );
}
