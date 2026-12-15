// 3D world for "Warum Golfbälle Dellen haben": stick figures, a colourful golf course and a wind tunnel.
// Everything is a pure function of time t (seconds): render(t) is called from HyperFrames' hf-seek.
import * as THREE from "./lib/three.module.js";

const W = 1080, H = 1920;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const eio = (u) => { u = clamp(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };
const eout = (u) => 1 - Math.pow(1 - clamp(u), 3);
const ein = (u) => Math.pow(clamp(u), 2.2);
const seg = (t, a, b) => clamp((t - a) / (b - a));
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ renderer, scenes
const canvas = document.getElementById("world-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const world = new THREE.Scene();
const tunnel = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);

// toon shading ramp
const ramp = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
const INK = new THREE.MeshBasicMaterial({ color: 0x141414 });

// ------------------------------------------------------------------ sky + light
{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color("#2f8cf0") }, mid: { value: new THREE.Color("#7cc6ff") }, bot: { value: new THREE.Color("#d9f2ff") } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 p; void main(){ float h=p.y; vec3 c = h>0.25 ? mix(mid, top, smoothstep(0.25,0.8,h)) : mix(bot, mid, smoothstep(-0.02,0.25,h)); gl_FragColor=vec4(c,1.0); }",
  }));
  world.add(sky);
  world.fog = new THREE.Fog("#cdeeff", 120, 520);
  world.add(new THREE.HemisphereLight("#e8f6ff", "#5b9e3c", 1.5));
  const sun = new THREE.DirectionalLight("#fff1d6", 2.4); sun.position.set(40, 80, 50); world.add(sun);
  const rim = new THREE.DirectionalLight("#a9d4ff", 0.8); rim.position.set(-60, 30, -80); world.add(rim);
}

// environment map for the glossy ball (a small colourful room)
const envScene = new THREE.Scene();
{
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 8), new THREE.MeshBasicMaterial({ color: "#8fd0ff", side: THREE.BackSide })));
  const g = new THREE.Mesh(new THREE.CircleGeometry(19, 24), new THREE.MeshBasicMaterial({ color: "#5fbf43" })); g.rotation.x = -Math.PI / 2; g.position.y = -3; envScene.add(g);
  const strip = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); };
  strip(0, 14, 0, 14, 3, "#ffffff"); strip(12, 6, 6, 3, 10, "#ffffff"); strip(-12, 5, -6, 6, 6, "#ffd23f");
}
const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(envScene, 0.02).texture;

// ------------------------------------------------------------------ ground, course
const add = (o, parent = world) => (parent.add(o), o);
function flat(geo, color, y = 0.02, x = 0, z = 0, mat) {
  const m = new THREE.Mesh(geo, mat || toon(color)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return add(m);
}
{
  // rolling ground, flat in the playing area
  const g = new THREE.PlaneGeometry(1400, 1400, 160, 160); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [];
  const c1 = new THREE.Color("#63c449"), c2 = new THREE.Color("#4fae3c"), c3 = new THREE.Color("#7fd65a");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x - 15, (z + 40) * 0.8);
    const hill = clamp((d - 95) / 80) * (9 * Math.sin(x * 0.021) * Math.cos(z * 0.017) + 10 + 6 * Math.sin(z * 0.03 + 1));
    pos.setY(i, hill);
    const n = 0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.09);
    const c = c1.clone().lerp(n > 0.5 ? c3 : c2, Math.abs(n - 0.5));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  add(new THREE.Mesh(g, toon("#ffffff", { vertexColors: true })));
  // fairway with mowing stripes from the tee (40,0,0) to green 2 (40,0,-96)
  for (let k = 0; k < 16; k++) {
    const z0 = 6 - k * 7;
    flat(new THREE.PlaneGeometry(18, 7), k % 2 ? "#8fe064" : "#7fd457", 0.012, 40, z0 - 3.5);
  }
  flat(new THREE.CircleGeometry(4, 40), "#9be86d", 0.02, 40, 0.5);              // tee box
  flat(new THREE.CircleGeometry(9, 48), "#a8f07a", 0.025, 40, -96);              // green 2
  flat(new THREE.CircleGeometry(6.5, 48), "#a8f07a", 0.025, 10, 1.5);            // green 1
  flat(new THREE.CircleGeometry(30, 48), "#86d861", 0.008, -8, 8);               // lawn at the workshop
  // bunkers
  const bunker = (x, z, sx, sz) => { const m = flat(new THREE.CircleGeometry(1, 32), "#f6d77d", 0.03, x, z); m.scale.set(sx, sz, 1); };
  bunker(30, -62, 4, 2.4); bunker(51, -86, 3.4, 2); bunker(16, 7, 2.2, 1.4); bunker(33, -104, 3, 1.8);
  // pond
  const pond = flat(new THREE.CircleGeometry(1, 48), "#2fa9f2", 0.04, 40, -44, new THREE.MeshStandardMaterial({ color: "#2fa9f2", roughness: 0.15, metalness: 0.05, envMap }));
  pond.scale.set(12, 8, 1);
  const rimM = flat(new THREE.RingGeometry(1, 1.08, 48), "#e9fbff", 0.045, 40, -44); rimM.scale.set(12, 8, 1);
}
// holes and flags
function holeAndFlag(x, z, color) {
  flat(new THREE.CircleGeometry(0.2, 24), "#111", 0.03, x, z, new THREE.MeshBasicMaterial({ color: "#0b0b0b" }));
  const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), toon("#ffffff"))); pole.position.set(x, 1.6, z);
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(1.2, -0.35); shape.lineTo(0, -0.7);
  const flag = add(new THREE.Mesh(new THREE.ShapeGeometry(shape), toon(color, { side: THREE.DoubleSide })));
  flag.position.set(x, 3.15, z);
  return flag;
}
const FLAG1 = holeAndFlag(10, 0, "#ff3b5c");
const FLAG2 = holeAndFlag(40, -96, "#ffcc1f");
// trees: colourful lollipops
const TREE_COLS = ["#ff7eb6", "#ffa63d", "#a77dff", "#3fd6c1", "#ffd93d", "#ff5f5f", "#5fb8ff"];
{
  const rnd = mulberry32(11);
  const trunkG = new THREE.CylinderGeometry(0.22, 0.3, 3, 8), crownG = new THREE.IcosahedronGeometry(1.8, 2);
  let n = 0;
  for (let i = 0; i < 400 && n < 95; i++) {
    const x = -70 + rnd() * 170, z = -150 + rnd() * 190;
    const inFair = x > 27 && x < 53 && z > -112 && z < 12;
    const nearWork = Math.hypot(x + 8, z - 10) < 9 || Math.hypot(x - 10, z - 1) < 9 || Math.hypot(x + 20, z + 6) < 6;
    if (inFair || nearWork) continue;
    const s = 0.7 + rnd() * 0.9;
    const tr = add(new THREE.Mesh(trunkG, toon("#8a5a34"))); tr.position.set(x, 1.5 * s, z); tr.scale.setScalar(s);
    const cr = add(new THREE.Mesh(crownG, toon(TREE_COLS[n % TREE_COLS.length]))); cr.position.set(x, 3.6 * s + 0.6, z); cr.scale.setScalar(s * (0.9 + rnd() * 0.4));
    n++;
  }
  // far mountains
  const mcol = ["#9fb7ff", "#c9a7ff", "#8fd8e8", "#b4c3ff"];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + 0.2, r = 260 + (i % 3) * 40;
    const h = 60 + ((i * 37) % 50);
    const m = add(new THREE.Mesh(new THREE.ConeGeometry(55 + (i % 4) * 12, h, 7), toon(mcol[i % 4])));
    m.position.set(15 + Math.cos(a) * r, h / 2 - 4, -40 + Math.sin(a) * r);
    const cap = add(new THREE.Mesh(new THREE.ConeGeometry((55 + (i % 4) * 12) * 0.3, h * 0.3, 7), toon("#ffffff")));
    cap.position.set(m.position.x, h - 4 - h * 0.15, m.position.z);
  }
}
// clouds
const CLOUDS = [];
{
  const rnd = mulberry32(5), g = new THREE.IcosahedronGeometry(1, 2), m = toon("#ffffff");
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(g, m); b.position.set((k - 2) * 2.6, (k % 2) * 1.2, (rnd() - 0.5) * 2); b.scale.setScalar(2.2 + rnd() * 1.6); c.add(b); }
    c.position.set(-120 + rnd() * 300, 38 + rnd() * 40, -220 + rnd() * 260); c.scale.setScalar(1 + rnd());
    CLOUDS.push([c, c.position.x]); add(c);
  }
}
// workshop: tree stump with a bench
const STUMP = V3(-8, 0, 10);
{
  const s = add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.5, 18), toon("#9a6236"))); s.position.set(STUMP.x, 0.25, STUMP.z);
  const top = add(new THREE.Mesh(new THREE.CircleGeometry(0.53, 24), toon("#e8c48c"))); top.rotation.x = -Math.PI / 2; top.position.set(STUMP.x, 0.505, STUMP.z);
  const ring = add(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 24), toon("#c79a62"))); ring.rotation.x = -Math.PI / 2; ring.position.set(STUMP.x, 0.51, STUMP.z);
  // a little sign-less shed and a bench for colour
  const shed = add(new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3), toon("#ff9f43"))); shed.position.set(-13.5, 1.5, 6);
  const roof = add(new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), toon("#e8505b"))); roof.position.set(-13.5, 3.8, 6); roof.rotation.y = Math.PI / 4;
  const door = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1.8), toon("#7a4a2a"))); door.position.set(-11.49, 0.9, 6); door.rotation.y = Math.PI / 2;
}
// tee markers
for (const dx of [-2.2, 2.2]) { const m = add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), toon("#ff3b5c"))); m.position.set(40 + dx, 0.15, 1.5); }

