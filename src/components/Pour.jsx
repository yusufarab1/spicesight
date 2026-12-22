import { useEffect, useRef, useState } from "react";
import MixBowl from "./MixBowl.jsx";
import { blendRgb, spiceColor, spiceTexture } from "../lib/data.js";
import powderUrl from "../assets/art/t-powder.webp";
import herbUrl from "../assets/art/t-herb.webp";
import seedUrl from "../assets/art/t-seed.webp";
import gritUrl from "../assets/art/t-grit.webp";

const MAX = 8;
const KIND = { powder: 0, herb: 1, leaf: 1, seed: 2, grit: 3 };
const VERT = "attribute vec2 a; varying vec2 p; void main(){ p = a; gl_Position = vec4(a, 0., 1.); }";
// Seen from above: each spice is a band in the bowl. Stirring turns the middle
// faster than the edge, so the bands wind into each other, and grains of every
// spice scatter through the rest until it settles into a marbled rub.
const FRAG = `
precision highp float;
varying vec2 p;
uniform float t, count, reps;
uniform vec3 blend;
uniform vec3 color[${MAX}];
uniform float kind[${MAX}];
uniform sampler2D powder, herb, seed, grit;

float hash(vec2 v){ vec3 q = fract(vec3(v.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y) * 2. - 1.; }
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }

float wind(){ return 7.2 * (1. - exp(-t / 5.)); }
// Once wound, the middle keeps easing back and forth instead of winding forever
float sway(){ return .8 * sin(t * .4) * smoothstep(5., 10., t); }
float speed(float r){ return .30 + (7.2 / 5.) * exp(-t / 5.) * exp(-1.9 * r) + .32 * cos(t * .4) * smoothstep(5., 10., t) * exp(-1.9 * r); }
float angleAt(vec2 v){
  float r = length(v), turned = .30 * t + (wind() + sway()) * exp(-1.9 * r);
  vec2 s = rot(v, -turned);
  float warp = noise(s * 2.3 + 4.) * .30 + noise(s * 6.) * .10;
  return fract((atan(s.y, s.x) + warp * smoothstep(.0, .35, r)) / 6.2831853 + .5) * count * reps;
}
// Each band is a low ridge, raked by the spoon
float height(vec2 v){
  float r = length(v), f = fract(angleAt(v));
  float ridge = (.5 - .5 * cos(6.2831853 * f)) * smoothstep(.02, .4, r);
  float rake = sin(r * 46. + noise(rot(v, -.3 * t) * 3.) * 4.) * .10 * smoothstep(1.2, 4., t);
  return (ridge * 1.5 * mix(1., .42, smoothstep(3., 11., t)) + rake * .6) * .05;
}
float grainOf(float k, vec2 u){
  if (k < .5) return texture2D(powder, u * 2.6).r;
  if (k < 1.5) return texture2D(herb, u * 1.7).r;
  if (k < 2.5) return texture2D(seed, u * 1.6).r;
  return texture2D(grit, u * 2.1).r;
}
vec3 hard(vec3 b, float g){ return g < .5 ? 2. * b * g : 1. - 2. * (1. - b) * (1. - g); }
void pick(float i, out vec3 c, out float k){
  c = color[0]; k = kind[0];
  for (int j = 0; j < ${MAX}; j++) if (abs(float(j) - i) < .5) { c = color[j]; k = kind[j]; }
}
// The nearest of many scattered points: one id per grain, with no visible grid
vec3 speck(vec2 v){
  vec2 c = floor(v - .5), best = c; float d = 9.;
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec2 n = c + vec2(float(x), float(y)); vec2 at = n + .15 + .7 * vec2(hash(n), hash(n + 37.));
    float e = dot(v - at, v - at); if (e < d) { d = e; best = n; }
  }
  return vec3(hash(best + 5.), hash(best + 71.), hash(best + 13.));
}
vec3 look(vec2 v, vec2 u, float band){
  float f = fract(band), edge = min(f, 1. - f), i = floor(band), r = length(v);
  vec3 h = speck(u * 210.);
  // Loose grains cross the edges first, more of them as the bands wind tighter,
  // then every spice turns up everywhere
  float reach = .05 + .38 * smoothstep(1., 11., t);
  float over = h.x * h.x * reach + noise(u * 34.) * .03;
  if (over > edge) i += f < .5 ? -1. : 1.;
  if (h.y < .20 * smoothstep(3., 12., t)) i = floor(h.z * count);
  i = mod(i + count * 4., count);
  vec3 c; float k; pick(i, c, k);
  c = mix(c, blend, .5 * smoothstep(2.5, 11., t));   // everything takes on the colour of the rub
  return hard(c, clamp(grainOf(k, u) * 1.02 + .02 + (h.x - .5) * .08, 0., 1.));
}
void main(){
  float r = length(p);
  float fill = smoothstep(0., 1., t / 1.1) * 1.25;
  float rim = fill + noise(rot(p, -.3 * t) * 7.) * .06 + noise(p * 26.) * .015;
  if (r > min(rim, 1.)) { gl_FragColor = vec4(0.); return; }
  // Two copies of the grain, each carried along and reset out of step, so it
  // flows with the stir and never smears
  float T = 1.5, w = speed(r), band = angleAt(p);
  vec3 col = vec3(0.); float total = 0.;
  for (int n = 0; n < 2; n++) {
    float ph = fract(t / T + float(n) * .5), turn = floor(t / T + float(n) * .5);
    float k = pow(1. - abs(2. * ph - 1.), 1.6) + .0001;
    vec2 u = rot(p, -w * (ph - .5) * T) * .5 + vec2(turn * .37 + float(n) * .21, turn * .73);
    col += look(p, u, band) * k; total += k;
  }
  col /= total;
  float e = .006, hh = height(p);
  vec2 g = vec2(height(p + vec2(e, 0.)) - hh, height(p + vec2(0., e)) - hh) / e;
  vec3 nrm = normalize(vec3(-g * 1.25, 1.));
  float light = .42 + .80 * max(0., dot(nrm, normalize(vec3(-.46, .6, .72))));
  light *= 1. - .22 * smoothstep(.35, 1., r) - .5 * smoothstep(rim - .05, rim, r) * step(rim, 1.);
  gl_FragColor = vec4(clamp(col * light * 1.06, 0., 1.), 1.);
}`;

