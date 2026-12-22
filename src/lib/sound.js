export function playTimerChime() {
  try {
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    [[880,0],[1108.7,0.18],[1318.5,0.36]].forEach(([freq,delay])=>{
      const osc=ctx.createOscillator();
      const gain=ctx.createGain();
      osc.type="sine";
      osc.frequency.value=freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t0=ctx.currentTime+delay;
      gain.gain.setValueAtTime(0,t0);
      gain.gain.linearRampToValueAtTime(0.35,t0+0.02);
      gain.gain.exponentialRampToValueAtTime(0.001,t0+0.7);
      osc.start(t0);
      osc.stop(t0+0.75);
    });
    setTimeout(()=>ctx.close(),1600);
  } catch { /* audio or vibration unavailable */ }
  try { navigator.vibrate?.([200,100,200,100,400]); } catch { /* audio or vibration unavailable */ }
}

// ─── Success chime: a bright, satisfying "ta-da" when the recipe is ready ─────
export function playSuccessChime() {
  try {
    const ctx = new (window.AudioContext||window.webkitAudioContext)();
    // rising major arpeggio + a shimmer on top
    [[523.25,0],[659.25,0.09],[783.99,0.18],[1046.5,0.28]].forEach(([f,d])=>{
      const o=ctx.createOscillator(); o.type="sine"; o.frequency.value=f;
      const g=ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      const t0=ctx.currentTime+d;
      g.gain.setValueAtTime(0,t0);
      g.gain.linearRampToValueAtTime(0.32,t0+0.02);
      g.gain.exponentialRampToValueAtTime(0.001,t0+0.6);
      o.start(t0); o.stop(t0+0.65);
    });
    setTimeout(()=>ctx.close(),1400);
  } catch { /* audio or vibration unavailable */ }
  try { navigator.vibrate?.(120); } catch { /* audio or vibration unavailable */ }
}

// Repeating alarm: chimes every ~1.8s for up to 15 seconds, or until stopped.
// Returns a stop function.
export function startAlarmRing(onEnd) {
  let stopped = false;
  let plays = 0;
  playTimerChime();
  const id = setInterval(() => {
    plays++;
    if (stopped || plays >= 8) {
      clearInterval(id);
      if (!stopped) onEnd?.();
      return;
    }
    playTimerChime();
  }, 1800);
  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(id);
    onEnd?.();
  };
}


// Looping music while a recipe is being written (file-based, reliable on iOS)
let loop = null;
export function startLoop() {
  try {
    if (!loop) { loop = new Audio("/writing-music.mp3"); loop.loop = true; loop.volume = 0.75; }
    loop.currentTime = 0;
    loop.play().catch(() => {});
  } catch { /* audio unavailable */ }
}
export function stopLoop() {
  try { if (loop) { loop.pause(); loop.currentTime = 0; } } catch { /* nothing playing */ }
}