// ------------------------------------------------------------------ golf balls
function dimpledGeometry({ detail = 28, centers, radius = 1, depth = 0.035, size = 0.075, sizeJitter = 0, seed = 1 }) {
  // indexed icosphere, then spherical-cap dimples around the given unit centres
  const ico = new THREE.IcosahedronGeometry(1, detail);
  const p = ico.attributes.position, map = new Map(), verts = [], index = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    let id = map.get(key);
    if (id === undefined) { id = verts.length / 3; map.set(key, id); verts.push(p.getX(i), p.getY(i), p.getZ(i)); }
    index.push(id);
  }
  const rnd = mulberry32(seed);
  const sizes = centers.map(() => size * (1 + (rnd() - 0.5) * 2 * sizeJitter));
  const base = Float32Array.from(verts), owner = new Int32Array(base.length / 3).fill(-1), prof = new Float32Array(base.length / 3);
  for (let v = 0; v < base.length / 3; v++) {
    const x = base[v * 3], y = base[v * 3 + 1], z = base[v * 3 + 2];
    let best = -1, bd = 1e9;
    for (let c = 0; c < centers.length; c++) {
      const C = centers[c]; const d = Math.acos(clamp(x * C.x + y * C.y + z * C.z, -1, 1)) / sizes[c];
      if (d < bd) { bd = d; best = c; }
    }
    if (bd < 1) { owner[v] = best; prof[v] = 1 - bd * bd; }
  }
  const make = (visible) => {
    const out = new Float32Array(base.length);
    for (let v = 0; v < base.length / 3; v++) {
      const r = radius * (1 - (owner[v] >= 0 && visible(owner[v]) ? depth * prof[v] : 0));
      out[v * 3] = base[v * 3] * r; out[v * 3 + 1] = base[v * 3 + 1] * r; out[v * 3 + 2] = base[v * 3 + 2] * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(out, 3)); g.setIndex(index); g.computeVertexNormals();
    return g;
  };
  return make;
}
function sphereCenters(detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(), out = [];
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; if (!seen.has(k)) { seen.set(k, 1); out.push(V3(p.getX(i), p.getY(i), p.getZ(i)).normalize()); } }
  return out;
}
// modern ball: 362 even dimples; hand-hammered ball: irregular dents revealed hit by hit
const modernMake = dimpledGeometry({ detail: 34, centers: sphereCenters(3).filter((_, i) => i % 7 !== 3), depth: 0.035, size: 0.085 });
const MODERN_GEO = modernMake(() => true);
const handCenters = (() => { const r = mulberry32(21), out = []; for (let i = 0; i < 70; i++) { const z = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - z * z); out.push(V3(s * Math.cos(a), z, s * Math.sin(a))); } return out; })();
const handMake = dimpledGeometry({ detail: 30, centers: handCenters, depth: 0.06, size: 0.16, sizeJitter: 0.35, seed: 4 });
const HAND_GEO = [0, 1, 2, 3, 4].map((k) => handMake((c) => c < (handCenters.length * k) / 4));
const SMOOTH_GEO = new THREE.SphereGeometry(1, 64, 32);
const BALL_WHITE = new THREE.MeshStandardMaterial({ color: "#f7f7f2", roughness: 0.42, metalness: 0, envMap, envMapIntensity: 0.6 });
const BALL_SHINY = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.04, metalness: 0.15, envMap, envMapIntensity: 1.4 });
const BALL_R = 0.12;
function ballMesh(geo, mat, r = BALL_R, parent = world) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(r); parent.add(m); return m; }

// ------------------------------------------------------------------ faces
const FACE = {};
function drawFace(kind) {
  const c = document.createElement("canvas"); c.width = c.height = 512;
  const g = c.getContext("2d"); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = "#151515"; g.lineWidth = 16;
  const L = 186, R = 326, EY = 228, MY = 330;
  const dot = (x, y, r = 22) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const arc = (x, y, r, a0, a1) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); };
  const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const openMouth = (w, h, tongue = true) => {
    g.beginPath(); g.moveTo(256 - w, MY - 10); g.quadraticCurveTo(256, MY - 10 + h * 0.2, 256 + w, MY - 10); g.quadraticCurveTo(256, MY + h * 1.6, 256 - w, MY - 10); g.fill();
    if (tongue) { g.save(); g.clip(); g.fillStyle = "#ff5a6e"; g.beginPath(); g.ellipse(256, MY + h * 0.95, w * 0.55, h * 0.45, 0, 0, TAU); g.fill(); g.restore(); }
  };
  switch (kind) {
    case "neutral": dot(L, EY); dot(R, EY); line(222, MY + 6, 290, MY + 6); break;
    case "happy": dot(L, EY); dot(R, EY); arc(256, MY - 40, 62, 0.35, Math.PI - 0.35); break;
    case "laugh": arc(L, EY + 14, 26, Math.PI + 0.3, TAU - 0.3); arc(R, EY + 14, 26, Math.PI + 0.3, TAU - 0.3); openMouth(78, 70); line(L - 50, EY + 52, L - 30, EY + 40); line(R + 50, EY + 52, R + 30, EY + 40); break;
    case "proud": arc(L, EY + 12, 24, Math.PI + 0.3, TAU - 0.3); arc(R, EY + 12, 24, Math.PI + 0.3, TAU - 0.3); arc(256, MY - 50, 74, 0.3, Math.PI - 0.3); line(L - 28, EY - 52, L + 26, EY - 62); line(R - 26, EY - 62, R + 28, EY - 52); break;
    case "determined": dot(L, EY + 6); dot(R, EY + 6); line(L - 34, EY - 46, L + 30, EY - 28); line(R + 34, EY - 46, R - 30, EY - 28); line(224, MY + 10, 288, MY + 4); break;
    case "smug": line(L - 26, EY, L + 26, EY); dot(L, EY + 12, 15); line(R - 26, EY, R + 26, EY); dot(R, EY + 12, 15); line(R - 30, EY - 54, R + 30, EY - 64); g.beginPath(); g.moveTo(214, MY + 8); g.quadraticCurveTo(262, MY + 22, 300, MY - 14); g.stroke(); break;
    case "shock": g.lineWidth = 12; for (const x of [L, R]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, EY, 40, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#151515"; dot(x, EY + 4, 12); } line(L - 30, EY - 70, L + 26, EY - 80); line(R - 26, EY - 80, R + 30, EY - 70); g.beginPath(); g.ellipse(256, MY + 30, 30, 42, 0, 0, TAU); g.fill(); break;
    case "ooh": dot(L, EY, 24); dot(R, EY, 24); line(L - 28, EY - 54, L + 24, EY - 62); line(R - 24, EY - 62, R + 28, EY - 54); g.beginPath(); g.ellipse(256, MY + 14, 20, 26, 0, 0, TAU); g.fill(); break;
    case "annoyed": line(L - 26, EY + 2, L + 26, EY + 2); dot(L, EY + 14, 14); line(R - 26, EY + 2, R + 26, EY + 2); dot(R, EY + 14, 14); arc(256, MY + 52, 50, Math.PI + 0.5, TAU - 0.5); break;
    case "cheer": dot(L, EY, 24); dot(R, EY, 24); openMouth(82, 74); break;
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
for (const k of ["neutral", "happy", "laugh", "proud", "determined", "smug", "shock", "ooh", "annoyed", "cheer"]) FACE[k] = drawFace(k);
const FACE_GEO = new THREE.SphereGeometry(0.287, 24, 24, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.95, 1.9);

// ------------------------------------------------------------------ props
function makeHammer() {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.46, 8), toon("#b5773e")); h.position.y = -0.2; g.add(h);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.3), toon("#8d97a6")); head.position.set(0, -0.44, 0.02); g.add(head);
  return g;
}
function makeClub(color = "#c9d2dc") {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 6), toon(color)); s.position.y = -0.46; g.add(s);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), INK); grip.position.y = -0.02; g.add(grip);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.22), toon("#5a6470")); head.position.set(0, -0.97, 0.06); g.add(head);
  return g;
}
function makeCloth() { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.16), toon("#ff6fb1")); m.position.y = -0.04; return m; }

