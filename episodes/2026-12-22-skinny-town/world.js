// Skinny Town – "In this town, everyone is skinny. Except me." One ~55 s Short, pure function of t.
// Pretty look: soft materials, ambient occlusion, depth of field, bloom (lib3d/pretty.js); soft people (lib3d/soft.js).
import * as B from "./lib/blockworld.js";
import { buildSet, shadows } from "./lib/looks.js";
import { softify, pretty } from "./lib/pretty.js";
import { Bod, walk, jog } from "./lib/soft.js";
import { run2, sh, rw } from "./lib/fx.js";
import { WORDS } from "./lib/words.js";
const nrm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
function wt(w, nth = 1) { let k = 0; for (const x of WORDS) if (nrm(x[0]) === nrm(w) && ++k === nth) return x[1]; throw new Error("word not found: " + w + " #" + nth); }
function we(w, nth = 1) { let k = 0; for (const x of WORDS) if (nrm(x[0]) === nrm(w) && ++k === nth) return x[2]; throw new Error("word not found: " + w + " #" + nth); }
const { THREE, V3, seg, eio, eout, ein, eback, clamp, lerp, rng } = B;
const DUR = 47.5, PI = Math.PI;
const { renderer, cam } = B.createStage("world-canvas", { exposure: 1.0, tone: "aces" });
renderer.shadowMap.enabled = true;
const { scene, H } = buildSet();
const S = { town: scene };

// ---------------------------------------------------------------- key times (from the voice)
const T = {
  skinny: wt("skinny"), except: wt("Except"), me: wt("ME"), neighbor: wt("neighbor"), sideways: wt("sideways"), gone: wt("disappeared"),
  mom: wt("mom's"), jeans: wt("jeans"), wear: wt("wear"), sock: wt("sock"), teacher: wt("teacher"), lamp: wt("lamp"), completely: wt("Completely"),
  every: wt("Every"), jogging: wt("jogging"), h1: wt("Huss", 1), h2: wt("Huss", 2), h3: wt("Huss", 3), so: wt("So"), b1: wt("Huss", 4), b2: wt("Huss", 5), b3: wt("Huss", 6),
  made: wt("made"), mailbox: wt("mailbox"), then: wt("Then"), nap: wt("nap"), but: wt("But"), wind: wt("wind"), andThis: wt("And", 2), weighs: wt("Weighs"),
  momFlew: wt("Mom"), teachFlew: wt("teacher", 2), mailman: wt("mailman"), letters: wt("letters"), everyone: wt("Everyone", 2), exceptMe: wt("except", 2),
  grab: wt("Grab"), held: wt("held"), balloons: wt("balloons"), now: wt("Now"), windy: wt("windy"), hold: wt("hold"), andFirst: wt("And", 3), share: wt("share"), snacks: wt("snacks"),
};
const END_ME = we("ME"), END_NAP = we("nap"), END_SNACKS = we("snacks");

// ---------------------------------------------------------------- places
const HERO = V3(0, 0, 22);                    // hook + home street
const NB = V3(-1.45, 0, 22);                   // neighbour stands next to the hero
const MOM = V3(5.4, 0, 6), TEACH_LAMP = V3(-5.2, 0, -6);
const RUN0 = V3(1.5, 0, -18), MAILBOX = V3(1.5, 0, -22.5);   // the hero's jog: 4.5 m, then a nap
const WINDP = V3(0, 0, -40);                  // the storm scene
const OFF = V3(0, -80, 0);

