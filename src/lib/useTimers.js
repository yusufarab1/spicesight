import { useCallback, useEffect, useRef, useState } from "react";
import { startAlarmRing } from "./sound.js";

// Every kitchen timer in the app lives here, so a timer started on step 2
// keeps running while you read step 3 or browse saved recipes. Time left is
// measured against the clock, so a locked phone doesn't make timers run late.
export function useTimers() {
  const [timers, setTimers] = useState([]);
  const [now, setNow] = useState(() => Date.now());
  const [ringing, setRinging] = useState(null);
  const latest = useRef(timers);
  const stopRef = useRef(null);
  useEffect(() => { latest.current = timers; }, [timers]);

  const silence = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setRinging(null);
    setTimers((all) => all.filter((t) => !(t.done && t.quick)));
  }, []);

  const anyRunning = timers.some((t) => t.endAt);
  useEffect(() => {
    if (!anyRunning) return;
    const id = setInterval(() => {
      const at = Date.now();
      setNow(at);
      const finished = latest.current.filter((t) => t.endAt && t.endAt <= at);
      if (!finished.length) return;
      const ids = finished.map((t) => t.id);
      latest.current = latest.current.map((t) => (ids.includes(t.id) ? { ...t, endAt: null, left: 0, done: true } : t));
      setTimers(latest.current);
      stopRef.current?.();
      setRinging(finished.map((t) => t.label).join(" and "));
      stopRef.current = startAlarmRing(() => {
        stopRef.current = null;
        setRinging(null);
        setTimers((all) => all.filter((t) => !(t.done && t.quick)));
      });
    }, 250);
    return () => clearInterval(id);
  }, [anyRunning]);
  useEffect(() => () => stopRef.current?.(), []);

  const start = useCallback((id, label, secs, quick = false) => {
    const at = Date.now();
    setNow(at);
    setTimers((all) => [...all.filter((t) => t.id !== id), { id, label, total: secs, left: secs, endAt: at + secs * 1000, done: false, quick }]);
  }, []);
  const toggle = useCallback((id) => {
    const at = Date.now();
    setNow(at);
    setTimers((all) => all.map((t) => {
      if (t.id !== id || t.done) return t;
      return t.endAt
        ? { ...t, left: Math.max(1, Math.ceil((t.endAt - at) / 1000)), endAt: null }
        : { ...t, endAt: at + t.left * 1000 };
    }));
  }, []);
  const remove = useCallback((id) => setTimers((all) => all.filter((t) => t.id !== id)), []);

  const view = timers.map((t) => ({
    ...t,
    running: !!t.endAt,
    left: t.endAt ? Math.min(t.total, Math.max(0, Math.ceil((t.endAt - now) / 1000))) : t.left,
  }));
  return { timers: view, get: (id) => view.find((t) => t.id === id), start, toggle, remove, ringing, silence };
}
