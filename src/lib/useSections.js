import { useEffect, useRef, useState } from "react";

// Keeps track of which part of the form you're on, and jumps to any other.
export function useSections(ids) {
  const [at, setAt] = useState(0);
  const jumping = useRef(0);
  const key = ids.join();
  useEffect(() => {
    const list = key.split(",");
    let frame = 0;
    const look = () => {
      frame = 0;
      if (Date.now() < jumping.current) return;
      const line = window.innerHeight * 0.42;
      let now = 0;
      list.forEach((id, i) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) now = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && window.scrollY > 40) now = list.length - 1;
      setAt(now);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(look); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [key]);

  function jump(i) {
    const el = document.getElementById(ids[i]);
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    jumping.current = Date.now() + (calm ? 120 : 900);
    setAt(i);
    (el.closest("section") || el).scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }
  return [Math.min(at, ids.length - 1), jump];
}
