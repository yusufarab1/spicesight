import { IS_NATIVE } from "./client.js";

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


// Looping music while a recipe is being written.
const TRACK = "/writing-music.mp3";
let loop = null; // web: an <audio> element (reliable on iOS)

// Android app: play from memory with a large buffer, so the sound keeps going
// smoothly even when the phone is busy drawing, and the loop has no gap.
let ctx = null, song = null, source = null, wanted = false;
const loadSong = () => (song ||= fetch(TRACK).then((r) => r.arrayBuffer())
  .then((data) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(data))
  .catch((err) => { song = null; throw err; }));
if (IS_NATIVE) setTimeout(() => loadSong().catch(() => {}), 2500);

function startElement() {
  if (!loop) { loop = new Audio(TRACK); loop.loop = true; loop.volume = 0.75; }
  loop.currentTime = 0;
  loop.play().catch(() => {});
}
async function startBuffered() {
  try {
    ctx ||= new AudioContext({ latencyHint: "playback" });
    const ready = ctx.resume(); // must begin inside the tap
    const buffer = await loadSong();
    await ready;
    if (!wanted || source) return;
    const gain = ctx.createGain();
    gain.gain.value = 0.75;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(ctx.destination);
    source.start();
  } catch { if (wanted) startElement(); }
}
export function startLoop() {
  wanted = true;
  try { if (IS_NATIVE) startBuffered(); else startElement(); } catch { /* audio unavailable */ }
}
export function stopLoop() {
  wanted = false;
  try {
    if (source) { source.stop(); source.disconnect(); source = null; ctx.suspend(); }
    if (loop) { loop.pause(); loop.currentTime = 0; }
  } catch { /* nothing playing */ }
}