// ---------------------------------------------------------------- cast (own designs)
const thin = (o) => new Bod(scene, { build: "thin", ...o });
const hero = new Bod(scene, { build: "fat", skin: "#f2c09a", shirt: "#ff8a3d", pants: "#2b3a66", shoes: "#ffffff", hair: "curly", hairColor: "#3a2414", hoodie: true });
const nb = thin({ skin: "#d39b6e", shirt: "#58d68d", pants: "#4b3a2a", hair: "short", hairColor: "#141010" });
const mom = thin({ skin: "#ffd9b8", shirt: "#ff7aa8", pants: "#5a4a8a", hair: "bob", hairColor: "#7a3e1f" });
const teacher = thin({ skin: "#a8714a", shirt: "#7c8b5a", pants: "#3b3b3b", hair: "bun", hairColor: "#1a1210", glasses: true });
const mailman = thin({ skin: "#f2c09a", shirt: "#3f6bd6", pants: "#2b3550", hair: "short", hairColor: "#6b3e1f", cap: "#3f6bd6" });
const SH_COL = ["#3fa7ff", "#ffd23f", "#e8505b", "#b388ff", "#58d68d", "#ff9f43", "#4dd0c8", "#f06292", "#9ccc65", "#ffb74d", "#7986cb", "#a1887f"];
const HAIRS = ["short", "bob", "spiky", "bun", "long", "short", "curly"];
const R = rng(12);
const town = SH_COL.map((c, i) => thin({ skin: B.SKINS[(i * 3) % 5], shirt: c, pants: ["#2b3550", "#3b3b3b", "#5a4a8a", "#264d3a"][i % 4], hair: HAIRS[i % HAIRS.length], hairColor: ["#141010", "#7a3e1f", "#d9a441", "#3a2414"][i % 4], scale: 0.95 + R() * 0.12 }));
const ALL = [hero, nb, mom, teacher, mailman, ...town];

// ---------------------------------------------------------------- props
const mat = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
function jeans() {   // a pair of very skinny jeans (mom holds them up)
  const g = new THREE.Group(), m = mat("#3d6fb6", 0.9);
  const w = new THREE.Mesh(B.roundedBox(0.34, 0.12, 0.12, 0.04), m); w.position.y = 0; g.add(w);
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 1.0, 4, 10), m); l.position.set(sx * 0.09, -0.58, 0); g.add(l); }
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat("#d8b04a", 0.3)); btn.position.set(0, 0, 0.065); g.add(btn);
  return g;
}
const momJeans = mom.hold("jeans", jeans(), 1); momJeans.position.set(0, 0.05, 0.12); momJeans.rotation.x = -PI / 2 + 0.2;
// the "sock": one jeans leg stretched over the hero's foot
const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.42, 18), mat("#3d6fb6", 0.9)); hero.legs[1].add(sock); sock.position.set(0, -0.55, 0.02); sock.visible = false;
const sockSeam = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), mat("#d8b04a", 0.4)); sockSeam.rotation.x = PI / 2; sockSeam.position.y = 0.2; sock.add(sockSeam);
// lamp post the teacher hides behind (wider than she is)
const lamp = new THREE.Group(); scene.add(lamp); lamp.position.copy(TEACH_LAMP);
B.mesh(new THREE.CylinderGeometry(0.29, 0.31, 4.2, 18), mat("#4a5263", 0.35), lamp, 0, 2.1, 0);
B.mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.35, 18), mat("#4a5263", 0.35), lamp, 0, 0.17, 0);
B.mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshStandardMaterial({ color: "#fff3c2", emissive: "#ffe9a8", emissiveIntensity: 1.6 }), lamp, 0, 4.35, 0);
// mailbox at the end of the hero's jog
const mbox = new THREE.Group(); scene.add(mbox); mbox.position.copy(MAILBOX);
B.mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), mat("#5b5b5b", 0.5), mbox, 0, 0.5, 0);
B.mesh(B.roundedBox(0.42, 0.42, 0.7, 0.18), mat("#2f6fd6", 0.45), mbox, 0, 1.15, 0);
const flag = B.mesh(new THREE.BoxGeometry(0.04, 0.3, 0.12), mat("#e8505b", 0.5), mbox, 0.24, 1.3, -0.1);
// snack bags for the ending
function chips(c) { const g = new THREE.Group(); const b = new THREE.Mesh(B.roundedBox(0.32, 0.42, 0.12, 0.05), mat(c, 0.35)); g.add(b); const lab = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), mat("#ffffff", 0.5)); lab.position.z = 0.065; g.add(lab); return g; }
town.slice(0, 4).forEach((c, k) => { const s = c.hold("chips", chips(["#ffd23f", "#e8505b", "#3fa7ff", "#58d68d"][k]), 1); s.position.set(0, -0.12, 0.1); });
const heroChips = hero.hold("chips", chips("#ffd23f"), 1); heroChips.position.set(0, -0.1, 0.18);
// strings for "like balloons"
const strings = town.map(() => { const g = new THREE.BufferGeometry().setFromPoints([V3(), V3()]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#f4f4f4" })); scene.add(l); l.visible = false; return l; });
// flying letters + leaves (instanced)
function flyers(n, geo, colors, seed) {
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), n); im.frustumCulled = false; scene.add(im); im.count = 0;
  const r = rng(seed), D = []; for (let i = 0; i < n; i++) { D.push([r(), r(), r(), r(), r()]); im.setColorAt(i, new THREE.Color(colors[i % colors.length])); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(1, 1, 1), p = V3();
  return (t, t0, c, spread = 6, speed = 9) => {
    const u = t - t0; if (u < 0) { im.count = 0; return; }
    for (let i = 0; i < n; i++) {
      const d = D[i], k = (u * speed * (0.6 + d[3]) + d[0] * 40) % 40 - 14;
      p.set(c.x + k, c.y + d[1] * spread + Math.sin(u * 3 + d[2] * 9) * 0.8, c.z + (d[2] - 0.5) * spread * 1.5);
      e.set(u * 6 * d[3] + d[4] * 9, u * 5 * d[4], u * 7 * d[2]); q.setFromEuler(e); M.compose(p, q, s); im.setMatrixAt(i, M);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true;
  };
}
const leaves = flyers(140, new THREE.PlaneGeometry(0.22, 0.14), ["#7bd44a", "#4fc35a", "#e2b33c", "#e07a3c"], 3);
const letters = flyers(40, new THREE.PlaneGeometry(0.34, 0.22), ["#ffffff", "#f6f1e3", "#ffe9a8"], 8);
// comic text bursts ("HUSS!")
const huss = [0, 1, 2].map(() => B.marker(scene, "HUSS!", { color: "#ffd23f", size: 2.2 }));
for (const h of huss) h.material.map = B.canvasTex(512, 256, (g) => { g.font = "900 170px Inter, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 26; g.strokeStyle = "#151515"; g.strokeText("HUSS!", 256, 136); g.fillStyle = "#ffd23f"; g.fillText("HUSS!", 256, 136); });
for (const h of huss) h.scale.set(3, 1.5, 1);
const zz = B.marker(scene, "Z", { color: "#ffffff", size: 0.5 });
const poof = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, roughness: 1 })); scene.add(poof); poof.visible = false;
scene.traverse((o) => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 1.4 && o.geometry.parameters.height > 50) o.visible = false; });   // no red carpet in this town
for (const g of [H.stage, H.school, H.breakfast]) if (g) g.visible = false;
softify(scene);
shadows(scene);