// ------------------------------------------------------------------ stick figures
const LIMB_G = {}, JOINT_G = new THREE.SphereGeometry(0.036, 10, 8), HAND_G = new THREE.SphereGeometry(0.055, 12, 10);
function limb(len, r = 0.03) {
  const key = `${len}_${r}`; LIMB_G[key] = LIMB_G[key] || new THREE.CylinderGeometry(r, r, len, 8);
  const j = new THREE.Object3D(), m = new THREE.Mesh(LIMB_G[key], INK); m.position.y = -len / 2; j.add(m);
  const end = new THREE.Object3D(); end.position.y = -len; j.add(end); end.add(new THREE.Mesh(JOINT_G, INK));
  return { j, end };
}
class Stick {
  constructor({ hat = null, hatColor = "#ff4757", tie = null, seed = 1 } = {}) {
    this.seed = seed;
    this.root = new THREE.Group(); world.add(this.root);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ color: 0x1d3b12, transparent: true, opacity: 0.28, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; this.root.add(shadow); this.shadow = shadow;
    this.body = new THREE.Group(); this.root.add(this.body);
    this.hip = new THREE.Object3D(); this.hip.position.y = 0.92; this.body.add(this.hip);
    this.torso = new THREE.Object3D(); this.hip.add(this.torso);
    const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8), INK); tm.position.y = 0.28; this.torso.add(tm);
    this.neck = new THREE.Object3D(); this.neck.position.y = 0.55; this.torso.add(this.neck);
    this.head = new THREE.Group(); this.head.position.y = 0.31; this.neck.add(this.head);
    this.head.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 20), toon("#ffffff")));
    const out = new THREE.Mesh(new THREE.SphereGeometry(0.30, 28, 20), new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.BackSide })); this.head.add(out);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), INK); nk.position.y = 0.0; this.neck.add(nk);
    this.faceMat = new THREE.MeshBasicMaterial({ map: FACE.neutral, transparent: true, alphaTest: 0.3, depthWrite: false });
    const face = new THREE.Mesh(FACE_GEO, this.faceMat); this.head.add(face);
    this.arms = {}; this.legs = {};
    for (const [side, sx] of [["l", 1], ["r", -1]]) {
      const up = limb(0.34), lo = limb(0.33);
      up.j.position.set(sx * 0.02, -0.04, 0); this.neck.add(up.j); up.end.add(lo.j);
      lo.end.add(new THREE.Mesh(HAND_G, INK));
      this.arms[side] = { up, lo, sx, hand: lo.end };
      const ul = limb(0.47, 0.032), ll = limb(0.45, 0.032);
      ul.j.position.set(sx * 0.07, 0, 0); this.hip.add(ul.j); ul.end.add(ll.j);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), INK); foot.scale.set(0.8, 0.55, 1.6); foot.position.set(0, 0, 0.06); ll.end.add(foot);
      this.legs[side] = { ul, ll, sx };
    }
    this.hat = new THREE.Group(); this.head.add(this.hat); this.hatBase = 0;
    if (hat === "cap") {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.295, 24, 12, 0, TAU, 0, Math.PI / 2), toon(hatColor)); dome.position.y = 0.11; this.hat.add(dome);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20, 1, false, 0, Math.PI), toon(hatColor)); brim.position.set(0, 0.13, 0.2); brim.rotation.y = -Math.PI / 2; brim.scale.set(1, 1, 1.3); this.hat.add(brim);
    } else if (hat === "top") {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.46, 24), toon(hatColor)); c.position.y = 0.42; this.hat.add(c);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.07, 24), toon("#ffd23f")); band.position.y = 0.24; this.hat.add(band);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 28), toon(hatColor)); b.position.y = 0.2; this.hat.add(b);
      this.hatBase = 0;
    } else if (hat === "beanie") {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, TAU, 0, Math.PI / 2.1), toon(hatColor)); d.position.y = 0.05; this.hat.add(d);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), toon("#ffffff")); p.position.y = 0.36; this.hat.add(p);
    } else if (hat === "straw") {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.24, 20), toon(hatColor)); c.position.y = 0.33; this.hat.add(c);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.025, 28), toon(hatColor)); b.position.y = 0.22; this.hat.add(b);
    } else if (hat === "bow") {
      for (const s of [1, -1]) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 12), toon(hatColor)); k.rotation.z = s * Math.PI / 2; k.position.set(s * 0.09, 0.27, 0.05); k.rotation.y = 0.3; this.hat.add(k); }
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), toon(hatColor)); m.position.set(0, 0.27, 0.05); this.hat.add(m);
    }
    if (tie) {
      for (const s of [1, -1]) { const k = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 10), toon(tie)); k.rotation.z = s * Math.PI / 2; k.position.set(s * 0.06, -0.06, 0.05); this.neck.add(k); }
    }
    // props in the right hand (index 0) and left hand
    this.props = {};
  }
  hold(name, obj, side = "r") { this.arms[side].hand.add(obj); this.props[name] = obj; obj.visible = false; return obj; }
  // p: {pos, rotY, lean:[x,z], twist, head:[x,y,z], bob, face, l:[fwd,out,elbow], r:[...], ll:[fwd,out,knee], rl:[...], show:{...}}
  set(p) {
    this.root.visible = p.visible !== false;
    if (!this.root.visible) return;
    this.root.position.copy(p.pos); this.root.rotation.y = p.rotY || 0;
    this.body.position.y = p.bob || 0;
    this.shadow.scale.setScalar(1 - clamp((p.bob || 0) * 0.8, 0, 0.5));
    const ln = p.lean || [0, 0]; this.torso.rotation.set(ln[0], p.twist || 0, ln[1]);
    const hd = p.head || [0, 0, 0]; this.head.rotation.set(hd[0], hd[1], hd[2]);
    for (const s of ["l", "r"]) {
      const a = this.arms[s], v = p[s] || [0.05, 0.12, 0.15];
      a.up.j.rotation.set(-v[0], 0, a.sx * v[1]); a.lo.j.rotation.set(-v[2], 0, 0);
      const lg = this.legs[s], w = p[s + "l"] || [0, 0.05, 0];
      lg.ul.j.rotation.set(-w[0], 0, lg.sx * w[1]); lg.ll.j.rotation.set(w[2], 0, 0);
    }
    this.faceMat.map = FACE[p.face || "neutral"];
    for (const k in this.props) this.props[k].visible = !!(p.show && p.show[k]);
    if (p.hat) { this.hat.position.set(p.hat[0], p.hat[1], p.hat[2]); this.hat.rotation.set(p.hat[3] || 0, 0, p.hat[4] || 0); }
    else { this.hat.position.set(0, 0, 0); this.hat.rotation.set(0, 0, 0); }
  }
}

