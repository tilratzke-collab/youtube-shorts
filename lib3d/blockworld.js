// blockworld.js – reusable Three.js kit for the 3D "Warum ist das so gebaut?" Shorts.
// Own block characters (rounded cube heads with drawn faces), a colourful town, rooms, a dark
// explainer board, a camera director and small effects. Everything is a pure function of the
// timeline time t: an episode's world.js builds its scene once and poses it in render(t).
// No Math.random, Date.now or requestAnimationFrame here (HyperFrames seeks frame by frame).
//
// An episode imports it as  import * as B from "./lib/blockworld.js";  (tools3d/render.sh copies
// lib3d/ into the episode's assets/lib/ before every check, snapshot or render).
import * as THREE from "./three.module.js";
export { THREE };

export const W = 1080, H = 1920, TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const eio = (u) => { u = clamp(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
export const eout = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const ein = (u) => Math.pow(clamp(u), 2.2);
export const eback = (u, s = 1.7) => { u = clamp(u) - 1; return 1 + u * u * ((s + 1) * u + s); };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const pulse = (t, a, b) => (t >= a && t < b ? 1 : 0);
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ stage
export function createStage(canvasId = "world-canvas", { exposure = 1.05, tone = "aces" } = {}) {
  const canvas = document.getElementById(canvasId);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = tone === "neutral" ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
  return { renderer, cam };
}
/** Hand the per-frame function to HyperFrames (see compositions/world.html) and signal "built". */
export function bindRender(fn) {
  window.__worldRender = fn;
  fn(window.__worldT || 0);
  if (window.__worldResolve) window.__worldResolve();
}

// ------------------------------------------------------------------ materials
const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const _toon = new Map();
/** Cel-shaded material (cached per colour unless extra options are given). */
export function toon(color, extra) {
  if (extra) return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
  if (!_toon.has(color)) _toon.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
  return _toon.get(color);
}
export const INK = new THREE.MeshBasicMaterial({ color: 0x141414 });
export const add = (o, parent) => (parent.add(o), o);
export function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, typeof mat === "string" ? toon(mat) : mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
export function box(parent, w, h, d, color, x = 0, y = 0, z = 0) { return mesh(new THREE.BoxGeometry(w, h, d), color, parent, x, y, z); }
/** Box with rounded edges (r = edge radius), for heads, hands and soft props. */
export function roundedBox(w, h, d, r = 0.05, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = V3(clamp(v.x, -inner.x, inner.x), clamp(v.y, -inner.y, inner.y), clamp(v.z, -inner.z, inner.z));
    const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) n.normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
  }
  g.computeVertexNormals(); return g;
}
/** Flat shape on the ground (rotated to XZ). */
export function flat(parent, geo, color, x = 0, y = 0.01, z = 0) { const m = mesh(geo, color, parent, x, y, z); m.rotation.x = -Math.PI / 2; return m; }
/** Canvas texture: draw(ctx, w, h). */
export function canvasTex(w, h, draw, { repeat = null, nearest = false } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  if (nearest) t.magFilter = THREE.NearestFilter;
  return t;
}
/** Flat sign / poster with text (canvas), facing +z. */
export function sign(parent, text, { w = 2, h = 0.6, bg = "#ffffff", fg = "#151515", font = 900, border = "#151515", size = 0.62 } = {}) {
  const tex = canvasTex(512, Math.round(512 * h / w), (g, cw, ch) => {
    g.fillStyle = border; g.fillRect(0, 0, cw, ch); g.fillStyle = bg; g.fillRect(10, 10, cw - 20, ch - 20);
    g.fillStyle = fg; g.font = `${font} ${Math.round(ch * size)}px Inter, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cw / 2, ch / 2 + 2);
  });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex, gradientMap: ramp }), parent);
}

// ------------------------------------------------------------------ sky, light, ground
export function skyAndLight(scene, { top = "#2f8cf0", mid = "#7cc6ff", bottom = "#dff4ff", fog = "#cdeeff", fogNear = 60, fogFar = 320, sun = 2.3 } = {}) {
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bot: { value: new THREE.Color(bottom) } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 p; void main(){ float h=p.y; vec3 c = h>0.2 ? mix(mid, top, smoothstep(0.2,0.8,h)) : mix(bot, mid, smoothstep(-0.02,0.2,h)); gl_FragColor=vec4(c,1.0); }",
  })));
  if (fog) scene.fog = new THREE.Fog(fog, fogNear, fogFar);
  scene.add(new THREE.HemisphereLight("#eef8ff", "#7aa860", 1.45));
  const s = new THREE.DirectionalLight("#fff1d6", sun); s.position.set(30, 60, 40); scene.add(s);
  const rim = new THREE.DirectionalLight("#b4dcff", 0.75); rim.position.set(-40, 25, -60); scene.add(rim);
}
/** Puffy clouds; returns a function(t) that lets them drift. */
export function clouds(scene, { n = 18, seed = 5, y = [30, 60], x = [-120, 120], z = [-200, 40] } = {}) {
  const r = rng(seed), g = new THREE.IcosahedronGeometry(1, 2), list = [];
  for (let i = 0; i < n; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(g, toon("#ffffff")); b.position.set((k - 2) * 2.4, (k % 2) * 1.1, (r() - 0.5) * 2); b.scale.setScalar(2 + r() * 1.5); c.add(b); }
    c.position.set(lerp(x[0], x[1], r()), lerp(y[0], y[1], r()), lerp(z[0], z[1], r())); c.scale.setScalar(0.8 + r());
    scene.add(c); list.push([c, c.position.x]);
  }
  return (t) => { for (const [c, x0] of list) c.position.x = x0 + t * 0.6; };
}
export function ground(scene, color = "#77cc55", size = 600) { const g = flat(scene, new THREE.PlaneGeometry(size, size), color, 0, 0, 0); return g; }

// ------------------------------------------------------------------ textures
export const TEX = {
  cobble: () => canvasTex(512, 512, (g) => {
    g.fillStyle = "#b9b4ae"; g.fillRect(0, 0, 512, 512);
    const r = rng(3);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const ox = (y % 2) * 32, v = 205 + Math.floor(r() * 30);
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.roundRect(x * 64 + ox + 4 - 32, y * 64 + 4, 56, 56, 10); g.fill();
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.roundRect(x * 64 + ox + 4 + 480, y * 64 + 4, 56, 56, 10); g.fill();
    }
  }, { repeat: [1, 1] }),
  wood: () => canvasTex(256, 512, (g) => {
    const r = rng(9);
    for (let k = 0; k < 4; k++) { const v = r(); g.fillStyle = `rgb(${200 + v * 30},${140 + v * 25},${80 + v * 20})`; g.fillRect(k * 64, 0, 64, 512); g.fillStyle = "rgba(90,50,20,0.35)"; g.fillRect(k * 64, 0, 3, 512); g.fillRect(k * 64, (r() * 512) | 0, 64, 3); }
  }),
  stripes: (a = "#cfe3ff", b = "#b8d4fb", n = 8) => canvasTex(512, 64, (g) => { for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect((k * 512) / n, 0, 512 / n + 1, 64); } }),
  checker: (a = "#ffd84a", b = "#ffc531", n = 8) => canvasTex(512, 512, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect((x * 512) / n, (y * 512) / n, 512 / n + 1, 512 / n + 1); } }),
};

// ------------------------------------------------------------------ town
const HOUSE_COLS = ["#ffb3c7", "#ffd166", "#9ad1ff", "#b8f2a8", "#ffa07a", "#d7b8ff", "#fff1a8", "#8ee3d4"];
const ROOF_COLS = ["#e8505b", "#4b6cb7", "#7a4a2a", "#3aa76d", "#ff7f50"];
/** One town house facing +z (front at z = d/2). Returns the group (position its base). */
export function house(parent, { w = 6, h = 7, d = 5, color = "#ffd166", roof = "#e8505b", floors = 2, awning = null, seed = 1 } = {}) {
  const r = rng(seed), g = new THREE.Group(); parent.add(g);
  box(g, w, h, d, color, 0, h / 2, 0);
  box(g, w + 0.3, 0.35, d + 0.3, "#f5f1ea", 0, h + 0.17, 0);                                // cornice
  const rf = mesh(new THREE.CylinderGeometry(0.01, Math.max(w, d) * 0.62, 2.2, 4, 1), roof, g, 0, h + 1.4, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  const fh = (h - 0.4) / floors;
  for (let f = 0; f < floors; f++) {
    const n = Math.max(1, Math.floor(w / 2.1));
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + (w / n) * (k + 0.5), y = 0.2 + fh * (f + 0.55);
      if (f === 0 && k === Math.floor(n / 2)) { box(g, 1.1, 2.1, 0.12, "#7a4a2a", x, 1.05, d / 2 + 0.03); box(g, 0.12, 0.12, 0.1, "#ffd54a", x + 0.35, 1.05, d / 2 + 0.12); continue; }
      box(g, 1.15, 1.35, 0.1, "#fdfbf6", x, y, d / 2 + 0.03);
      box(g, 0.95, 1.15, 0.1, r() > 0.3 ? "#8fd3ff" : "#ffe9a8", x, y, d / 2 + 0.06);
      box(g, 0.08, 1.15, 0.1, "#fdfbf6", x, y, d / 2 + 0.09);
      if (f > 0 && r() > 0.5) { box(g, 1.3, 0.14, 0.45, "#fdfbf6", x, y - 0.75, d / 2 + 0.2); for (let p = 0; p < 3; p++) mesh(new THREE.IcosahedronGeometry(0.17, 1), ["#ff6b9a", "#ffd23f", "#ff8c42"][p], g, x - 0.4 + p * 0.4, y - 0.55, d / 2 + 0.3); }
    }
  }
  if (awning) { const a = box(g, w * 0.9, 0.12, 1.4, awning, 0, 2.6, d / 2 + 0.7); a.rotation.x = 0.25; }
  return g;
}
/**
 * A colourful street along the z axis: cobbles from x=-hw to hw, sidewalks, two rows of houses,
 * lamps, bunting and potted trees. Returns { group, tick(t) } (bunting sways).
 */
export function town(scene, { length = 120, z0 = 30, halfWidth = 6, seed = 7, bunting = true } = {}) {
  const r = rng(seed), group = new THREE.Group(); scene.add(group);
  const cob = TEX.cobble(); cob.repeat.set(halfWidth * 2 / 4, length / 4);
  flat(group, new THREE.PlaneGeometry(halfWidth * 2, length), new THREE.MeshToonMaterial({ map: cob, gradientMap: ramp }), 0, 0.01, z0 - length / 2);
  const red = flat(group, new THREE.PlaneGeometry(1.4, length), "#c9573f", 0, 0.015, z0 - length / 2);
  for (const sx of [-1, 1]) box(group, 3, 0.18, length, "#e9e3d8", sx * (halfWidth + 1.5), 0.09, z0 - length / 2);
  const tickers = [];
  for (const sx of [-1, 1]) {
    let z = z0 - 3;
    let i = 0;
    while (z > z0 - length + 4) {
      const w = 5 + r() * 3, h = 6 + r() * 5, d = 6;
      const hg = house(group, { w, h, d, color: HOUSE_COLS[(i * 3 + (sx > 0 ? 1 : 0)) % HOUSE_COLS.length], roof: ROOF_COLS[i % ROOF_COLS.length], floors: h > 9 ? 3 : 2, awning: r() > 0.6 ? ["#ff5f6d", "#3fa7ff", "#ffcc33"][i % 3] : null, seed: seed * 31 + i * 7 + (sx > 0 ? 3 : 0) });
      hg.position.set(sx * (halfWidth + 3 + d / 2), 0, z - w / 2); hg.rotation.y = -sx * Math.PI / 2;
      z -= w + 0.2; i++;
    }
    for (let zz = z0 - 6; zz > z0 - length + 6; zz -= 12) {
      const L = new THREE.Group(); group.add(L); L.position.set(sx * (halfWidth + 0.6), 0, zz);
      mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), "#2b2f3a", L, 0, 1.8, 0);
      mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff3c2" }), L, 0, 3.75, 0);
      const pot = new THREE.Group(); group.add(pot); pot.position.set(sx * (halfWidth + 0.7), 0, zz - 6);
      mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.6, 10), "#c46a3c", pot, 0, 0.3, 0);
      mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 6), "#8a5a34", pot, 0, 1.1, 0);
      mesh(new THREE.IcosahedronGeometry(0.85, 1), ["#4fc35a", "#3fb874", "#7bd44a"][(zz | 0) % 3 < 0 ? 0 : (zz | 0) % 3], pot, 0, 2.1, 0);
    }
  }
  if (bunting) {
    const cols = ["#ff5f6d", "#ffd23f", "#3fa7ff", "#58d68d", "#b388ff", "#ff9f43"];
    for (let zz = z0 - 8; zz > z0 - length + 8; zz -= 9) {
      const strand = new THREE.Group(); group.add(strand); strand.position.set(0, 0, zz);
      const n = 14, span = (halfWidth + 3) * 2;
      for (let k = 0; k <= n; k++) {
        const u = k / n, x = -span / 2 + span * u, y = 6.6 - Math.sin(u * Math.PI) * 1.1;
        const f = mesh(new THREE.ConeGeometry(0.28, 0.6, 3), cols[(k + ((zz / 9) | 0)) % cols.length], strand, x, y - 0.3, 0); f.rotation.x = Math.PI;
        tickers.push((t) => { f.rotation.z = Math.sin(t * 2.4 + k + zz) * 0.18; });
      }
    }
  }
  return { group, tick: (t) => { for (const f of tickers) f(t); } };
}
/** Simple room interior (floor at y=0, back wall at z=-d/2, open to +z). */
export function room(scene, { w = 10, d = 8, h = 4.2, wall = "#cfe3ff", wall2 = "#b8d4fb", floor = "wood", window: win = true } = {}) {
  const g = new THREE.Group(); scene.add(g);
  const fl = floor === "wood" ? (() => { const t = TEX.wood(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2, d / 2); return new THREE.MeshToonMaterial({ map: t, gradientMap: ramp }); })() : toon(floor);
  flat(g, new THREE.PlaneGeometry(w, d), fl, 0, 0, 0);
  const st = TEX.stripes(wall, wall2, 16); st.wrapS = THREE.RepeatWrapping; st.repeat.set(w / 4, 1);
  const wm = new THREE.MeshToonMaterial({ map: st, gradientMap: ramp });
  mesh(new THREE.PlaneGeometry(w, h), wm, g, 0, h / 2, -d / 2);
  const lw = mesh(new THREE.PlaneGeometry(d, h), wm, g, -w / 2, h / 2, 0); lw.rotation.y = Math.PI / 2;
  const rw = mesh(new THREE.PlaneGeometry(d, h), wm, g, w / 2, h / 2, 0); rw.rotation.y = -Math.PI / 2;
  box(g, w, 0.2, 0.08, "#ffffff", 0, 0.1, -d / 2 + 0.04);
  const ceil = mesh(new THREE.PlaneGeometry(w, d), "#f4efe6", g, 0, h, 0); ceil.rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 20), new THREE.MeshBasicMaterial({ color: "#fffbe8" }), g, 0, h - 0.06, 0);
  if (win) { box(g, 2.6, 1.8, 0.1, "#ffffff", w * 0.22, 2.3, -d / 2 + 0.05); box(g, 2.3, 1.5, 0.1, "#9fd8ff", w * 0.22, 2.3, -d / 2 + 0.09); box(g, 0.08, 1.5, 0.1, "#ffffff", w * 0.22, 2.3, -d / 2 + 0.13); }
  const pl = new THREE.PointLight("#fff1d0", 18, 14, 1.6); pl.position.set(0, h - 0.6, 0); g.add(pl);
  return g;
}
/** Dark explainer space with a glowing grid floor (for "so funktioniert's" shots). */
export function board(scene, { color = "#0b1530", grid = "#2a4a8a" } = {}) {
  scene.background = new THREE.Color(color);
  scene.add(new THREE.HemisphereLight("#dfe9ff", "#203050", 1.6));
  const s = new THREE.DirectionalLight("#ffffff", 1.6); s.position.set(5, 10, 8); scene.add(s);
  const gh = new THREE.GridHelper(60, 60, grid, grid); gh.material.transparent = true; gh.material.opacity = 0.45; scene.add(gh);
  return gh;
}
/** A thick 3D line (tube) between two points; set .visible / scale for reveals. */
export function stick(parent, a, b, color = "#ffd84a", r = 0.04) {
  const d = b.clone().sub(a), m = mesh(new THREE.CylinderGeometry(r, r, 1, 10), new THREE.MeshBasicMaterial({ color }), parent);
  m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.scale.y = d.length(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
  return m;
}

// ------------------------------------------------------------------ faces (canvas, drawn on the head's front)
const FACES = {};
export const MOODS = ["zombie", "zgroan", "zblink", "evil", "evillaugh", "fierce", "cry", "neutral", "happy", "laugh", "proud", "smug", "shock", "annoyed", "determined", "cheer", "sad", "talk", "sleep", "worried", "mew", "mog", "mewsmile", "scream", "furious"];
function drawFace(kind, skin) {
  return canvasTex(512, 512, (g) => {
    if (skin && skin !== "none") { g.fillStyle = skin; g.fillRect(0, 0, 512, 512); }
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#1b1410"; g.lineWidth = 20;
    const L = 172, R = 340, EY = 222, MY = 352;
    const eye = (x, y, r = 42) => { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y, r * 0.8, r, 0, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; g.beginPath(); g.ellipse(x + 4, y + 6, r * 0.5, r * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 12, y - 6, r * 0.18, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; };
    const arc = (x, y, r, a0, a1) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
    const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const brows = (dl, dr) => { line(L - 40, EY - 62 + dl, L + 34, EY - 70 - dl); line(R - 34, EY - 70 - dr, R + 40, EY - 62 + dr); };
    const mouthOpen = (w, h) => { g.beginPath(); g.moveTo(256 - w, MY - 14); g.quadraticCurveTo(256, MY - 4, 256 + w, MY - 14); g.quadraticCurveTo(256, MY + h * 1.7, 256 - w, MY - 14); g.fill(); g.save(); g.clip(); g.fillStyle = "#ff6b7e"; g.beginPath(); g.ellipse(256, MY + h, w * 0.55, h * 0.5, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.fillRect(256 - w, MY - 20, w * 2, 18); g.restore(); };
    const blush = () => { g.fillStyle = "rgba(255,120,120,0.35)"; g.beginPath(); g.ellipse(L - 50, MY - 50, 34, 20, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(R + 50, MY - 50, 34, 20, 0, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; };
    switch (kind) {
      case "neutral": eye(L, EY); eye(R, EY); brows(0, 0); line(226, MY, 290, MY); break;
      case "talk": eye(L, EY); eye(R, EY); brows(0, 0); mouthOpen(44, 30); break;
      case "happy": eye(L, EY); eye(R, EY); brows(-4, -4); arc(256, MY - 50, 64, 0.35, Math.PI - 0.35); blush(); break;
      case "laugh": arc(L, EY + 12, 30, Math.PI + 0.3, TAU - 0.3); arc(R, EY + 12, 30, Math.PI + 0.3, TAU - 0.3); brows(-6, -6); mouthOpen(86, 66); blush(); break;
      case "proud": arc(L, EY + 10, 28, Math.PI + 0.3, TAU - 0.3); arc(R, EY + 10, 28, Math.PI + 0.3, TAU - 0.3); brows(-8, -8); arc(256, MY - 56, 74, 0.3, Math.PI - 0.3); break;
      case "smug": line(L - 34, EY, L + 30, EY); g.beginPath(); g.ellipse(L, EY + 14, 18, 14, 0, 0, TAU); g.fill(); line(R - 30, EY, R + 34, EY); g.beginPath(); g.ellipse(R, EY + 14, 18, 14, 0, 0, TAU); g.fill(); line(R - 36, EY - 66, R + 36, EY - 80); g.beginPath(); g.moveTo(206, MY + 4); g.quadraticCurveTo(262, MY + 24, 306, MY - 18); g.stroke(); break;
      case "shock": eye(L, EY - 4, 58); eye(R, EY - 4, 58); arc(L, EY - 40, 62, Math.PI + 0.75, TAU - 0.75); arc(R, EY - 40, 62, Math.PI + 0.75, TAU - 0.75); g.beginPath(); g.ellipse(256, MY + 30, 42, 58, 0, 0, TAU); g.fill(); g.fillStyle = "#ff6b7e"; g.beginPath(); g.ellipse(256, MY + 62, 26, 18, 0, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; break;
      case "scream": eye(L, EY - 6, 62); eye(R, EY - 6, 62); arc(L, EY - 44, 66, Math.PI + 0.75, TAU - 0.75); arc(R, EY - 44, 66, Math.PI + 0.75, TAU - 0.75); g.beginPath(); g.moveTo(170, MY - 20); g.quadraticCurveTo(256, MY - 40, 342, MY - 20); g.quadraticCurveTo(330, MY + 120, 256, MY + 124); g.quadraticCurveTo(182, MY + 120, 170, MY - 20); g.fill(); g.save(); g.clip(); g.fillStyle = "#fff"; g.fillRect(160, MY - 40, 200, 30); g.fillStyle = "#ff6b7e"; g.beginPath(); g.ellipse(256, MY + 110, 54, 34, 0, 0, TAU); g.fill(); g.restore(); g.fillStyle = "#1b1410"; break;
      case "furious": eye(L, EY + 6, 38); eye(R, EY + 6, 38); g.lineWidth = 26; line(L - 54, EY - 74, L + 40, EY - 30); line(R + 54, EY - 74, R - 40, EY - 30); g.lineWidth = 20; g.beginPath(); g.moveTo(180, MY - 10); g.lineTo(332, MY - 10); g.lineTo(312, MY + 60); g.lineTo(200, MY + 60); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(192, MY - 4, 128, 20); g.fillRect(204, MY + 38, 104, 16); g.fillStyle = "#1b1410"; break;
      case "annoyed": line(L - 34, EY + 4, L + 34, EY + 4); g.beginPath(); g.ellipse(L, EY + 18, 16, 12, 0, 0, TAU); g.fill(); line(R - 34, EY + 4, R + 34, EY + 4); g.beginPath(); g.ellipse(R, EY + 18, 16, 12, 0, 0, TAU); g.fill(); arc(256, MY + 56, 52, Math.PI + 0.5, TAU - 0.5); break;
      case "determined": eye(L, EY + 6, 30); eye(R, EY + 6, 30); line(L - 40, EY - 56, L + 34, EY - 36); line(R + 40, EY - 56, R - 34, EY - 36); line(222, MY + 6, 292, MY); break;
      case "cheer": eye(L, EY, 36); eye(R, EY, 36); brows(-12, -12); mouthOpen(84, 70); blush(); break;
      case "sad": eye(L, EY + 8, 30); eye(R, EY + 8, 30); line(L - 36, EY - 44, L + 30, EY - 64); line(R + 36, EY - 44, R - 30, EY - 64); arc(256, MY + 50, 50, Math.PI + 0.5, TAU - 0.5); break;
      case "worried": eye(L, EY, 34); eye(R, EY, 34); line(L - 36, EY - 50, L + 30, EY - 70); line(R + 36, EY - 50, R - 30, EY - 70); g.beginPath(); g.moveTo(220, MY + 8); g.quadraticCurveTo(238, MY - 8, 256, MY + 8); g.quadraticCurveTo(274, MY + 24, 292, MY + 8); g.stroke(); break;
      case "sleep": arc(L, EY, 28, 0.3, Math.PI - 0.3); arc(R, EY, 28, 0.3, Math.PI - 0.3); line(232, MY + 8, 280, MY + 8); break;
      case "zombie": case "zgroan": case "zblink": {
        // dark eye sockets, mismatched glowing eyes, stitched / jagged mouth
        g.fillStyle = "rgba(40,60,30,0.35)"; g.beginPath(); g.ellipse(L, EY + 4, 58, 52, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(R, EY + 4, 50, 46, 0, 0, TAU); g.fill();
        if (kind === "zblink") { line(L - 40, EY + 6, L + 40, EY + 6); line(R - 36, EY + 6, R + 36, EY + 6); }
        else { g.fillStyle = "#f4f7d2"; g.beginPath(); g.ellipse(L, EY, 44, 48, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(R, EY + 8, 30, 32, 0, 0, TAU); g.fill();
          g.fillStyle = "#1b1410"; g.beginPath(); g.arc(L + 6, EY + 10, 10, 0, TAU); g.fill(); g.beginPath(); g.arc(R - 4, EY + 12, 8, 0, TAU); g.fill(); }
        g.fillStyle = "#1b1410"; line(L - 44, EY - 64, L + 30, EY - 54); line(R - 26, EY - 50, R + 40, EY - 66);
        if (kind === "zgroan") { g.beginPath(); g.ellipse(256, MY + 20, 70, 58, 0.08, 0, TAU); g.fill(); g.fillStyle = "#f4f7d2"; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(200 + k * 26, MY - 32); g.lineTo(213 + k * 26, MY - 4 - (k % 2) * 8); g.lineTo(226 + k * 26, MY - 32); g.fill(); } g.fillStyle = "#1b1410"; }
        else { g.beginPath(); g.moveTo(196, MY + 12); g.lineTo(236, MY + 2); g.lineTo(276, MY + 16); g.lineTo(318, MY + 4); g.stroke(); g.lineWidth = 8; for (let k = 0; k < 5; k++) line(206 + k * 24, MY - 8, 210 + k * 24, MY + 22); g.lineWidth = 18; }
        g.strokeStyle = "rgba(60,30,30,0.6)"; g.lineWidth = 7; line(380, 120, 430, 190); line(392, 140, 412, 128); line(404, 160, 424, 148); g.strokeStyle = "#1b1410"; g.lineWidth = 18;
        break; }
      case "evil": case "evillaugh": {
        eye(L, EY + 4, 36); eye(R, EY + 4, 36);
        g.lineWidth = 22; line(L - 50, EY - 70, L + 36, EY - 34); line(R + 50, EY - 70, R - 36, EY - 34); g.lineWidth = 18;
        if (kind === "evillaugh") { mouthOpen(100, 78); }
        else { g.beginPath(); g.moveTo(150, MY - 24); g.quadraticCurveTo(256, MY + 86, 362, MY - 24); g.quadraticCurveTo(256, MY + 30, 150, MY - 24); g.fill(); g.fillStyle = "#fff"; for (let k = 0; k < 7; k++) g.fillRect(178 + k * 23, MY - 4 + Math.abs(k - 3) * -5, 17, 22); g.fillStyle = "#1b1410"; }
        break; }
      case "fierce": eye(L, EY + 6, 32); eye(R, EY + 6, 32); g.lineWidth = 22; line(L - 46, EY - 62, L + 34, EY - 34); line(R + 46, EY - 62, R - 34, EY - 34); g.lineWidth = 18; g.beginPath(); g.moveTo(206, MY - 6); g.lineTo(306, MY - 6); g.lineTo(290, MY + 30); g.lineTo(222, MY + 30); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(214, MY - 2, 84, 14); g.fillStyle = "#1b1410"; break;
      case "mew": case "mog": case "mewsmile": {
        // looksmaxxing face: heavy half-lidded "hunter eyes", one brow cocked, lips pressed, jaw shading lines
        const lid = (x, y, r) => { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y, r * 0.95, r * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; g.beginPath(); g.ellipse(x + (kind === "mog" ? 14 : 4), y + 6, r * 0.42, r * 0.5, 0, 0, TAU); g.fill(); const bare = !skin || skin === "none"; if (bare) g.globalCompositeOperation = "destination-out"; g.fillStyle = bare ? "#000" : skin; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 0.95); g.globalCompositeOperation = "source-over"; g.fillStyle = "#1b1410"; g.lineWidth = 14; line(x - r, y - r * 0.26, x + r, y - r * 0.26); g.lineWidth = 18; };
        lid(L, EY + 10, 40); lid(R, EY + 10, 40);
        g.lineWidth = 20; line(L - 44, EY - 40, L + 34, EY - 34); line(R - 34, EY - 58, R + 44, EY - 82); g.lineWidth = 18;   // right brow raised
        if (kind === "mewsmile") { arc(256, MY - 50, 64, 0.35, Math.PI - 0.35); }
        else { g.lineWidth = 14; g.beginPath(); g.moveTo(222, MY + 4); g.quadraticCurveTo(256, MY - 4, 292, MY + 6); g.stroke(); g.lineWidth = 18; }
        g.strokeStyle = "rgba(60,30,20,0.28)"; g.lineWidth = 10; line(120, 300, 196, 452); line(392, 300, 316, 452); line(232, 300, 240, 312); g.strokeStyle = "#1b1410"; g.lineWidth = 18;
        break; }
      case "cry": eye(L, EY + 8, 30); eye(R, EY + 8, 30); line(L - 36, EY - 44, L + 30, EY - 64); line(R + 36, EY - 44, R - 30, EY - 64); arc(256, MY + 50, 50, Math.PI + 0.5, TAU - 0.5); g.fillStyle = "#6fc8ff"; g.beginPath(); g.ellipse(L - 4, EY + 70, 16, 28, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(L - 8, EY + 130, 12, 20, 0, 0, TAU); g.fill(); g.fillStyle = "#1b1410"; break;
    }
  });
}
export function faceTex(kind, skin) { const k = kind + skin; if (!FACES[k]) FACES[k] = drawFace(kind, skin); return FACES[k]; }

// ------------------------------------------------------------------ block characters
export const SKINS = ["#ffd9b8", "#f2c09a", "#d39b6e", "#a8714a", "#7a4f33"];
/**
 * Own block character: rounded-cube head with a drawn face, box torso, block arms/legs.
 * opts: skin, shirt, pants, shoes, hair ("spiky"|"bob"|"bun"|"bald"|"sides"|"short"|"long"), hairColor,
 *       hat ("none"|"cap"|"helmet"|"tophat"|"beanie"|"chef"), hatColor, emblem (text/emoji-free glyph like "★" or "G"),
 *       emblemColor, glasses, beard, beardColor, apron (colour), scale.
 * set(p): pos (V3), rotY, face (mood), lean, bob (0..1 breathing), head [yaw, pitch],
 *         l / r = arm [fwd, out] in radians (fwd>0 lifts the arm forward, out>0 sideways), ll / rl = leg fwd,
 *         show { name: bool } for held props, visible.
 */
export class BlockChar {
  constructor(scene, o = {}) {
    this.o = { skin: SKINS[0], shirt: "#3f7bff", pants: "#2b3550", shoes: "#ffffff", hair: "short", hairColor: "#6b3e1f", hat: "none", hatColor: "#ff4d4d", emblem: null, emblemColor: "#ffd84a", glasses: false, beard: false, scale: 1, ...o };
    const O = this.o, root = (this.root = new THREE.Group()); scene.add(root); root.scale.setScalar(O.scale);
    this.shadow = mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }), root, 0, 0.02, 0); this.shadow.rotation.x = -Math.PI / 2;
    const body = (this.body = new THREE.Group()); root.add(body); body.position.y = 0.9;
    // legs (pivot at hip)
    const AV = O.avatar;   // avatar look: chunky square limbs, crisp blocks (opt-in)
    this.legs = [-1, 1].map((sx) => { const g = new THREE.Group(); g.position.set(sx * (AV ? 0.165 : 0.17), 0, 0); body.add(g); mesh(AV ? roundedBox(0.33, 0.8, 0.38, 0.03) : roundedBox(0.3, 0.78, 0.32, 0.05), O.pants, g, 0, -0.42, 0); mesh(AV ? roundedBox(0.34, 0.12, 0.44, 0.03) : roundedBox(0.32, 0.14, 0.42, 0.05), O.shoes, g, 0, -0.85, 0.03); return g; });
    // torso
    mesh(AV ? roundedBox(0.66, 0.84, 0.38, 0.03) : roundedBox(0.72, 0.82, 0.4, 0.07), O.shirt, body, 0, 0.42, 0);
    if (O.emblem) { const e = mesh(new THREE.CircleGeometry(0.17, 24), "#ffffff", body, 0, 0.5, 0.205); const tex = canvasTex(128, 128, (g) => { g.fillStyle = O.shirt; g.fillRect(0, 0, 128, 128); g.fillStyle = O.emblemColor; g.font = "900 104px Inter, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(O.emblem, 64, 70); }); e.material = new THREE.MeshToonMaterial({ map: tex, gradientMap: ramp }); }
    // arms (pivot at shoulder)
    this.arms = [-1, 1].map((sx) => { const g = new THREE.Group(); g.position.set(sx * 0.5, 0.74, 0); body.add(g); mesh(AV ? roundedBox(0.34, 0.64, 0.37, 0.03) : roundedBox(0.26, 0.7, 0.3, 0.06), O.shirt, g, 0, AV ? -0.24 : -0.27, 0); this.skinMats = this.skinMats || []; this.skinMats.push(mesh(AV ? roundedBox(0.33, 0.2, 0.36, 0.03) : roundedBox(0.25, 0.22, 0.27, 0.07), toon(O.skin, {}), g, 0, -0.66, 0).material); const hand = new THREE.Group(); hand.position.set(0, -0.74, 0.02); g.add(hand); g.userData.hand = hand; return g; });
    // head
    const head = (this.head = new THREE.Group()); head.position.y = 0.88; body.add(head);
    this.skinMats = this.skinMats || [];
    this.headBox = mesh(roundedBox(0.66, 0.62, 0.6, 0.12, 5), toon(O.skin, {}), head, 0, 0.3, 0); this.skinMats.push(this.headBox.material);
    this.face = mesh(new THREE.PlaneGeometry(AV ? 0.56 : 0.5, AV ? 0.56 : 0.5), new THREE.MeshBasicMaterial({ map: faceTex("neutral", O.skin), toneMapped: false }), head, 0, 0.3, 0.301);
    this.faceKind = "neutral";
    const HC = O.hairColor;
    const hair = (w, h, d, x, y, z, rx = 0, rz = 0) => { const m = mesh(roundedBox(w, h, d, Math.min(w, h, d) * 0.3), HC, head, x, y, z); m.rotation.set(rx, 0, rz); return m; };
    if (O.hair === "short" || O.hair === "spiky") { hair(0.7, 0.16, 0.64, 0, 0.66, -0.01); hair(0.7, 0.34, 0.14, 0, 0.5, -0.27); }
    if (O.hair === "spiky") { for (let k = 0; k < 5; k++) { const s = mesh(new THREE.ConeGeometry(0.11, 0.3, 4), HC, head, -0.24 + k * 0.12, 0.8, -0.05 + (k % 2) * 0.08); s.rotation.set(-0.3 + (k % 2) * 0.3, 0, (k - 2) * 0.22); } }
    if (O.hair === "bob" || O.hair === "long") { hair(0.74, 0.18, 0.68, 0, 0.66, 0); hair(0.14, O.hair === "long" ? 0.8 : 0.5, 0.62, -0.36, O.hair === "long" ? 0.24 : 0.4, -0.02); hair(0.14, O.hair === "long" ? 0.8 : 0.5, 0.62, 0.36, O.hair === "long" ? 0.24 : 0.4, -0.02); hair(0.74, 0.5, 0.14, 0, 0.42, -0.3); hair(0.56, 0.1, 0.1, 0, 0.6, 0.3); }
    if (O.hair === "bun") { hair(0.72, 0.16, 0.66, 0, 0.66, 0); hair(0.72, 0.4, 0.14, 0, 0.46, -0.29); mesh(new THREE.SphereGeometry(0.17, 14, 10), HC, head, 0, 0.82, -0.18); }
    if (O.hair === "sides") { hair(0.12, 0.32, 0.52, -0.34, 0.42, -0.04); hair(0.12, 0.32, 0.52, 0.34, 0.42, -0.04); hair(0.68, 0.3, 0.12, 0, 0.4, -0.28); }
    if (O.glasses) { for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 20), INK, head, sx * 0.11, 0.36, 0.312); } box(head, 0.07, 0.02, 0.02, "#141414", 0, 0.37, 0.312); }
    if (O.beard) { const b = mesh(roundedBox(0.6, 0.28, 0.2, 0.08), O.beardColor || "#f2f2f2", head, 0, 0.06, 0.24); }
    if (O.apron) { mesh(roundedBox(0.6, 0.86, 0.05, 0.02), O.apron, body, 0, 0.3, 0.215); box(body, 0.26, 0.16, 0.02, O.apron, 0.12, 0.12, 0.245); box(body, 0.025, 0.2, 0.025, "#ffd84a", 0.18, 0.24, 0.25); }
    const hc = O.hatColor;
    if (O.hat === "cap") { mesh(roundedBox(0.72, 0.2, 0.66, 0.08), hc, head, 0, 0.7, 0); mesh(roundedBox(0.6, 0.05, 0.3, 0.02), hc, head, 0, 0.62, 0.42); }
    if (O.hat === "helmet") { const h = mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, TAU, 0, Math.PI / 2), hc, head, 0, 0.6, 0); h.scale.set(1, 0.8, 1); mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.04, 24), hc, head, 0, 0.6, 0.02); }
    if (O.hat === "tophat") { mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 20), hc, head, 0, 0.88, 0); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), hc, head, 0, 0.64, 0); mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.08, 20), O.hatBand || "#ffd84a", head, 0, 0.7, 0); }
    if (O.hat === "beanie") { const h = mesh(new THREE.SphereGeometry(0.39, 18, 10, 0, TAU, 0, Math.PI / 2), hc, head, 0, 0.62, 0); h.scale.set(1, 0.75, 1); mesh(new THREE.SphereGeometry(0.08, 10, 8), "#ffffff", head, 0, 0.92, 0); }
    if (O.hat === "chef") { mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.3, 18), "#ffffff", head, 0, 0.78, 0); mesh(new THREE.SphereGeometry(0.36, 16, 10), "#ffffff", head, 0, 0.98, 0); }
    // zombie dressing: torn patches, dirt, bandage (toggle with setZombie)
    this.zgroup = new THREE.Group(); body.add(this.zgroup); this.zgroup.visible = false;
    const zr = rng((O.seed ?? 1) * 17 + 3), dirt = toon("#4b3a2a"), rip = toon(O.skin, {}); this.skinMats.push(rip);
    for (let k = 0; k < 3; k++) { const pz = mesh(new THREE.PlaneGeometry(0.16 + zr() * 0.1, 0.12 + zr() * 0.1), k ? dirt : rip, this.zgroup, -0.25 + zr() * 0.5, 0.15 + zr() * 0.6, 0.205); pz.rotation.z = zr() * 1.5; }
    const band = mesh(roundedBox(0.28, 0.12, 0.32, 0.03), "#efe8d4", this.arms[zr() > 0.5 ? 1 : 0], 0, -0.4, 0); band.removeFromParent(); this.arms[zr() > 0.5 ? 1 : 0].add(band); this.zband = band; band.visible = false;
    if (O.zombie) this.setZombie(true, O.zskin);
    this.props = {};
  }
  /** Change skin colour (head, hands, rips) and redraw the face in that skin. */
  setSkin(c) { if (c === this.o.skin) return; this.o.skin = c; for (const m of this.skinMats) m.color.set(c); const k = this.faceKind; this.faceKind = null; this.face.material.map = faceTex(k, c); this.faceKind = k; }
  /** Zombie on/off: green skin + torn clothes, or back to the human skin. */
  setZombie(on, zskin = "#8fc26a") { if (this.human === undefined) this.human = this.o.skin; this.isZombie = on; this.setSkin(on ? (this.o.zskin || zskin) : this.human); this.zgroup.visible = on; this.zband.visible = on; }
  /** Attach a prop to a hand (side -1 = left/character's right on screen when facing camera, 1 = right). */
  hold(name, obj, side = 1) { this.arms[side > 0 ? 1 : 0].userData.hand.add(obj); this.props[name] = obj; obj.visible = false; return obj; }
  handWorld(side = 1, target = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.arms[side > 0 ? 1 : 0].userData.hand.getWorldPosition(target); }
  headWorld(target = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(target).add(V3(0, 0.3 * this.o.scale, 0)); }
  set(p = {}) {
    const r = this.root;
    if (p.visible !== undefined) r.visible = p.visible;
    if (p.pos) r.position.copy(p.pos);
    r.rotation.y = p.rotY ?? 0;
    this.body.position.y = 0.9 + (p.bob ?? 0) * 0.02 + (p.hop ?? 0);
    this.body.rotation.x = p.lean ?? 0;
    this.body.rotation.z = p.tilt ?? 0;
    const [hy, hp] = p.head || [0, 0]; this.head.rotation.set(hp, hy, p.headTilt ?? 0);
    const arm = (g, a, sx) => { const [fwd, out] = a || [0.05, 0.08]; g.rotation.set(-fwd, 0, sx * out); };
    arm(this.arms[0], p.l, -1); arm(this.arms[1], p.r, 1);
    this.legs[0].rotation.x = -(p.ll ?? 0); this.legs[1].rotation.x = -(p.rl ?? 0);
    const f = p.face || "neutral"; if (f !== this.faceKind) { this.face.material.map = faceTex(f, this.o.skin); this.faceKind = f; }
    for (const k in this.props) this.props[k].visible = !!(p.show && p.show[k]);
  }
}
/** Arm/leg swing for walking: returns {l, r, ll, rl, bob}. */
export function walkCycle(t, speed = 1, amp = 0.6) {
  const s = Math.sin(t * 7.5 * speed);
  return { l: [s * amp, 0.08], r: [-s * amp, 0.08], ll: -s * amp * 0.9, rl: s * amp * 0.9, bob: Math.abs(s), hop: Math.abs(s) * 0.04 };
}
export const ARMS = {
  down: [0.05, 0.08], up: [3.0, 0.25], cheer: [2.7, 0.55], point: [1.55, 0.05], hips: [-0.1, 0.55], hold: [1.0, 0.05],
  holdHigh: [1.9, 0.1], shrug: [0.4, 0.75], wave: [2.6, 0.9], clap: [1.25, -0.35], cross: [1.2, -0.75],
};
/** Laughing / clapping / cheering helpers: pose fragments for set(). */
export const laugh = (t, ph = 0) => ({ face: "laugh", lean: 0.06 + Math.sin(t * 9 + ph) * 0.06, l: [0.4 + Math.sin(t * 9 + ph) * 0.2, 0.45], r: [0.4 + Math.sin(t * 9 + ph) * 0.2, 0.45], bob: Math.abs(Math.sin(t * 9 + ph)), hop: Math.abs(Math.sin(t * 9 + ph)) * 0.03 });
export const clap = (t, ph = 0) => { const c = Math.sin(t * 16 + ph); return { face: "happy", l: [1.25, -0.2 + c * 0.22], r: [1.25, -0.2 + c * 0.22] }; };
export const cheer = (t, ph = 0) => ({ face: "cheer", l: [2.7 + Math.sin(t * 8 + ph) * 0.15, 0.55], r: [2.7 - Math.sin(t * 8 + ph) * 0.15, 0.55], hop: Math.abs(Math.sin(t * 8 + ph)) * 0.18 });

// ------------------------------------------------------------------ camera director
/**
 * shots: [t0, fov, from, to, lookFrom, lookTo] … sorted by t0. Positions may be V3 or functions (t) => V3,
 * `to`/`lookTo` may be null (= same as from). Between t0 and the next t0 the camera eases from → to.
 * Also: [t0, fov, from, to, lookFrom, lookTo, "scene-name"] to switch scenes (default "main").
 * Returns (t) => { scene: name, shot: index }.
 */
export function director(cam, shots, total = 30) {
  return (t) => {
    let i = 0; while (i + 1 < shots.length && shots[i + 1][0] <= t) i++;
    const s = shots[i], t1 = i + 1 < shots.length ? shots[i + 1][0] : total, u = eio((t - s[0]) / Math.max(0.01, t1 - s[0]));
    const val = (v, fb) => (typeof v === "function" ? v(t) : v || fb);
    const f0 = val(s[2]), f1 = val(s[3], f0), l0 = val(s[4]), l1 = val(s[5], l0);
    cam.fov = s[1]; cam.updateProjectionMatrix();
    cam.position.copy(f0).lerp(f1, u); cam.lookAt(l0.clone().lerp(l1, u));
    return { scene: s[6] || "main", shot: i };
  };
}

// ------------------------------------------------------------------ effects
/** Confetti burst; call fx(t) every frame. */
export function confetti(scene, { n = 140, seed = 3 } = {}) {
  const r = rng(seed), g = new THREE.PlaneGeometry(0.12, 0.2), mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false });
  const cols = ["#ff5f6d", "#ffd23f", "#3fa7ff", "#58d68d", "#b388ff", "#ff9f43"].map((c) => new THREE.Color(c));
  const inst = new THREE.InstancedMesh(g, mat, n); inst.count = 0; scene.add(inst);
  const D = []; for (let i = 0; i < n; i++) { D.push([r() * 2 - 1, r() * 2 - 1, r(), r(), r()]); inst.setColorAt(i, cols[i % cols.length]); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  return (t, t0, center, spread = 3) => {
    const u = t - t0; if (u < 0 || u > 3.2) { inst.count = 0; return; }
    for (let i = 0; i < n; i++) { const d = D[i]; p.set(center.x + d[0] * spread * (0.3 + u * 0.5), center.y + 2.5 + d[2] * 3 - 2.4 * u * u * 0.5 - u, center.z + d[1] * spread * (0.3 + u * 0.5)); e.set(u * (3 + d[3] * 6), u * 4 * d[4], i); q.setFromEuler(e); M.compose(p, q, s); inst.setMatrixAt(i, M); }
    inst.count = n; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  };
}
/** Dust puff ring at a point (ground hits, landings). */
export function puff(scene, { n = 10 } = {}) {
  const balls = []; for (let i = 0; i < n; i++) balls.push(mesh(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshToonMaterial({ color: "#f2ebe0", gradientMap: ramp, transparent: true }), scene));
  return (t, t0, at, size = 1) => {
    const u = (t - t0) / 0.7;
    balls.forEach((b, i) => { b.visible = u >= 0 && u < 1; if (!b.visible) return; const a = (i / n) * TAU; b.position.set(at.x + Math.cos(a) * size * (0.3 + u), at.y + 0.1 + u * 0.3 * size, at.z + Math.sin(a) * size * (0.3 + u)); b.scale.setScalar(size * (1 - u) * 1.2 + 0.05); b.material.opacity = 1 - u; });
  };
}
/** Floating "!" / "?" / "♥" style marker above something (canvas sprite). */
export function marker(scene, glyph = "!", { color = "#ffd84a", size = 0.7 } = {}) {
  const tex = canvasTex(128, 128, (g) => { g.font = "900 110px Inter, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#151515"; g.strokeText(glyph, 64, 70); g.fillStyle = color; g.fillText(glyph, 64, 70); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); s.scale.setScalar(size); s.renderOrder = 10; scene.add(s); s.visible = false;
  return s;
}