// ---------------------------------------------------------------- pose
const put = (ch, pos, rotY, p = {}) => { ch.root.visible = true; ch.set({ pos, rotY, ...p }); };
const hide = (ch) => { ch.set({ pos: OFF }); ch.root.visible = false; };
const between = (t, a, b) => t >= a && t < b;
const breathe = (t, ph = 0) => ({ bob: Math.abs(Math.sin(t * 2 + ph)) * 0.5, head: [0.12 * Math.sin(t * 1.3 + ph), 0] });
const heroIdle = (t) => ({ ...breathe(t), jiggle: Math.sin(t * 6) * 0.4 });
// town folk positions on the street (hook: strolling)
const STROLL = town.map((_, i) => ({ x: (i % 2 ? 1 : -1) * (2.5 + (i % 4) * 1.4), z: 30 - i * 3.2, dir: i % 3 === 0 ? -1 : 1, ph: i * 1.7 }));
const floatPos = (k, t, c, rise) => { const a = k * 2.4; return V3(c.x + Math.cos(a) * (2.2 + (k % 3) * 0.9), c.y + rise + (k % 4) * 0.8 + Math.sin(t * 2 + k) * 0.25, c.z + Math.sin(a) * 1.8); };

function pose(t) {
  H.town.tick(t * (t >= T.but && t < T.now ? 4 : 1)); if (H.clouds) H.clouds(t * (t >= T.but && t < T.now ? 6 : 1));
  for (const [f, k] of H.flags) f.rotation.z = Math.sin(t * (t >= T.but && t < T.now ? 9 : 2.2) + k) * (t >= T.but && t < T.now ? 0.6 : 0.2);
  for (const ch of ALL) hide(ch);
  for (const h of huss) h.visible = false; zz.visible = false; poof.visible = false; sock.visible = false;
  for (const l of strings) l.visible = false;
  leaves(t, t >= T.but && t < T.now ? T.but : 1e9, V3(0, 0.5, WINDP.z), 7, 11);
  letters(t, t >= T.mailman && t < T.now ? T.mailman : 1e9, V3(0, 3, WINDP.z), 5, 8);
  flag.rotation.z = t >= T.mailbox ? -1.2 : 0;

  // ---------------- hook: the skinny town strolls, the hero stands in the middle
  if (t < T.mom) {
    town.forEach((ch, i) => {
      const s = STROLL[i], z = s.z + s.dir * ((t * 1.1 + s.ph) % 14 - 7);
      const look = between(t, T.except + 0.1, T.neighbor) ? { face: "shock", head: [0, 0] } : { face: "neutral" };
      if (t >= T.neighbor && z > 12) { hide(ch); return; }
      const turn = between(t, T.except + 0.1, T.neighbor) ? Math.atan2(HERO.x - s.x, HERO.z - z) : s.dir > 0 ? 0 : PI;
      put(ch, V3(s.x, 0, z), turn, between(t, T.except + 0.1, T.neighbor) ? { ...breathe(t, i), ...look } : { ...walk(t + s.ph, 0.8, 0.5), ...look });
    });
    let p = { ...heroIdle(t), face: "neutral" };
    if (t >= T.except) { const u = seg(t, T.except, T.me); p = { ...heroIdle(t), face: t >= T.me ? "laugh" : "smug", l: [0.2, lerp(0.3, 0.9, u)], r: [0.2, lerp(0.3, 0.9, u)], hop: t >= T.me ? 0.1 * Math.abs(Math.sin((t - T.me) * 9)) * (1 - seg(t, T.me, T.me + 0.8)) : 0, jiggle: t >= T.me ? Math.sin((t - T.me) * 18) * (1 - seg(t, T.me, T.me + 1)) * 1.5 : 0 }; }
    if (t >= T.neighbor) p = { ...heroIdle(t), face: t >= T.gone ? "shock" : "neutral", head: [-0.6, 0], l: [0.2, 0.3], r: [0.2, 0.3] };
    put(hero, HERO, 0, p);
  }
  // neighbour turns sideways and is gone
  if (between(t, T.neighbor, T.mom)) {
    const u = eio(seg(t, T.sideways, T.sideways + 0.5)), g = seg(t, T.gone, T.gone + 0.35);
    put(nb, NB, lerp(0, PI / 2, u), { ...breathe(t), face: t >= T.sideways ? "smug" : "neutral" });
    nb.root.scale.set(1, 1, Math.max(0.02, 1 - g)); nb.root.visible = g < 1;
    if (between(t, T.gone, T.gone + 0.6)) { poof.visible = true; const v = seg(t, T.gone, T.gone + 0.6); poof.position.copy(NB).add(V3(0, 1.6, 0)); poof.scale.setScalar(0.4 + v * 1.4); poof.material.opacity = 1 - v; }
  } else nb.root.scale.set(1, 1, 1);
  // ---------------- mom's jeans -> hero's sock
  if (between(t, T.mom, T.teacher)) {
    put(mom, MOM, -0.45, { ...breathe(t), face: "happy", r: [1.35, 0.55], show: { jeans: true }, head: [0.3, 0] });
    put(hero, MOM.clone().add(V3(-1.7, 0, 0.3)), 0.45, t < T.wear ? { ...heroIdle(t), face: "worried", head: [0.4, 0] } : { ...heroIdle(t), face: t >= T.sock ? "proud" : "smug", rl: 0.9, lean: -0.15, l: [0.3, 0.7], r: [0.3, 0.7] });
    sock.visible = t >= T.wear;
  }
  // ---------------- teacher hides behind the lamp post
  if (between(t, T.teacher, T.every)) {
    const peek = seg(t, T.completely + 0.25, T.completely + 0.55);
    put(teacher, TEACH_LAMP.clone().add(V3(lerp(0, 0.4, eout(peek)), 0, -0.32)), 0, { face: peek > 0 ? "happy" : "neutral", tilt: lerp(0, -0.38, eout(peek)), head: [0, 0], l: [0.05, 0.05], r: [0.05, 0.05] });
    put(hero, TEACH_LAMP.clone().add(V3(2.6, 0, 1.6)), -0.9, { ...heroIdle(t), face: peek > 0 ? "shock" : "annoyed", head: [0.1 * Math.sin(t * 3), 0] });
  }
  // ---------------- the whole town jogs: HUSS! HUSS! HUSS!
  if (between(t, T.every, T.so)) {
    town.forEach((ch, i) => { const z = 20 - ((t - T.every) * 4.2) - (i >> 1) * 1.6, x = (i % 2 ? 0.8 : -0.8); put(ch, V3(x, 0, z), PI, { ...jog(t, i * 0.7), face: t >= T.h1 ? "determined" : "happy" }); });
    put(hero, V3(4.2, 0, 4), -PI / 2 + 0.3, { ...heroIdle(t), face: t >= T.h1 ? "shock" : "neutral", r: [0.9, 0.2], show: { chips: true } });
    [T.h1, T.h2, T.h3].forEach((h0, k) => { const u = seg(t, h0, h0 + 0.5); if (t >= h0 && t < h0 + 0.5) { const s = huss[k]; s.visible = true; s.position.set([-2, 2, 0][k], 3.4 + k * 0.4, 20 - (t - T.every) * 4.2 - 3); s.scale.set(3 * eback(seg(t, h0, h0 + 0.15)), 1.5 * eback(seg(t, h0, h0 + 0.15)), 1); s.material.opacity = 1 - seg(u, 0.6, 1); } });
  }
  // ---------------- the hero tries: huss... huss... huss... -> mailbox -> nap
  if (between(t, T.so, T.but)) {
    const run = seg(t, T.b1 - 0.1, T.mailbox);
    const pos = RUN0.clone().lerp(MAILBOX.clone().add(V3(0.9, 0, 0.6)), run);
    let p = { ...jog(t, 0, 0.5), hop: Math.abs(Math.sin(t * 6)) * 0.05, lean: 0.25, face: "worried", sweat: t, jiggle: Math.sin(t * 12) * 1.2, head: [0, -0.15] };
    if (t < T.b1 - 0.1) p = { ...heroIdle(t), face: "determined", l: [0.4, 0.5], r: [0.4, 0.5] };
    if (t >= T.mailbox) p = { face: "sad", sweat: t, l: [0.6, 0.3], r: [1.4, 0.1], lean: 0.35, head: [0, 0.25] };
    if (t >= T.then) { const u = eout(seg(t, T.then, T.then + 0.6)); p = { face: u > 0.8 ? "sleep" : "sad", sweat: t * 0.3, rz: -PI / 2 * u, l: [2.9, 0.3], r: [0.2, 0.3], jiggle: Math.sin(t * 2.5) * 0.8 }; }
    put(hero, t >= T.then ? MAILBOX.clone().add(V3(0.7, 0.6 * eout(seg(t, T.then, T.then + 0.6)), 0.8)) : pos, t >= T.then ? 0 : PI, p);
    if (t >= T.nap) { zz.visible = true; const u = (t * 0.8) % 1; zz.position.copy(MAILBOX).add(V3(3.1 + u * 0.3, 1.5 + u * 0.9, 0.9)); zz.scale.setScalar(0.3 + u * 0.4); }
  }
  // ---------------- the big wind: everyone flies away, except me
  if (between(t, T.but, T.now)) {
    const C = WINDP;
    town.forEach((ch, i) => {
      const lift = seg(t, T.andThis + i * 0.12, T.andThis + i * 0.12 + 1.2);
      const base = V3(-6 + (i % 6) * 2.4, 0, C.z - 2 - (i >> 1) * 1.1);
      let pos = base.clone().add(V3(lift * lift * 9, lift * 5, 0)), p = { face: lift > 0 ? "shock" : "worried", lean: -0.3 * (1 - lift), tilt: lift * 1.4, l: [2.6, 0.6], r: [2.6, 0.6], ll: Math.sin(t * 9 + i) * 0.6 * lift, rl: -Math.sin(t * 9 + i) * 0.6 * lift };
      if (t >= T.grab) { const g = eio(seg(t, T.grab + 0.2 + i * 0.05, T.held)); pos = pos.lerp(floatPos(i, t, C.clone().add(V3(0, 2.6, 0)), 1.2), g); p = { ...p, face: g > 0.5 ? "happy" : "shock", tilt: lerp(1.4, 0.3 * Math.sin(t * 2 + i), g), r: [lerp(2.6, 3.1, g), 0.1] }; }
      put(ch, pos, PI / 2 * (1 - (t >= T.grab ? 1 : 0)), p);
      ch.root.rotation.z = (t >= T.grab ? 0.25 * Math.sin(t * 2 + i) : -lift * 0.9);
    });
    const who = [[mom, T.momFlew], [teacher, T.teachFlew], [mailman, T.mailman]];
    who.forEach(([ch, t0], k) => {
      if (t < t0 - 0.05 || t > T.everyone) return;
      const u = t - t0;
      put(ch, V3(-3 + u * 4.5 + k, 1.2 + u * 2.2 + Math.sin(u * 4) * 0.3, C.z + 1 - k * 0.7), PI / 2, { face: "shock", rz: -0.9 - u * 0.4, l: [2.7, 0.8], r: [2.7, 0.8], ll: Math.sin(t * 10) * 0.7, rl: -Math.sin(t * 10) * 0.7 });
    });
    let p = { face: "determined", lean: -0.08, l: [0.3, 0.6], r: [0.3, 0.6], head: [0, -0.1], jiggle: Math.sin(t * 20) * 0.5 };
    if (t >= T.everyone) p = { ...p, face: "smug", head: [0.25 * Math.sin(t * 2), 0] };
    if (t >= T.grab) { const u = eback(seg(t, T.grab, T.grab + 0.25)); p = { face: t < T.held ? "scream" : "proud", r: [lerp(0.3, 3.0, u), 0.15], l: [0.3, 0.7], lean: -0.05, jiggle: Math.sin(t * 14) * 0.6 }; }
    put(hero, C.clone().add(V3(0, 0, 1)), 0, p);
    if (t >= T.held) {
      const hw = hero.handWorld(1);
      town.forEach((ch, i) => { const l = strings[i]; l.visible = true; const a = l.geometry.attributes.position; const h = ch.handWorld(1); a.setXYZ(0, hw.x, hw.y, hw.z); a.setXYZ(1, h.x, h.y, h.z); a.needsUpdate = true; });
    }
  }
  // ---------------- now: on windy days they hold on to me; and they share their snacks
  if (t >= T.now) {
    const C = HERO.clone().add(V3(0, 0, -4));
    const calm = t >= T.andFirst;
    town.forEach((ch, i) => {
      if (i > 7) return;
      const a = -1.9 + i * (3.8 / 7), d = 1.7 + (i % 2) * 0.8, pos = C.clone().add(V3(Math.sin(a) * d, 0, -Math.cos(a) * d));
      const face = Math.atan2(C.x - pos.x, C.z - pos.z);
      if (!calm) put(ch, pos, face, { face: "happy", lean: 0.35, tilt: 0.12 * Math.sin(t * 7 + i), r: [1.6, 0.0], l: [1.6, 0.0], head: [0, -0.1], ll: 0.25 * Math.sin(t * 9 + i) });   // they cling to me in the breeze
      else put(ch, pos, face, { ...breathe(t, i), face: "happy", r: i < 4 ? [1.5, 0.05] : [0.1, 0.1], show: { chips: i < 4 } });
    });
    let p = { ...heroIdle(t), face: "happy", l: [0.2, 0.5], r: [0.2, 0.5] };
    if (calm) p = { ...heroIdle(t), face: t >= T.snacks ? "laugh" : "shock", r: [lerp(0.2, 1.6, seg(t, T.snacks, T.snacks + 0.3)), 0.1], show: { chips: t >= T.snacks }, jiggle: t >= T.snacks ? Math.sin(t * 10) : 0, hop: t >= T.snacks + 0.3 ? 0.08 * Math.abs(Math.sin(t * 8)) : 0 };
    put(hero, C, 0, p);
  }
}
function aimSun(t) {
  if (t < T.mom) return H.aim(0, 22);
  if (t < T.teacher) return H.aim(MOM.x, MOM.z);
  if (t < T.every) return H.aim(TEACH_LAMP.x, TEACH_LAMP.z);
  if (t < T.so) return H.aim(0, 8);
  if (t < T.but) return H.aim(MAILBOX.x, MAILBOX.z);
  if (t < T.now) return H.aim(WINDP.x, WINDP.z);
  return H.aim(0, 18);
}
const pose2 = (t) => { aimSun(t); pose(t); };