const HERO = new Stick({ hat: "cap", hatColor: "#ff3b3b", seed: 1 });
const RIVAL = new Stick({ hat: "top", hatColor: "#2b4fd8", tie: "#ffd23f", seed: 2 });
const CROWD = [
  new Stick({ hat: "beanie", hatColor: "#2ecc71", seed: 3 }),
  new Stick({ hat: "bow", hatColor: "#ff5fa2", seed: 4 }),
  new Stick({ hat: "straw", hatColor: "#ffcf3f", seed: 5 }),
  new Stick({ hat: "cap", hatColor: "#18c4c4", seed: 6 }),
];
HERO.hold("hammer", makeHammer());
HERO.hold("club", makeClub("#ff8a3d"));
const HERO_BALL_HAND = ballMesh(HAND_GEO[4], BALL_WHITE, BALL_R, HERO.arms.l.hand); HERO.props.ball = HERO_BALL_HAND; HERO_BALL_HAND.position.y = -0.11;
RIVAL.hold("club", makeClub("#e7c64a"));
RIVAL.hold("cloth", makeCloth());
const RIVAL_BALL_HAND = ballMesh(SMOOTH_GEO, BALL_SHINY, BALL_R, RIVAL.arms.l.hand); RIVAL.props.ball = RIVAL_BALL_HAND; RIVAL_BALL_HAND.position.y = -0.11;
// putter for green 1 (reuse a club)
RIVAL.hold("putter", makeClub("#c0c8d0"));

// world balls
const BALL_STUMP = ballMesh(HAND_GEO[0], BALL_WHITE, 0.17);
const BALL_PUTT = ballMesh(SMOOTH_GEO, BALL_SHINY);
const BALL_SMOOTH_FLY = ballMesh(SMOOTH_GEO, BALL_SHINY, 0.3);
const BALL_DENT_FLY = ballMesh(HAND_GEO[4], BALL_WHITE, 0.3);
const BALL_DENT_TEE = ballMesh(HAND_GEO[4], BALL_WHITE);
const TEE_PEG = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.012, 0.12, 8), toon("#ffd23f"))); TEE_PEG.position.set(40, 0.06, 0);

// trails (dotted) behind flying balls
function makeTrail(n, color) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color }), n);
  m.frustumCulled = false; world.add(m); return m;
}
const TRAIL_S = makeTrail(60, "#ffffff"), TRAIL_D = makeTrail(120, "#fff27a");
const M4 = new THREE.Matrix4();
function setTrail(mesh, n, fn, u1) {
  let k = 0;
  for (let i = 0; i < n; i++) {
    const u = (i / n) * u1; if (u < 0.05) continue;
    const p = fn(u); M4.makeTranslation(p.x, p.y, p.z); mesh.setMatrixAt(k++, M4);
  }
  mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
}

// splash
const SPLASH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), toon("#d8f6ff"), 40); SPLASH.frustumCulled = false; world.add(SPLASH);
const SPLASH_DIR = (() => { const r = mulberry32(9), o = []; for (let i = 0; i < 40; i++) { const a = r() * TAU, s = 1 + r() * 3; o.push([Math.cos(a) * s, 5 + r() * 6, Math.sin(a) * s]); } return o; })();
const RIPPLE = add(new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, side: THREE.DoubleSide })));
RIPPLE.rotation.x = -Math.PI / 2;

// confetti
const CONF_N = 160;
const CONF = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF_N); CONF.frustumCulled = false; world.add(CONF);
const CONF_D = (() => { const r = mulberry32(31), o = [], cols = ["#ff3b5c", "#ffd23f", "#3fd6c1", "#a77dff", "#ff8a3d", "#5fb8ff"], c = new THREE.Color(); for (let i = 0; i < CONF_N; i++) { o.push([r() * 2 - 1, r() * 2 - 1, r(), r(), r()]); CONF.setColorAt(i, c.set(cols[i % cols.length])); } return o; })();
function setConfetti(t, t0, center, spread = 4) {
  const u = t - t0;
  if (u < 0 || u > 3.5) { CONF.count = 0; return; }
  const q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (let i = 0; i < CONF_N; i++) {
    const d = CONF_D[i];
    p.set(center.x + d[0] * spread * (0.4 + u * 0.4), center.y + 4.5 * d[2] + 3 - 2.2 * u + Math.sin(u * 3 + i) * 0.2, center.z + d[1] * spread * (0.4 + u * 0.4));
    e.set(u * (3 + d[3] * 6), u * 4 * d[4], i); q.setFromEuler(e); M4.compose(p, q, s); CONF.setMatrixAt(i, M4);
  }
  CONF.count = CONF_N; CONF.instanceMatrix.needsUpdate = true; if (CONF.instanceColor) CONF.instanceColor.needsUpdate = true;
}

// pile of modern balls in a crate ("every ball today")
const SHOP = V3(-20, 0, -6);
{
  const crate = add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 2.2), toon("#c98a4b"))); crate.position.set(SHOP.x, 0.45, SHOP.z);
  for (const dz of [-1.12, 1.12]) { const p = add(new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.18, 0.08), toon("#a86d36"))); p.position.set(SHOP.x, 0.6, SHOP.z + dz); }
  const r = mulberry32(17), n = 70, pile = new THREE.InstancedMesh(MODERN_GEO, BALL_WHITE, n);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(0.16, 0.16, 0.16), p = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const gx = i % 10, gz = Math.floor(i / 10) % 7;
    const layer = i >= 0 ? 0 : 0;
    p.set(SHOP.x - 1.4 + gx * 0.31 + (r() - 0.5) * 0.05, 0.98 + layer + 0.08 * Math.sin(gx * 1.7 + gz), SHOP.z - 0.95 + gz * 0.31 + (r() - 0.5) * 0.05);
    e.set(r() * TAU, r() * TAU, 0); q.setFromEuler(e); M4.compose(p, q, s); pile.setMatrixAt(i, M4);
  }
  world.add(pile);
}
const HERO_MODERN = ballMesh(MODERN_GEO, BALL_WHITE, 0.24); HERO_MODERN.position.set(SHOP.x + 0.6, 1.42, SHOP.z + 0.6);
const PEDESTAL = add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.3, 12), toon("#ffd23f"))); PEDESTAL.position.set(SHOP.x + 0.6, 1.08, SHOP.z + 0.6);

