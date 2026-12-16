// zombie.js – "Zombie Town" set, cast, instanced dancing horde, dance moves and props (all own designs).
import * as B from "./blockworld.js";
const { THREE, V3, TAU, clamp, lerp, seg, eout, eio, rng, mesh, box, roundedBox, toon } = B;

export const ZSKIN = "#8fc26a";
export const BPM = 120, BEAT = 60 / BPM, BEAT0 = 0.17;
export const beat = (t) => (t - BEAT0) / BEAT;            // beat count (float)

// ---------------------------------------------------------------- dance moves (pose fragments for BlockChar.set / Horde)
const S = Math.sin, C = Math.cos, P = Math.PI;
export const DANCE = {
  /** the weird zombie wobble: flapping zombie arms, knock-knees, head lolling */
  wobble: (b, ph = 0) => { const x = S(P * b + ph); return { face: "zombie", l: [1.45 + 0.55 * x, 0.15 + 0.35 * S(P * b / 2 + ph)], r: [1.45 - 0.55 * x, 0.15 - 0.3 * S(P * b / 2 + ph)], tilt: 0.28 * x, hop: 0.14 * Math.abs(x), headTilt: 0.55 * S(P * b / 2 + ph), head: [0.35 * C(P * b / 2), 0.15], ll: 0.7 * Math.max(0, x), rl: 0.7 * Math.max(0, -x), lean: 0.12 }; },
  /** wild arm windmills */
  flail: (b, ph = 0) => ({ face: "zgroan", l: [2 + 1.3 * S(TAU * b / 2 + ph), 0.7 + 0.6 * C(TAU * b / 2 + ph)], r: [2 - 1.3 * S(TAU * b / 2 + ph), 0.7 - 0.6 * C(TAU * b / 2 + ph)], lean: 0.25, hop: 0.2 * Math.abs(S(P * b)), head: [0.5 * S(P * b), 0.2], headTilt: 0.4 * C(P * b), ll: 0.5 * Math.max(0, S(P * b)), rl: 0.5 * Math.max(0, -S(P * b)) }),
  /** chicken flap + head peck */
  chicken: (b, ph = 0) => { const f = Math.abs(S(TAU * b + ph)); return { face: "zombie", l: [0.3, 1.0 + 0.6 * f], r: [0.3, 1.0 + 0.6 * f], lean: 0.25 + 0.2 * f, head: [0, 0.5 * Math.abs(S(P * b * 2))], hop: 0.08 * f, ll: 0.6 * Math.max(0, S(P * b)), rl: 0.6 * Math.max(0, -S(P * b)) }; },
  /** jelly legs: huge side-to-side tilt, noodle arms */
  jelly: (b, ph = 0) => { const x = S(P * b + ph); return { face: "zgroan", tilt: 0.55 * x, l: [0.4 + 0.4 * S(P * b * 2), 1.3 + 0.5 * x], r: [0.4 - 0.4 * S(P * b * 2), 1.3 - 0.5 * x], ll: 0.4 * x, rl: -0.4 * x, headTilt: -0.6 * x, hop: 0.06 }; },
  /** stiff robot hits, snapped to the beat */
  robot: (b, ph = 0) => { const k = Math.floor(b * 2 + ph) % 4, A = [[[1.57, 0.1], [0.1, 1.5]], [[0.1, 1.5], [1.57, 0.1]], [[3.0, 0.2], [0.1, 0.1]], [[0.1, 0.1], [3.0, 0.2]]][k]; return { l: A[0], r: A[1], head: [[0.5, -0.5, 0, 0.3][k], 0], tilt: [0.1, -0.1, 0, 0][k] }; },
  /** happy party bounce (humans after the cure) */
  party: (b, ph = 0) => { const x = S(P * b + ph); return { face: Math.floor(b + ph) % 2 ? "cheer" : "laugh", l: [2.5 + 0.5 * x, 0.6], r: [2.5 - 0.5 * x, 0.6], hop: 0.25 * Math.abs(x), tilt: 0.12 * x, ll: 0.3 * Math.max(0, x), rl: 0.3 * Math.max(0, -x) }; },
  /** moonwalk legs (move the root backwards yourself) */
  moon: (b, ph = 0) => { const x = S(P * b + ph); return { face: "zombie", ll: 0.5 * x, rl: -0.5 * x, lean: -0.12, l: [0.5 * x, 0.2], r: [-0.5 * x, 0.2], head: [0, -0.15], hop: 0.05 * Math.abs(x) }; },
  /** doctor's splits move */
  splits: (b) => ({ face: "evillaugh", ll: 1.5, rl: -1.5, l: [3.0, 0.4], r: [3.0, 0.4], hop: -0.62 }),
};
export const mixPose = (a, b, u) => {
  const o = { ...(u < 0.5 ? a : b) };
  for (const k of ["l", "r"]) if (a[k] && b[k]) o[k] = [lerp(a[k][0], b[k][0], u), lerp(a[k][1], b[k][1], u)];
  for (const k of ["tilt", "hop", "lean", "headTilt", "ll", "rl", "bob"]) o[k] = lerp(a[k] ?? 0, b[k] ?? 0, u);
  return o;
};