// ---------------------------------------------------------------- camera
const hh = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy - 0.1, 0));
const body = (ch, dy = 1.1) => () => ch.root.position.clone().add(V3(0, dy * ch.o.scale, 0));
const SH = [
  rw(0.0, "town", V3(4, 10, 40), V3(0.8, 2.3, 26.6), V3(0, 1, 20), () => hero.headWorld().add(V3(0, -0.3, 0)), { fov: 46, punch: 0.2 }),   // swoop down the street to the hero
  sh(T.except, "town", body(hero, 1.15), 0.1, 3.6, 0.2, { whip: 1, dd: -0.8, fov: 40, punch: 0.25 }),
  sh(T.me, "town", hh(hero), 0.0, 3.2, 0.05, { dd: -0.4, fov: 36, punch: 0.3 }),
  sh(T.neighbor, "town", V3(-0.6, 1.3, 22), 0.0, 7.6, 0.5, { whip: -1, dd: -0.8, fov: 40 }),
  sh(T.gone, "town", V3(-0.7, 1.4, 22), 0.0, 6.8, 0.3, { dd: -0.4, fov: 38, punch: 0.25 }),
  sh(T.mom, "town", V3(4.55, 1.5, 6.15), 0.0, 8.0, 0.4, { whip: 1, dd: -0.8, fov: 40 }),
  sh(T.wear, "town", () => hero.root.position.clone().add(V3(0.2, 1.0, 0.3)), 0.6, 4.6, 0.2, { whip: -1, dd: -0.4, fov: 40 }),   // the sock
  sh(T.sock + 0.4, "town", hh(hero), 0.6, 2.4, 0.05, { fov: 36 }),
  sh(T.teacher, "town", V3(-5.2, 2.0, -6), 0.0, 9.0, 0.1, { whip: 1, dd: -1.0, fov: 40 }),
  sh(T.completely, "town", V3(-4.9, 2.3, -6.3), 0.0, 6.0, 0.1, { dd: -0.6, fov: 38, punch: 0.2 }),
  rw(T.every, "town", V3(-3.5, 1.3, -6), V3(-2.6, 1.6, 0), V3(0, 1.6, 12), V3(0, 1.6, 4), { fov: 44 }),            // joggers come at us
  sh(T.h1, "town", () => town[0].headWorld(), PI + 0.35, 2.6, 0.0, { whip: 1, fov: 38, punch: 0.3 }),
  sh(T.h2, "town", () => town[3].headWorld(), PI - 0.35, 2.6, 0.0, { fov: 38, punch: 0.3 }),
  sh(T.h3, "town", () => V3(0, 1.8, 20 - (T.h3 - T.every) * 4.2 - 4), PI, 6.5, 0.5, { fov: 44, punch: 0.3 }),
  sh(T.so, "town", hh(hero), PI - 0.3, 2.6, 0.0, { whip: -1, dd: -0.3, fov: 38 }),
  sh(T.b1 - 0.1, "town", body(hero, 1.0), PI - 0.5, 5.2, 0.5, { dd: -0.4, dyaw: 0.3, fov: 40 }),
  sh(T.made, "town", () => MAILBOX.clone().add(V3(0.5, 1.1, 0.3)), PI - 0.9, 4.0, 0.6, { whip: 1, fov: 40 }),
  sh(T.then, "town", () => MAILBOX.clone().add(V3(1.9, 0.7, 0.8)), 0.05, 7.0, 1.0, { dd: -0.8, fov: 40 }),
  rw(T.but, "town", V3(0, 4, WINDP.z + 14), V3(0, 2.2, WINDP.z + 9), V3(0, 3, WINDP.z - 10), V3(0, 2, WINDP.z), { fov: 46, punch: 0.2 }),
  sh(T.weighs, "town", V3(-1, 1.8, WINDP.z - 3), 0.2, 8.5, 1.0, { whip: -1, dd: -1.2, fov: 44 }),
  sh(T.momFlew, "town", () => mom.headWorld(), 0.3, 5.2, 0.2, { fov: 42 }),
  sh(T.teachFlew, "town", () => teacher.headWorld(), 0.3, 5.2, 0.2, { fov: 42 }),
  sh(T.mailman, "town", () => mailman.headWorld(), 0.5, 4.2, 0.2, { whip: 1, fov: 44 }),
  rw(T.everyone, "town", V3(0, 0.6, WINDP.z + 8), V3(0, 0.8, WINDP.z + 6.5), V3(0, 3.4, WINDP.z - 2), V3(0, 3, WINDP.z - 1), { fov: 48 }),   // low hero shot, people fly overhead
  sh(T.grab, "town", hh(hero), 0.1, 2.5, 0.1, { whip: 1, fov: 36, punch: 0.35 }),
  rw(T.held, "town", V3(0, 1.0, WINDP.z + 9.5), V3(0, 2.0, WINDP.z + 11.5), V3(0, 3.2, WINDP.z), V3(0, 3.6, WINDP.z), { fov: 46 }),
  sh(T.now, "town", body(hero, 1.5), 0.2, 7.5, 1.0, { whip: -1, dd: -1, dyaw: 0.3, fov: 44 }),
  sh(T.andFirst, "town", body(hero, 1.4), -0.15, 6.5, 0.8, { dd: -0.8, fov: 42 }),
  sh(T.snacks, "town", hh(hero), 0.05, 2.5, 0.05, { dd: -0.3, fov: 36, punch: 0.25 }),
];