// ------------------------------------------------------------------ wind tunnel (separate scene)
const R = 0.6;
{
  const bg = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { a: { value: new THREE.Color("#0b1433") }, b: { value: new THREE.Color("#1f4c8f") } },
    vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader: "uniform vec3 a; uniform vec3 b; varying vec3 p; void main(){ gl_FragColor=vec4(mix(a,b,smoothstep(-0.6,0.7,p.y)),1.0);}",
  }));
  tunnel.add(bg);
  const grid = new THREE.GridHelper(40, 40, "#3c6fb8", "#22457e"); grid.position.y = -3.2; tunnel.add(grid);
  tunnel.add(new THREE.HemisphereLight("#d6ecff", "#1b2a55", 1.3));
  const key = new THREE.DirectionalLight("#fff3dc", 2.6); key.position.set(-3, 5, 6); tunnel.add(key);
  const rim2 = new THREE.DirectionalLight("#7fc4ff", 1.4); rim2.position.set(4, -2, -5); tunnel.add(rim2);
}
// potential flow around a sphere's section (a cylinder), with the separated wake bolted on (simplified, labelled VEREINFACHT)
function yPot(x, y0) {
  // solve y*(1 - R^2/(x^2+y^2)) = y0 for y > 0 by bisection
  let lo = Math.max(y0, 1e-4), hi = y0 + 3 * R;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; const f = m * (1 - (R * R) / (x * x + m * m)) - y0; if (f > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function makeFlow({ sepDeg, wake, cy = 0, scale = 1, color = "#5fe3ff" }) {
  const g = new THREE.Group(); g.position.y = cy; g.scale.setScalar(scale); tunnel.add(g);
  const sep = (sepDeg * Math.PI) / 180, xs = -R * Math.cos(sep), ys = R * Math.sin(sep);
  const lineMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false });
  const lines = [], curves = [];
  const Y0 = [0.06, 0.16, 0.3, 0.46, 0.66, 0.9, 1.2];
  for (const sgn of [1, -1]) for (const y0 of Y0) {
    const pts = [];
    for (let x = -4.2; x <= 4.6; x += 0.05) {
      let y = yPot(x, y0);
      if (x > xs) {
        const wb = ys + (wake - ys) * (1 - Math.exp(-(x - xs) / 0.5));
        const mix = clamp((x - xs) / 0.25);
        y = Math.max(y, lerp(y, wb, mix) + (y0 - 0.06) * 0.6 * mix);
      }
      // near the surface before separation, hug it
      if (x <= xs && Math.hypot(x, y) < R + 0.05) { const a = Math.atan2(y, x); y = (R + 0.05) * Math.sin(a); }
      pts.push(V3(x, sgn * y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts); curves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 220, 0.012, 5, false), lineMat); g.add(tube); lines.push(tube);
  }
  // moving dashes
  const dashes = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.022, 0.14, 4, 6), new THREE.MeshBasicMaterial({ color: "#c9f6ff" }), curves.length * 10);
  dashes.frustumCulled = false; g.add(dashes);
  // wake vortices: spirals
  const vort = [];
  const nV = wake > 0.8 ? 3 : 3, vr = wake > 0.8 ? 0.55 : 0.2;
  for (let i = 0; i < nV; i++) {
    const pts = []; for (let k = 0; k <= 80; k++) { const a = (k / 80) * TAU * 2.2, rr = vr * (0.15 + (0.85 * k) / 80); pts.push(V3(Math.cos(a) * rr, Math.sin(a) * rr, 0)); }
    const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, wake > 0.8 ? 0.028 : 0.02, 5, false), new THREE.MeshBasicMaterial({ color: wake > 0.8 ? "#ff7a3d" : "#ffb84d" }));
    g.add(sp); vort.push(sp);
  }
  // tiny boundary-layer swirls (only shown for the dimpled ball)
  const bl = [];
  if (sepDeg > 100) for (const sgn of [1, -1]) for (let i = 0; i < 6; i++) {
    const a = Math.PI - (0.9 + i * 0.22); // from ~50° to ~120° measured from the front
    const pts = []; for (let k = 0; k <= 30; k++) { const q = (k / 30) * TAU * 1.5, rr = 0.025 + 0.035 * (k / 30); pts.push(V3(Math.cos(q) * rr, Math.sin(q) * rr, 0)); }
    const sw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 4, false), new THREE.MeshBasicMaterial({ color: "#fff27a" }));
    sw.position.set((R + 0.05) * Math.cos(a), sgn * (R + 0.05) * Math.sin(a), 0.02); g.add(sw); bl.push([sw, sgn]);
  }
  // drag arrow (points downstream: the air drags the ball back)
  const arrow = new THREE.Group();
  const len = wake > 0.8 ? 1.7 : 0.75;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 10), new THREE.MeshBasicMaterial({ color: "#ff3b5c" })); shaft.rotation.z = -Math.PI / 2; shaft.position.x = len / 2; arrow.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 14), new THREE.MeshBasicMaterial({ color: "#ff3b5c" })); tip.rotation.z = -Math.PI / 2; tip.position.x = len + 0.12; arrow.add(tip);
  arrow.position.set(R + 0.05, 0, 0.7); g.add(arrow);
  return { g, lines, curves, dashes, vort, bl, arrow, xs, wake, vr };
}
const FLOW_SMOOTH = makeFlow({ sepDeg: 82, wake: 0.95 });
const FLOW_DENT = makeFlow({ sepDeg: 118, wake: 0.38 });
const FLOW_CMP_S = makeFlow({ sepDeg: 82, wake: 0.95, cy: 1.5, scale: 0.78 });
const FLOW_CMP_D = makeFlow({ sepDeg: 118, wake: 0.38, cy: -1.5, scale: 0.78 });
const TB_SMOOTH = ballMesh(SMOOTH_GEO, BALL_SHINY, R, FLOW_SMOOTH.g);
const TB_DENT = ballMesh(MODERN_GEO, BALL_WHITE, R, FLOW_DENT.g);
const TB_CS = ballMesh(SMOOTH_GEO, BALL_SHINY, R, FLOW_CMP_S.g);
const TB_CD = ballMesh(MODERN_GEO, BALL_WHITE, R, FLOW_CMP_D.g);
const Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), TAN = new THREE.Vector3(), XA = new THREE.Vector3(0, 1, 0);
function updateFlow(f, t, { visible, reveal = 1, vortex = 1, arrow = 0, swirl = 0, spin = 0 }) {
  f.g.visible = visible; if (!visible) return;
  const n = f.curves.length;
  f.lines.forEach((ln) => { const total = ln.geometry.index.count; ln.geometry.setDrawRange(0, Math.floor(total * clamp(reveal)) - (Math.floor(total * clamp(reveal)) % 3)); });
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < 10; j++) {
    const u = ((j / 10 + t * 0.32 + i * 0.037) % 1);
    if (u > reveal) { M4.makeScale(0, 0, 0); f.dashes.setMatrixAt(k++, M4); continue; }
    const c = f.curves[i]; c.getPointAt(u, P); c.getTangentAt(u, TAN);
    Q.setFromUnitVectors(XA, TAN); M4.compose(P, Q, S1); f.dashes.setMatrixAt(k++, M4);
  }
  f.dashes.instanceMatrix.needsUpdate = true;
  // vortices drift downstream and spin
  f.vort.forEach((v, i) => {
    const big = f.wake > 0.8;
    const period = big ? 2.4 : 1.6, span = big ? 2.6 : 1.8;
    const ph = ((t / period + i / f.vort.length) % 1);
    const x = f.xs + 0.45 + ph * span;
    const y = (i % 2 ? -1 : 1) * (big ? 0.38 : 0.14) * (0.6 + 0.4 * ph);
    v.position.set(x, y, 0.05);
    v.rotation.z = (i % 2 ? 1 : -1) * t * (big ? 2.6 : 5);
    const s = vortex * (0.75 + 0.5 * ph) * (ph < 0.12 ? ph / 0.12 : ph > 0.88 ? (1 - ph) / 0.12 : 1);
    v.scale.setScalar(Math.max(0.001, s));
  });
  f.bl.forEach(([sw, sgn], i) => { sw.rotation.z = sgn * t * 9 + i; sw.scale.setScalar(Math.max(0.001, swirl * (0.85 + 0.15 * Math.sin(t * 13 + i)))); });
  f.arrow.visible = arrow > 0.01; f.arrow.scale.set(Math.max(0.001, arrow), 1, 1);
}

// ------------------------------------------------------------------ choreography
const STAND = { l: [0.05, 0.14, 0.2], r: [0.05, 0.14, 0.2], ll: [0, 0.06, 0], rl: [0, 0.06, 0] };
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const HITS = [0.45, 0.8, 1.15, 1.5];
const HERO_STUMP = V3(-8, 0, 9.22);
function hammerArm(t, hits) {
  // returns forward angle of the right arm: raised 2.75, hit 0.78
  let a = 2.75;
  for (const h of hits) {
    if (t >= h - 0.13 && t < h) a = lerp(2.75, 0.78, ein((t - (h - 0.13)) / 0.13));
    else if (t >= h && t < h + 0.22) a = lerp(0.78, 2.75, eout((t - h) / 0.22));
  }
  return a;
}
function laugh(t, seed, base) {
  const b = Math.abs(Math.sin(t * 9 + seed)) * 0.06;
  return {
    ...base, bob: b, lean: [-0.22 - 0.08 * Math.sin(t * 9 + seed), 0.05 * Math.sin(t * 4 + seed)], head: [-0.25, 0, 0.12 * Math.sin(t * 5 + seed)], face: "laugh",
    l: [0.55, 0.15, 1.7], r: seed % 2 ? [1.45, -0.05, 0.05] : [0.6, 0.15, 1.7], ll: [0.05, 0.08, 0.1], rl: [-0.05, 0.08, 0.1],
  };
}
function clap(t, seed, base) {
  const c = Math.sin(t * 22 + seed) * 0.25;
  return { ...base, bob: Math.abs(Math.sin(t * 7 + seed)) * 0.03, face: "happy", l: [1.25, -0.25 - c, 0.9], r: [1.25, -0.25 - c, 0.9], head: [0.05, 0, 0] };
}
function cheer(t, seed, base) {
  const j = Math.max(0, Math.sin(t * 8 + seed)) * 0.35;
  return { ...base, bob: j, face: "cheer", l: [0.3, 2.7 + 0.2 * Math.sin(t * 9 + seed), 0.1], r: [0.3, 2.7 + 0.2 * Math.sin(t * 9 + seed + 1), 0.1], ll: [0.2 * Math.sin(t * 8), 0.12, j * 0.8], rl: [-0.2 * Math.sin(t * 8), 0.12, j * 0.8], head: [-0.15, 0, 0] };
}
function swingAngle(t, impact) {
  const u = t - impact;
  if (u < -0.75) return 0;
  if (u < -0.22) return lerp(0, -2.35, eio((u + 0.75) / 0.53));
  if (u < 0) return lerp(-2.35, 0, ein((u + 0.22) / 0.22));
  if (u < 0.35) return lerp(0, 2.3, eout(u / 0.35));
  return 2.3;
}
function golfer(t, impact, base, face = "determined") {
  const th = swingAngle(t, impact);
  return { ...base, twist: th * 0.28, lean: [0.32, 0], head: [0.25, -th * 0.12, 0], face, l: [0.42, th - 0.12, 0.05], r: [0.42, -th - 0.12 , 0.05], ll: [0.05, 0.16, 0.12], rl: [0.05, 0.16, 0.12], club: true };
}
// right-handed swing: both arms swing together sideways; the right arm mirrors rz, so feed it -th
const TEE = V3(40, 0, 0);
const G1 = V3(10, 0, 0);
const CROWD_STUMP = [V3(-9.5, 0, 12.8), V3(-8.6, 0, 13.4), V3(-7.4, 0, 13.4), V3(-6.5, 0, 12.8)];
const CROWD_G1 = [V3(11.3, 0, 4.9), V3(12.0, 0, 3.9), V3(8.0, 0, 5.0), V3(7.4, 0, 4.0)];
const CROWD_TEE = [V3(43.6, 0, 3.4), V3(44.6, 0, 2.0), V3(36.2, 0, 3.6), V3(35.4, 0, 2.0)];