const load = (url) => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = url; });

async function stir(canvas, spices, alive) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) throw new Error("no webgl");
  const images = await Promise.all([powderUrl, herbUrl, seedUrl, gritUrl].map(load));
  if (!alive()) return () => {};
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  ["powder", "herb", "seed", "grit"].forEach((name, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, images[i]);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(at(name), i);
  });
  const list = spices.slice(0, MAX);
  const rgb = list.flatMap((s) => spiceColor(s).match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16) / 255));
  gl.uniform3fv(at("color"), new Float32Array([...rgb, ...Array(MAX * 3 - rgb.length).fill(0)]));
  gl.uniform1fv(at("kind"), new Float32Array(Array.from({ length: MAX }, (_, i) => KIND[spiceTexture(list[i] || "")] ?? 0)));
  gl.uniform3fv(at("blend"), blendRgb(list.map((name) => ({ name, share: 1 / list.length }))).map((v) => v / 255));
  gl.uniform1f(at("count"), list.length);
  gl.uniform1f(at("reps"), list.length <= 2 ? 3 : list.length <= 4 ? 2 : 1);
  const time = at("t");
  let size = 0;
  const resize = (px) => { size = Math.round(px); canvas.width = canvas.height = size; gl.viewport(0, 0, size, size); };
  resize(Math.min(860, Math.max(320, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
  const draw = (t) => { gl.uniform1f(time, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(5); return () => {}; }
  let frame = 0, begin = 0, last = 0, slow = 0;
  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    begin ||= now;
    // Slower phones get a smaller picture instead of a jerky one
    const took = last ? now - last : 16;
    slow = took > 30 && took < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && size > 300) { resize(size * 0.72); slow = 0; }
    last = now;
    draw((now - begin) / 1000);
  };
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}

// Your spices being stirred together while the recipe is written.
export default function Pour({ spices }) {
  const ref = useRef(null);
  const [plain, setPlain] = useState(false);
  useEffect(() => {
    if (plain) return;
    let live = true, stop = () => {};
    const canvas = ref.current, lost = () => { if (live) setPlain(true); };
    canvas.addEventListener("webglcontextlost", lost);
    stir(canvas, spices, () => live)
      .then((s) => { if (live) stop = s; else s(); })
      .catch(() => { if (live) setPlain(true); }); // no graphics support: show the finished rub
    return () => { live = false; stop(); canvas.removeEventListener("webglcontextlost", lost); };
  }, [spices, plain]);
  if (plain) return <div className="pour-still"><MixBowl mix={spices.map((spice) => ({ spice }))} /></div>;
  return <span className="mixbowl pour" aria-hidden="true"><canvas ref={ref} /></span>;
}