// ---------------------------------------------------------------- look
const F = (t, at, len = 0.18, a = 1) => (t >= at && t < at + len ? a * (1 - (t - at) / len) : 0);
function look(t) {
  const Lk = { vig: 0.32 };
  if (between(t, T.then, T.but)) { Lk.tint = "#ffd9a0"; Lk.tintA = 0.1; }
  if (between(t, T.but, T.now)) { Lk.tint = "#22304a"; Lk.tintA = 0.3; Lk.vig = 0.6; }
  const fl = Math.max(F(t, 0, 0.2, 0.7), F(t, T.me, 0.18, 0.7), F(t, T.gone, 0.15, 0.5), F(t, T.h1, 0.12, 0.5), F(t, T.h2, 0.12, 0.5), F(t, T.h3, 0.12, 0.6), F(t, T.grab, 0.2, 0.7), F(t, T.snacks, 0.3, 0.4));
  if (fl) { Lk.flash = fl; Lk.flashColor = "#ffffff"; }
  Lk.lines = Math.max(F(t, T.me, 0.7, 0.7), F(t, T.h1, 0.4, 0.5), F(t, T.h2, 0.4, 0.5), F(t, T.h3, 0.5, 0.6), F(t, T.grab, 0.8, 0.8), F(t, T.wind, 0.9, 0.5));
  Lk.shake = Math.max(F(t, 0, 0.4, 0.15), F(t, T.me, 0.35, 0.1), F(t, T.h1, 0.2, 0.07), F(t, T.h2, 0.2, 0.07), F(t, T.h3, 0.25, 0.09), between(t, T.wind, T.grab) ? 0.025 : 0, F(t, T.grab, 0.4, 0.1));
  return Lk;
}
const post = pretty(renderer, { bloom: 0.25 });
run2({ renderer, cam, S, SH, DUR, pose: pose2, look, post: (sc, c, tg) => post(sc, c, tg) });