function smoothFlight(u) { // u 0..1 : tee -> pond, drops early
  const z = -42 * (1 - Math.pow(1 - u, 1.5));
  const y = 0.12 + 11 * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - 0.15 * u);
  return V3(40, Math.max(0.05, y), z);
}
function dentFlight(u) { // tee -> far fairway, carries much longer
  const z = -150 * u;
  const y = 0.12 + 26 * Math.sin(Math.PI * u);
  return V3(40 + 2 * u, y, z);
}
const T_SMOOTH = [10.75, 12.2], T_DENT = 12.85;

function poseAll(t) {
  // ---------------- HERO
  let hp;
  if (t < 1.85 || t >= 28.7) {
    const tt = t >= 28.7 ? 30 - (30 - t) : t; // end mirrors the start
    const hits = t >= 28.7 ? [] : HITS;
    const raise = t >= 28.7 ? lerp(0.3, 2.75, eout((t - 28.75) / 0.7)) : hammerArm(tt, hits);
    hp = { ...STAND, pos: HERO_STUMP, rotY: 0, face: "determined", lean: [0.22, 0], head: [0.25, 0, 0], r: [raise, 0.05, 0.25], l: [0.45, 0.35, 0.9], show: { hammer: true } };
  } else if (t < 3.95) {
    const up = eout((t - 1.85) / 0.35);
    const annoyed = t > 3.1;
    hp = { ...STAND, pos: HERO_STUMP, rotY: annoyed ? 0.25 : 0, face: annoyed ? "annoyed" : "proud", lean: [annoyed ? 0.05 : -0.08, 0], head: [annoyed ? 0.1 : -0.15, annoyed ? 0.3 : 0, 0],
      l: [lerp(0.4, 1.75, up), -0.25, lerp(0.35, 0.5, up)], r: annoyed ? [0.2, 0.3, 1.6] : [0.3, 0.6, 1.2], show: { ball: true } };
  } else if (t < 6.4) {
    hp = { ...STAND, pos: HERO_STUMP, rotY: 0.6, face: "annoyed", l: [0.6, 0.2, 2.0], r: [0.6, 0.2, 2.0], head: [0.1, 0.3, 0], show: { ball: true } };
  } else if (t < 9.43) {
    hp = { ...STAND, pos: V3(14.2, 0, -1.6), rotY: faceTo(V3(14.2, 0, -1.6), G1) + 0.3, face: t > 8.4 ? "annoyed" : "neutral", l: [0.7, 0.1, 2.1], r: [0.7, 0.1, 2.1], head: [0.12, 0, 0] };
  } else if (t < 24.25) {
    // waits at the tee, then swings at T_DENT
    if (t < 12.2) hp = { ...STAND, pos: V3(36.6, 0, 1.4), rotY: faceTo(V3(36.6, 0, 1.4), V3(40, 0, 0)), face: t > 11.6 ? "smug" : "neutral", l: [0.3, 0.1, 0.3], r: [0.3, 0.1, 0.3], show: { club: true } };
    else hp = { ...golfer(t, T_DENT, STAND, t > 13 ? "happy" : "determined"), pos: V3(39.25, 0, 0), rotY: Math.PI / 2, show: { club: true } };
  } else {
    hp = { ...cheer(t, 1, STAND), pos: V3(38.6, 0, 2.6), rotY: 0.2, show: { hammer: true }, r: [0.2, 2.9, 0.1] };
  }
  HERO.set(hp);

  // ---------------- RIVAL
  let rp;
  if (t < 3.95) rp = { visible: false };
  else if (t < 6.4) {
    const enter = eout((t - 3.95) / 0.45);
    const pos = V3(lerp(-2.8, -5.0, enter), 0, 10.5);
    if (t < 4.7) rp = { ...STAND, pos, rotY: -0.25, face: "smug", lean: [-0.08, 0], head: [-0.12, 0, 0.05], l: [0.2, 0.1, 0.4], r: [0.25, 0.1, 0.4], ll: [0.35 * Math.sin(t * 12) * (1 - enter), 0.06, 0.2], rl: [-0.35 * Math.sin(t * 12) * (1 - enter), 0.06, 0.2], show: { ball: true } };
    else if (t < 5.6) { const c = (t - 4.7) * 16; rp = { ...STAND, pos, rotY: -0.25, face: "smug", lean: [0.05, 0], head: [0.25, 0, 0], l: [0.95, -0.15, 1.2], r: [1.05 + 0.12 * Math.sin(c), -0.35 + 0.12 * Math.cos(c), 1.25], show: { ball: true, cloth: true } }; }
    else { const up = eout((t - 5.6) / 0.3); rp = { ...STAND, pos, rotY: -0.25, face: "proud", lean: [-0.05, 0], head: [-0.1, 0, 0], l: [lerp(0.95, 1.55, up), lerp(-0.15, -0.35, up), lerp(1.2, 0.35, up)], r: [0.2, 0.5, 1.4], show: { ball: true } }; }
  } else if (t < 9.43) {
    const pos = V3(9.35, 0, 3.6);
    if (t < 8.8) { const st = Math.sin(clamp((t - 6.9) / 0.4) * Math.PI) * 0.35 * (t > 6.9 && t < 7.3 ? 1 : 0); rp = { ...STAND, pos, rotY: Math.PI / 2, face: t > 8.4 ? "proud" : "smug", lean: [0.45, 0], head: [0.35, -0.35, 0], l: [0.5, -0.05 + st, 0.1], r: [0.5, -0.05 - st, 0.1], show: { putter: true } }; }
    else { const bow = Math.sin(clamp((t - 8.8) / 0.6) * Math.PI); rp = { ...STAND, pos, rotY: 0.6, face: "proud", lean: [0.8 * bow, 0], head: [0.2, 0, 0], l: [0.2, 0.9, 0.3], r: [1.2 * bow, 0.1, 1.5], show: {} }; }
  } else if (t < 24.25) {
    if (t < 11.55) rp = { ...golfer(t, T_SMOOTH[0], STAND, "smug"), pos: V3(39.25, 0, 0), rotY: Math.PI / 2, show: { club: true } };
    else if (t < 12.45) { const d = t > 12.2; rp = { ...STAND, pos: V3(39.25, 0, 0), rotY: Math.PI / 2 + 0.6, face: d ? "shock" : "proud", l: [0.3, 0.2, 0.2], r: d ? [2.2, 0.4, 2.2] : [2.4, 0.2, 2.0], head: [-0.1, -0.5, 0], show: { club: true } }; }
    else rp = { ...STAND, pos: V3(42.2, 0, 1.8), rotY: faceTo(V3(42.2, 0, 1.8), V3(40, 0, -40)), face: t > 13.3 ? "shock" : "smug", l: [0.3, 0.2, 0.2], r: [0.2, 0.2, 0.2], show: { club: true } };
  } else {
    const hatT = seg(t, 25.6, 26.3);
    rp = { ...STAND, pos: V3(41.3, 0, 2.3), rotY: -0.35, face: "shock", lean: [-0.12, 0], head: [-0.1, 0, 0], l: [0.4, 1.0, 0.6], r: [0.4, 1.0, 0.6], show: {},
      hat: hatT > 0 ? [0.2 * hatT, 1.1 * Math.sin(hatT * Math.PI * 0.85) + 0.2 * hatT, 0, -0.9 * hatT, -1.6 * hatT] : null };
  }
  RIVAL.set(rp);

  // ---------------- CROWD
  CROWD.forEach((c, i) => {
    let p;
    if (t < 2.9) p = { visible: false };
    else if (t < 6.4) {
      const pos = CROWD_STUMP[i], look = faceTo(pos, t < 3.95 ? HERO_STUMP : V3(-5, 0, 10.5));
      p = t < 3.95 ? { ...laugh(t, i, STAND), pos, rotY: look } : { ...STAND, pos, rotY: look, face: "ooh", head: [-0.1, 0, 0], l: [0.9, -0.2, 1.4], r: [0.9, -0.2, 1.4], bob: 0.02 * Math.sin(t * 6 + i) };
    } else if (t < 9.43) {
      const pos = CROWD_G1[i], look = faceTo(pos, G1);
      p = t > 8.45 ? { ...clap(t, i, STAND), pos, rotY: look } : { ...STAND, pos, rotY: look, face: "ooh", head: [0.15, 0, 0] };
    } else if (t < 24.25) {
      const pos = CROWD_TEE[i], look = faceTo(pos, V3(40, 0, -30));
      let f = "neutral";
      if (t > 12.2 && t < 12.9) f = "laugh"; else if (t > 13.3) f = "shock"; else if (t > 10.8) f = "ooh";
      p = f === "laugh" ? { ...laugh(t, i, STAND), pos, rotY: look } : { ...STAND, pos, rotY: look, face: f, head: [-0.2, 0, 0], l: f === "shock" ? [0.5, 1.2, 0.5] : [0.05, 0.14, 0.2], r: f === "shock" ? [0.5, 1.2, 0.5] : [0.05, 0.14, 0.2] };
    } else {
      const pos = [V3(37.2, 0, 3.7), V3(39.9, 0, 4.1), V3(36.8, 0, 1.5), V3(40.6, 0, 3.1)][i];
      p = { ...cheer(t, i * 1.7, STAND), pos, rotY: faceTo(pos, V3(38.6, 0, 2.6)) };
    }
    c.set(p);
  });

  // ---------------- balls
  const hits = HITS.filter((h) => t >= h).length;
  const loop = t >= 28.7;
  BALL_STUMP.visible = t < 1.85 || loop;
  BALL_STUMP.geometry = HAND_GEO[loop ? 0 : hits];
  BALL_STUMP.position.set(STUMP.x, 0.51 + 0.17 - (t < 1.85 && hits > 0 && t - HITS[hits - 1] < 0.08 ? 0.03 : 0), STUMP.z);
  BALL_STUMP.rotation.set(0.4 * hits, 0.9 * hits, 0);
  // putt on green 1: rolls from z 3.6 to the hole, drops at 8.37
  const pu = seg(t, 7.3, 8.55);
  BALL_PUTT.visible = t >= 6.4 && t < 8.8;
  BALL_PUTT.position.set(10, t < 8.55 ? BALL_R : BALL_R - (t - 8.55) * 1.6, 3.6 - 3.6 * (1 - Math.pow(1 - pu, 1.8)));
  BALL_PUTT.rotation.x = -pu * 12;
  // tee shots
  const su = seg(t, T_SMOOTH[0], T_SMOOTH[1]);
  BALL_SMOOTH_FLY.visible = t >= 9.43 && t < T_SMOOTH[1] && t < 24.25;
  BALL_SMOOTH_FLY.position.copy(t < T_SMOOTH[0] ? V3(40, BALL_R + 0.12, 0) : smoothFlight(su).add(V3(0, 0, 0)));
  BALL_SMOOTH_FLY.rotation.x = -su * 30; BALL_SMOOTH_FLY.scale.setScalar(lerp(BALL_R, 0.3, seg(t, T_SMOOTH[0], T_SMOOTH[0] + 0.35)));
  BALL_DENT_TEE.visible = t >= 12.2 && t < T_DENT && t < 24.25; BALL_DENT_TEE.position.set(40, BALL_R + 0.12, 0); BALL_DENT_TEE.rotation.y = 1.2;
  const du = clamp((t - T_DENT) / 2.6);
  BALL_DENT_FLY.visible = t >= T_DENT && t < 14.5;
  BALL_DENT_FLY.position.copy(dentFlight(du)); BALL_DENT_FLY.rotation.x = -du * 40; BALL_DENT_FLY.scale.setScalar(lerp(BALL_R, 0.3, seg(t, T_DENT, T_DENT + 0.35)));
  TEE_PEG.visible = t >= 9.43 && t < 24.25;
  // trails
  if (t >= T_SMOOTH[0] && t < 14.5) setTrail(TRAIL_S, 60, smoothFlight, su); else TRAIL_S.count = 0;
  if (t >= T_DENT && t < 14.5) setTrail(TRAIL_D, 120, dentFlight, du); else TRAIL_D.count = 0;
  TRAIL_S.visible = TRAIL_D.visible = true;
  // splash
  const sp = t - T_SMOOTH[1];
  if (sp >= 0 && sp < 1.2 && t < 14.5) {
    const c = smoothFlight(1);
    for (let i = 0; i < 40; i++) { const d = SPLASH_DIR[i]; M4.makeTranslation(c.x + d[0] * sp, Math.max(-1, d[1] * sp - 9.8 * sp * sp), c.z + d[2] * sp); SPLASH.setMatrixAt(i, M4); }
    SPLASH.count = 40; SPLASH.instanceMatrix.needsUpdate = true;
    RIPPLE.visible = true; RIPPLE.position.set(c.x, 0.06, c.z); RIPPLE.scale.setScalar(0.5 + sp * 4); RIPPLE.material.opacity = 1 - sp / 1.2;
  } else { SPLASH.count = 0; RIPPLE.visible = false; }
  // outro: the dented ball comes down on green 2 and rolls in
  OUTRO_BALL.visible = t >= 26.4 && t < 28.0;
  if (OUTRO_BALL.visible) {
    const a = seg(t, 26.4, 27.05), b = seg(t, 27.05, 27.95);
    let p;
    if (t < 27.05) p = V3(40.6 + 0.6 * (1 - a), 14 * (1 - a * a) + BALL_R, lerp(-78, -93.6, a));
    else { const bounce = Math.abs(Math.sin(b * Math.PI * 2)) * 0.9 * (1 - b); p = V3(lerp(40.6, 40, eout(b)), BALL_R + bounce, lerp(-93.6, -96, eout(b))); if (b > 0.97) p.y = BALL_R - (b - 0.97) * 12; }
    OUTRO_BALL.position.copy(p); OUTRO_BALL.rotation.x = -t * 10;
  }
  // flags wave
  FLAG1.rotation.y = 0.25 * Math.sin(t * 3.1); FLAG2.rotation.y = 0.25 * Math.sin(t * 2.7 + 1) + (t > 27.9 && t < 28.7 ? 0.5 * Math.sin((t - 27.9) * 20) * (28.7 - t) : 0);
  CLOUDS.forEach(([c, x0]) => (c.position.x = x0 + t * 0.6));
  // confetti
  if (t >= 24.25 && t < 26.4) setConfetti(t, 24.25, V3(38.6, 0, 2.6), 4);
  else if (t >= 27.85 && t < 28.7) setConfetti(t, 27.85, V3(40, -2.2, -96), 2.4);
  else CONF.count = 0;
  HERO_MODERN.rotation.set(0.3, t * 0.6, 0);
}
const OUTRO_BALL = ballMesh(HAND_GEO[4], BALL_WHITE);