// ---------------------------------------------------------------- sunset sky (warm, dramatic) + set
export function sunsetSky(scene) {
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: V3(0, 0.08, -1).normalize() } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform vec3 sun; varying vec3 p;
      void main(){ float h = p.y;
        vec3 top = vec3(0.36,0.10,0.05), mid = vec3(0.95,0.36,0.10), hor = vec3(1.0,0.72,0.30);
        vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.6, h)) : mix(hor, mid, smoothstep(-0.05, 0.08, h));
        float d = max(dot(p, sun), 0.0);
        c += vec3(1.0,0.75,0.35) * pow(d, 40.0) * 0.9 + vec3(1.0,0.55,0.2) * pow(d, 6.0) * 0.35;
        c = mix(c, vec3(1.0,0.93,0.6), smoothstep(0.9975, 0.999, d));
        gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }`,
  })));
  scene.fog = new THREE.Fog("#e98a48", 70, 330);
  scene.add(new THREE.HemisphereLight("#ffd2a6", "#6a4a3a", 1.25));
  const s = new THREE.DirectionalLight("#ffc07a", 2.6); s.position.set(-20, 18, -60); scene.add(s);
  const f = new THREE.DirectionalLight("#ffe2c4", 1.0); f.position.set(25, 30, 50); scene.add(f);
  // sunset clouds: big orange/pink puffs low over the horizon
  const r = rng(11), g = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group(), col = ["#ffb27a", "#ff9a6a", "#ffcf9a", "#f08a6a"][i % 4];
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.set((k - 2.5) * 3.2, (k % 2) * 1.4, (r() - 0.5) * 2); m.scale.set(3 + r() * 2, 2 + r() * 1.5, 2.5); c.add(m); }
    const a = (r() - 0.5) * 2.6 + (i % 2 ? Math.PI : 0); c.position.set(Math.sin(a) * 300, 45 + r() * 60, -Math.cos(a) * 300); c.lookAt(0, c.position.y, 0); c.scale.setScalar(1.6 + r() * 1.6); scene.add(c);
  }
  // mountains
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const m = mesh(new THREE.ConeGeometry(40 + (i % 3) * 18, 50 + (i % 4) * 22, 5), new THREE.MeshBasicMaterial({ color: "#7a3d2a", fog: true }), scene, Math.sin(a) * 380, 18, -Math.cos(a) * 380); m.rotation.y = i; }
}

/** The whole set: street + plaza + lab tower + props. Returns handles. */
export function buildSet() {
  const scene = new THREE.Scene();
  sunsetSky(scene);
  B.ground(scene, "#6f8f4a", 1400);
  const T = B.town(scene, { length: 140, z0: 40, halfWidth: 10, seed: 21 });
  // plaza
  const cob = B.TEX.cobble(); cob.repeat.set(14, 12);
  B.flat(scene, new THREE.PlaneGeometry(90, 70), new THREE.MeshToonMaterial({ map: cob }), 0, 0.012, -135);
  const H = { town: T };
  // plaza houses around (behind the giant)
  for (let k = 0; k < 9; k++) { const hg = B.house(scene, { w: 7 + (k % 3), h: 8 + (k % 4) * 2, d: 6, color: ["#ffb3c7", "#ffd166", "#9ad1ff", "#b8f2a8", "#ffa07a", "#d7b8ff"][k % 6], roof: ["#e8505b", "#4b6cb7", "#7a4a2a"][k % 3], floors: 3, seed: 90 + k }); hg.position.set(-40 + k * 10, 0, -175); }
  // plaza bunting strands (dense, like a fair)
  const cols = ["#ff5f6d", "#ffd23f", "#3fa7ff", "#58d68d", "#ffffff", "#ff9f43"]; H.flags = [];
  for (let s = 0; s < 8; s++) {
    const g = new THREE.Group(); scene.add(g); const a0 = V3(-38 + s * 3, 9 + (s % 3), -100 - s * 9), a1 = V3(38 - s * 2, 8 + (s % 2), -110 - s * 8);
    for (let k = 0; k <= 22; k++) { const u = k / 22, p = a0.clone().lerp(a1, u); p.y -= Math.sin(u * P) * 2.4; const f = mesh(new THREE.ConeGeometry(0.4, 0.85, 3), cols[(k + s) % 6], g, p.x, p.y - 0.4, p.z); f.rotation.x = P; H.flags.push([f, k + s]); }
  }
  // the lab tower (doctor) on the plaza's left
  const lab = (H.lab = new THREE.Group()); scene.add(lab); lab.position.set(-26, 0, -118);
  box(lab, 9, 22, 9, "#4a3b52", 0, 11, 0); box(lab, 9.6, 0.6, 9.6, "#2c2233", 0, 22.3, 0);
  for (let y = 4; y < 21; y += 4) for (const x of [-2.4, 2.4]) box(lab, 1.4, 1.8, 0.2, "#9dff6a", x, y, 4.55);
  mesh(new THREE.CylinderGeometry(0.15, 0.15, 6, 8), "#2c2233", lab, 2.5, 25.5, 0);
  H.labGlow = new THREE.PointLight("#8dff5a", 40, 30, 1.5); H.labGlow.position.set(0, 14, 7); lab.add(H.labGlow);
  // balcony with lab table + bubbling flasks
  box(lab, 6, 0.4, 3.2, "#2c2233", 0, 14, 6); H.balcony = V3(-26, 14.2, -111.6);
  for (let k = 0; k < 7; k++) { const x = -2.4 + k * 0.4; box(lab, 0.08, 1.1, 0.08, "#2c2233", x * 1.25, 14.75, 7.55); }
  box(lab, 7.4, 0.1, 0.1, "#2c2233", 0, 15.3, 7.55);
  const table = new THREE.Group(); lab.add(table); table.position.set(1.6, 14.2, 5.6);
  box(table, 1.8, 0.1, 0.8, "#6b4a35", 0, 0.9, 0); for (const sx of [-0.8, 0.8]) box(table, 0.08, 0.9, 0.7, "#6b4a35", sx, 0.45, 0);
  H.flasks = [];
  for (let k = 0; k < 3; k++) { const f = new THREE.Group(); table.add(f); f.position.set(-0.55 + k * 0.55, 0.95, 0); mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: ["#8dff5a", "#c46bff", "#5ad7ff"][k] }), f, 0, 0.2, 0); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), "#dfefff", f, 0, 0.45, 0); H.flasks.push(f); }
  H.bubbles = []; for (let k = 0; k < 9; k++) { const b = mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: "#d8ffc0" }), table, 0, 0, 0); H.bubbles.push(b); }
  // school: chalkboard on the right sidewalk
  const sch = (H.school = new THREE.Group()); scene.add(sch); sch.position.set(11.6, 0, -36); sch.rotation.y = -P / 2;
  box(sch, 4.2, 2.6, 0.15, "#7a4a2a", 0, 2.2, 0); box(sch, 3.9, 2.3, 0.1, "#28443a", 0, 2.2, 0.06);
  const chalk = B.sign(sch, "DANCE 101", { w: 3.4, h: 0.9, bg: "#28443a", fg: "#f4f4e8", border: "#28443a" }); chalk.position.set(0, 2.6, 0.12);
  const ch2 = B.sign(sch, "2 + 2 = BRAINS", { w: 2.6, h: 0.7, bg: "#28443a", fg: "#f4f4e8", border: "#28443a" }); ch2.position.set(0, 1.7, 0.12);
  // parked car (the hero lifts it)
  H.car = car("#ffcc2e"); scene.add(H.car); H.car.position.set(-7.5, 0, -14); H.car.rotation.y = 0.1;
  H.car2 = car("#3fa7ff"); scene.add(H.car2); H.car2.position.set(7.8, 0, 6); H.car2.rotation.y = P + 0.15;
  // alley trash cans for the ending
  H.bins = new THREE.Group(); scene.add(H.bins); H.bins.position.set(-11.5, 0, 22);
  for (const [x, z] of [[0, 0], [0.9, 0.4]]) { mesh(new THREE.CylinderGeometry(0.38, 0.32, 1.0, 14), "#7b8a95", H.bins, x, 0.5, z); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), "#5c6a74", H.bins, x, 1.05, z); }
  return { scene, H };
}

export function car(color = "#ffcc2e") {
  const g = new THREE.Group();
  box(g, 2.1, 0.8, 4.2, color, 0, 0.75, 0); box(g, 1.9, 0.75, 2.2, color, 0, 1.5, -0.2);
  box(g, 1.92, 0.55, 2.0, "#9fd8ff", 0, 1.52, -0.2).scale.set(1.01, 1, 0.9);
  for (const [x, z] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) { const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), "#222222", g, x, 0.42, z); w.rotation.z = P / 2; mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 12), "#cccccc", g, x, 0.42, z).rotation.z = P / 2; }
  for (const x of [-0.7, 0.7]) mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12), new THREE.MeshBasicMaterial({ color: "#fff6c8" }), g, x, 0.85, 2.12).rotation.x = P / 2;
  return g;
}

// ---------------------------------------------------------------- props
export function syringe() {
  const g = new THREE.Group();
  const glass = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 16), new THREE.MeshToonMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.55 }), g, 0, 0, 0);
  const liq = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 14), new THREE.MeshBasicMaterial({ color: "#8dff5a" }), g, 0, -0.05, 0);
  box(g, 0.34, 0.05, 0.12, "#dddddd", 0, 0.37, 0); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), "#dddddd", g, 0, 0.55, 0); box(g, 0.22, 0.04, 0.22, "#dddddd", 0, 0.72, 0);
  const needle = new THREE.Group(); needle.position.y = -0.36; g.add(needle);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 6), "#bfc7cf", needle, 0, -0.22, 0);
  g.userData = { needle, liq };
  g.rotation.x = P / 2; // points forward out of the hand
  return g;
}
export function vial() {
  const g = new THREE.Group();
  mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 14), new THREE.MeshBasicMaterial({ color: "#ffd84a", toneMapped: false }), g, 0, 0, 0);
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), "#8a5a34", g, 0, 0.26, 0);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: B.canvasTex(128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,240,150,1)"); gr.addColorStop(1, "rgba(255,200,60,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.scale.setScalar(0.6); g.add(glow); g.userData.glow = glow;
  return g;
}
export function shades() {
  const g = new THREE.Group();
  box(g, 0.62, 0.05, 0.03, "#111111", 0, 0.38, 0.315);
  for (const sx of [-1, 1]) box(g, 0.24, 0.13, 0.03, "#111111", sx * 0.14, 0.33, 0.32);
  return g;
}

// ---------------------------------------------------------------- cast
export function cast(scene) {
  const hero = new B.BlockChar(scene, { skin: "#f2c09a", shirt: "#2a7bff", pants: "#262a40", hair: "spiky", hairColor: "#2a1a10", emblem: "★", emblemColor: "#ffd84a", scale: 1.06 });
  hero.hold("vial", vial(), 1); hero.shades = shades(); hero.head.add(hero.shades); hero.shades.visible = false;
  const doc = new B.BlockChar(scene, { skin: "#eec3a0", shirt: "#e6ecf0", pants: "#3a3f55", shoes: "#2a2a2a", hair: "sides", hairColor: "#f2f2f2", glasses: true, beard: false });
  // lab coat tails + wild hair spikes + green goggles
  B.mesh(roundedBox(0.76, 0.7, 0.44, 0.05), "#e6ecf0", doc.body, 0, -0.2, 0);
  for (let k = 0; k < 6; k++) { const s = mesh(new THREE.ConeGeometry(0.09, 0.32, 4), "#f2f2f2", doc.head, (k < 3 ? -1 : 1) * (0.32 + (k % 3) * 0.04), 0.45 + (k % 3) * 0.12, -0.1); s.rotation.z = (k < 3 ? 1 : -1) * (1.1 + (k % 3) * 0.25); }
  for (const sx of [-1, 1]) mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: "#8dff5a", transparent: true, opacity: 0.55 }), doc.head, sx * 0.11, 0.36, 0.33);
  doc.hold("syringe", syringe(), 1);
  const giant = new B.BlockChar(scene, { skin: "#f2c09a", shirt: "#c2453a", pants: "#3a3550", hair: "short", hairColor: "#3a2a1a", scale: 9, zombie: true, seed: 5 });
  const mom = new B.BlockChar(scene, { skin: "#ffd9b8", shirt: "#ff7aa8", pants: "#4b3a6a", hair: "bob", hairColor: "#7a3e1f", zombie: true, seed: 2 });
  const teacher = new B.BlockChar(scene, { skin: "#d39b6e", shirt: "#7c8b5a", pants: "#3b3b3b", hair: "bald", glasses: true, zombie: true, seed: 3 });
  const nb1 = new B.BlockChar(scene, { skin: "#a8714a", shirt: "#ffd23f", pants: "#2b3550", hair: "short", hairColor: "#141010", zombie: true, seed: 4 });
  const nb2 = new B.BlockChar(scene, { skin: "#ffd9b8", shirt: "#58d68d", pants: "#6a4b3a", hair: "bun", hairColor: "#d9a441", zombie: true, seed: 6 });
  const victim = new B.BlockChar(scene, { skin: "#f2c09a", shirt: "#ff9f43", pants: "#2b3550", hair: "short", hairColor: "#6b3e1f", hat: "cap", hatColor: "#3fa7ff", seed: 7 });
  const last = new B.BlockChar(scene, { skin: "#ffd9b8", shirt: "#8a6bd6", pants: "#2b2b3b", hair: "spiky", hairColor: "#d24a2a", zombie: true, seed: 8, scale: 0.85 });
  const extras = [];
  const xs = [["#3fa7ff", "#2b3550", "short"], ["#ffd23f", "#3a3550", "bob"], ["#e8505b", "#262a40", "spiky"], ["#b388ff", "#2b2b3b", "bun"], ["#58d68d", "#3b3b3b", "short"], ["#ff9f43", "#2b3550", "long"]];
  for (let i = 0; i < 6; i++) extras.push(new B.BlockChar(scene, { skin: B.SKINS[i % 5], shirt: xs[i][0], pants: xs[i][1], hair: xs[i][2], hairColor: ["#2a1a10", "#7a3e1f", "#d9a441", "#141010"][i % 4], zombie: true, seed: 20 + i }));
  return { hero, doc, giant, mom, teacher, nb1, nb2, victim, last, extras };
}

// ---------------------------------------------------------------- instanced horde
const SHIRTS = ["#c2453a", "#3fa7ff", "#ffd23f", "#58d68d", "#b388ff", "#ff9f43", "#e9e3d8", "#5a6b8a", "#ff7aa8", "#7c8b5a"];
const PANTS = ["#2b3550", "#3a3550", "#4b3a2a", "#262a40", "#3b3b3b"];
const HAIRS = ["#2a1a10", "#7a3e1f", "#d9a441", "#141010", "#a0a0a0"];
/**
 * n block zombies as instanced meshes. place(i) -> {x, z, rotY}. update(t, fn) with fn(i, t, base) -> pose
 * {pos?, rotY?, dance pose fields, cured (bool), worm (0..1), hide}.
 */
export class Horde {
  constructor(scene, n, place, seed = 1) {
    this.n = n; const r = rng(seed); this.base = [];
    const geo = { torso: roundedBox(0.72, 0.82, 0.4, 0.07), arm: roundedBox(0.26, 0.56, 0.3, 0.05), hand: roundedBox(0.25, 0.22, 0.27, 0.07), leg: roundedBox(0.3, 0.9, 0.34, 0.05), head: roundedBox(0.66, 0.62, 0.6, 0.12, 3), hair: roundedBox(0.7, 0.16, 0.64, 0.05), face: new THREE.PlaneGeometry(0.5, 0.5) };
    const im = (g, mat, k = n) => { const m = new THREE.InstancedMesh(g, mat, k); m.frustumCulled = false; scene.add(m); return m; };
    const white = () => toon("#ffffff", {});
    this.m = { torso: im(geo.torso, white()), armL: im(geo.arm, white()), armR: im(geo.arm, white()), handL: im(geo.hand, white()), handR: im(geo.hand, white()), legL: im(geo.leg, white()), legR: im(geo.leg, white()), head: im(geo.head, white()), hair: im(geo.hair, white()),
      faceZ: im(geo.face, new THREE.MeshBasicMaterial({ map: B.faceTex("zombie", "none"), transparent: true, alphaTest: 0.3 })),
      faceG: im(geo.face, new THREE.MeshBasicMaterial({ map: B.faceTex("zgroan", "none"), transparent: true, alphaTest: 0.3 })),
      faceH: im(geo.face, new THREE.MeshBasicMaterial({ map: B.faceTex("cheer", "none"), transparent: true, alphaTest: 0.3 })) };
    for (let i = 0; i < n; i++) {
      const p = place(i, r), b = { ...p, shirt: SHIRTS[(r() * SHIRTS.length) | 0], pants: PANTS[(r() * PANTS.length) | 0], skin: B.SKINS[(r() * 5) | 0], hairC: HAIRS[(r() * HAIRS.length) | 0], zs: ["#8fc26a", "#9ccf74", "#82b862"][(r() * 3) | 0], ph: r() * 6, groan: r() < 0.35, sc: 0.9 + r() * 0.2, cured: null };
      this.base.push(b);
      const c = new THREE.Color();
      for (const k of ["torso", "armL", "armR"]) this.m[k].setColorAt(i, c.set(b.shirt));
      for (const k of ["legL", "legR"]) this.m[k].setColorAt(i, c.set(b.pants));
      this.m.hair.setColorAt(i, c.set(b.hairC));
    }
    // template hierarchy for matrices
    const O = () => new THREE.Object3D();
    const t = (this.t = { root: O(), body: O(), head: O(), armL: O(), armR: O(), legL: O(), legR: O() });
    t.root.add(t.body); t.body.add(t.head, t.armL, t.armR, t.legL, t.legR);
    t.armL.position.set(-0.5, 0.74, 0); t.armR.position.set(0.5, 0.74, 0); t.legL.position.set(-0.17, 0, 0); t.legR.position.set(0.17, 0, 0); t.head.position.y = 0.88;
    this.parts = { torso: [t.body, V3(0, 0.42, 0)], armL: [t.armL, V3(0, -0.22, 0)], armR: [t.armR, V3(0, -0.22, 0)], handL: [t.armL, V3(0, -0.6, 0)], handR: [t.armR, V3(0, -0.6, 0)], legL: [t.legL, V3(0, -0.45, 0)], legR: [t.legR, V3(0, -0.45, 0)], head: [t.head, V3(0, 0.3, 0)], hair: [t.head, V3(0, 0.66, -0.01)], faceZ: [t.head, V3(0, 0.3, 0.302)], faceG: [t.head, V3(0, 0.3, 0.302)], faceH: [t.head, V3(0, 0.3, 0.302)] };
    this._m = new THREE.Matrix4(); this._z = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  update(t, fn) {
    const T = this.t, c = new THREE.Color();
    for (let i = 0; i < this.n; i++) {
      const b = this.base[i], p = fn(i, t, b) || {};
      if (p.hide) { for (const k in this.m) this.m[k].setMatrixAt(i, this._z); continue; }
      const cured = !!p.cured;
      if (b.cured !== cured) {
        b.cured = cured; const sk = cured ? b.skin : b.zs;
        for (const k of ["head", "handL", "handR"]) this.m[k].setColorAt(i, c.set(sk));
        for (const k of ["head", "handL", "handR"]) this.m[k].instanceColor.needsUpdate = true;
      }
      const pos = p.pos || V3(b.x, 0, b.z);
      T.root.position.copy(pos); T.root.rotation.set(0, p.rotY ?? b.rotY, 0); T.root.scale.setScalar(b.sc);
      const worm = p.worm || 0;
      T.body.position.set(0, 0.9 + (p.hop ?? 0) - worm * 0.62, 0); T.body.rotation.set((p.lean ?? 0) + worm * (P / 2 - 0.15 + 0.25 * Math.sin(t * 9 + b.ph)), 0, p.tilt ?? 0);
      const [hy, hp] = p.head || [0, 0]; T.head.rotation.set(hp, hy, p.headTilt ?? 0);
      const arm = (g, a, sx) => { const [f, o] = a || [0.05, 0.08]; g.rotation.set(-f, 0, sx * o); };
      arm(T.armL, p.l, -1); arm(T.armR, p.r, 1);
      T.legL.rotation.set(-(p.ll ?? 0), 0, 0); T.legR.rotation.set(-(p.rl ?? 0), 0, 0);
      T.root.updateMatrixWorld(true);
      const face = cured ? "faceH" : (p.face === "zgroan" || (b.groan && p.face !== "zombie")) ? "faceG" : "faceZ";
      for (const k in this.parts) {
        if (k.startsWith("face") && k !== face) { this.m[k].setMatrixAt(i, this._z); continue; }
        if (k === "hair" && !cured && b.ph > 3) { this.m[k].setMatrixAt(i, this._z); continue; }
        const [node, off] = this.parts[k];
        this._m.makeTranslation(off.x, off.y, off.z).premultiply(node.matrixWorld); this.m[k].setMatrixAt(i, this._m);
      }
    }
    for (const k in this.m) { this.m[k].instanceMatrix.needsUpdate = true; if (this.m[k].instanceColor) this.m[k].instanceColor.needsUpdate = true; }
  }
}