// ------------------------------------------------------------------ shots: a new camera every ~second
const handPos = (st, side) => { st.root.updateMatrixWorld(true); return st.arms[side].hand.getWorldPosition(new THREE.Vector3()); };
const SHOTS = [
  // [t0, scene, fov, from, to, lookFrom, lookTo] (look may be a function of t)
  [0.0, "w", 44, V3(-5.7, 1.25, 12.6), V3(-6.0, 1.25, 12.2), V3(-8, 1.35, 9.6), V3(-8, 1.35, 9.6)],
  [0.95, "w", 34, V3(-7.45, 0.98, 10.7), V3(-7.55, 0.92, 10.6), V3(-8, 0.66, 10), V3(-8, 0.66, 10)],
  [1.85, "w", 40, V3(-6.9, 1.9, 12.4), V3(-7.2, 1.9, 12.0), () => handPos(HERO, "l").add(V3(0.15, -0.45, 0)), () => handPos(HERO, "l").add(V3(0.15, -0.45, 0))],
  [2.9, "w", 52, V3(-8.0, 2.6, 7.0), V3(-8.0, 2.5, 7.3), V3(-7.9, 1.2, 13.1), V3(-7.9, 1.2, 13.1)],
  [3.95, "w", 40, V3(-3.9, 0.45, 12.6), V3(-4.1, 0.5, 12.3), V3(-4.9, 1.55, 10.5), V3(-4.95, 1.6, 10.5)],
  [4.7, "w", 38, V3(-3.9, 1.7, 12.7), V3(-4.05, 1.65, 12.4), V3(-4.95, 1.4, 10.5), V3(-4.95, 1.4, 10.5)],
  [5.6, "w", 36, V3(-3.4, 1.9, 13.7), V3(-3.6, 1.95, 13.3), V3(-5.6, 1.55, 10.3), V3(-5.6, 1.55, 10.3)],
  [6.4, "w", 48, V3(17.5, 5.5, 11.0), V3(16.6, 5.0, 10.2), V3(10, 0.3, 1.6), V3(10, 0.3, 1.6)],
  [7.25, "w", 40, (t) => BALL_PUTT.position.clone().add(V3(0.12, 0.32, 1.6)), null, V3(10, 0.1, 0), null],
  [8.3, "w", 34, V3(10.6, 0.26, -0.75), V3(10.55, 0.24, -0.7), V3(10, 0.06, 0.2), V3(10, 0.06, 0.2)],
  [8.8, "w", 50, V3(9.7, 2.5, 13.8), V3(9.7, 2.4, 13.3), V3(9.7, 1.0, 3.8), V3(9.7, 1.0, 3.8)],
  [9.43, "w", 52, V3(41.2, 4.6, 9.2), V3(41.0, 4.3, 8.6), V3(39.6, 0.3, -30), V3(39.6, 0.3, -30)],
  [10.6, "w", 46, V3(43.9, 1.3, 0.6), V3(43.6, 1.25, 0.5), V3(39.5, 1.0, -0.4), V3(39.5, 1.0, -0.4)],
  [11.55, "w", 46, (t) => smoothFlight(seg(Math.min(t, 12.1), ...T_SMOOTH)).add(V3(9, 1.0, 5)), null, (t) => smoothFlight(seg(Math.min(t, 12.15), ...T_SMOOTH)).add(V3(0, -0.6, -2.5)), null],
  [12.45, "w", 44, V3(42.7, 0.85, 3.0), V3(42.5, 0.85, 2.7), V3(39.6, 0.95, -0.4), V3(39.6, 0.95, -0.4)],
  [13.3, "w", 50, (t) => dentFlight(clamp((t - T_DENT) / 2.6)).add(V3(5, 1.2, 8)), null, (t) => dentFlight(clamp((t - T_DENT) / 2.6)).add(V3(0, -1.2, -4)), null],
  [14.5, "t", 40, V3(0.6, 0.2, 9.5), V3(0.8, 0.1, 8.6), V3(0.8, 0, 0), V3(0.8, 0, 0)],
  [15.6, "t", 40, V3(-0.3, 1.0, 4.8), V3(-0.1, 0.95, 4.4), V3(0.3, 0.5, 0), V3(0.3, 0.5, 0)],
  [16.45, "t", 42, V3(4.8, 2.6, 5.6), V3(4.4, 2.3, 5.4), V3(1.6, 0, 0), V3(1.6, 0, 0)],
  [17.5, "t", 38, V3(1.0, -0.6, 6.2), V3(1.1, -0.5, 5.8), V3(1.0, 0, 0), V3(1.0, 0, 0)],
  [18.15, "t", 40, V3(0.4, -0.2, 9.2), V3(0.6, -0.1, 8.5), V3(0.6, 0, 0), V3(0.6, 0, 0)],
  [19.15, "t", 34, V3(-0.8, 1.45, 2.7), V3(-0.7, 1.4, 2.45), V3(0.0, 0.5, 0), V3(0.02, 0.5, 0)],
  [20.0, "t", 38, V3(1.9, 1.35, 3.6), V3(1.75, 1.25, 3.3), V3(0.35, 0.35, 0), V3(0.35, 0.35, 0)],
  [21.1, "t", 44, V3(1.1, -1.15, 14.5), V3(1.1, -1.15, 13.9), V3(1.1, -1.15, 0), V3(1.1, -1.15, 0)],
  [22.15, "w", 44, V3(-16.6, 2.6, -1.9), V3(-16.9, 2.4, -2.3), V3(-19.6, 0.8, -5.8), V3(-19.6, 0.8, -5.8)],
  [23.0, "w", 34, (t) => { const a = 0.6 + (t - 23) * 0.55; return V3(SHOP.x + 0.6 + Math.sin(a) * 1.55, 1.75, SHOP.z + 0.6 + Math.cos(a) * 1.55); }, null, V3(SHOP.x + 0.6, 1.42, SHOP.z + 0.6), null],
  [24.25, "w", 48, V3(38.2, 1.8, 8.6), V3(38.3, 1.75, 8.1), V3(38.6, 1.4, 2.8), V3(38.6, 1.4, 2.8)],
  [25.25, "w", 36, V3(41.9, 1.75, 4.7), V3(41.8, 1.8, 4.4), V3(41.2, 1.95, 2.3), V3(41.2, 2.0, 2.3)],
  [26.4, "w", 44, V3(43.6, 2.0, -87.5), V3(43.3, 1.8, -88.2), (t) => OUTRO_BALL.position.clone().lerp(V3(40, 0.5, -96), 0.5), null],
  [27.5, "w", 40, V3(41.7, 0.75, -93.4), V3(41.5, 0.8, -93.6), V3(40, 0.75, -96), V3(40, 1.1, -96)],
  [28.7, "w", 42, V3(-6.45, 1.0, 11.35), V3(-6.15, 0.95, 11.7), V3(-8, 1.15, 9.7), V3(-8, 1.15, 9.7)],
];
export const SHOT_TIMES = SHOTS.map((s) => s[0]);
const vec = (v, t) => (typeof v === "function" ? v(t) : v.clone());

function render(t) {
  t = clamp(t, 0, 29.999);
  poseAll(t);
  let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0]) i++;
  const [t0, sc, fov, from, to, lf, lt] = SHOTS[i];
  const t1 = i + 1 < SHOTS.length ? SHOTS[i + 1][0] : 30;
  const u = eio((t - t0) / (t1 - t0));
  const pos = to ? vec(from, t).lerp(vec(to, t), u) : vec(from, t);
  const look = lt ? vec(lf, t).lerp(vec(lt, t), u) : vec(lf, t);
  cam.fov = fov; cam.updateProjectionMatrix();
  cam.position.copy(pos); cam.lookAt(look);
  if (sc === "t") {
    // tunnel beats
    const sm = t < 18.15, cmp = t >= 21.1;
    updateFlow(FLOW_SMOOTH, t, { visible: sm, reveal: eout((t - 14.5) / 0.9), vortex: t < 16.45 ? 0.6 + 0.4 * seg(t, 15.6, 16.45) : 1.15, arrow: t >= 17.5 ? eout((t - 17.5) / 0.3) : 0 });
    updateFlow(FLOW_DENT, t, { visible: !sm && !cmp, reveal: eout((t - 18.15) / 0.7), vortex: 1, swirl: t >= 19.15 ? 1 : 0.6, arrow: 0 });
    updateFlow(FLOW_CMP_S, t, { visible: cmp, reveal: 1, vortex: 1.1, arrow: 1 });
    updateFlow(FLOW_CMP_D, t, { visible: cmp, reveal: 1, vortex: 1, swirl: 1, arrow: 1 });
    TB_SMOOTH.rotation.z = t * 0.5; TB_DENT.rotation.set(0.4, t * 0.3, t * 0.5); TB_CD.rotation.set(0.4, t * 0.3, t * 0.5);
    // the smooth ball shakes a little while the wake drags it (17.5-18.15)
    FLOW_SMOOTH.g.position.x = t >= 17.5 && t < 18.15 ? 0.03 * Math.sin(t * 60) : 0;
    renderer.render(tunnel, cam);
  } else {
    renderer.render(world, cam);
  }
}
window.__worldRender = render;
render(window.__worldT || 0);
if (window.__worldResolve) window.__worldResolve();
