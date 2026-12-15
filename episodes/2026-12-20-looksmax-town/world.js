// Looksmaxx Town – one ~53 s Short. Pure function of t. Everyone mews (finger to lips, trace the jaw, chin up)
// whenever the looksmaxxers are mentioned; the mewing music sits in those beats (sfx.py).
import * as B from "./lib/blockworld.js";
import { buildSet, Looker, Crowd, sandwich, whistle, mailbag, shadows } from "./lib/looks.js";
import { run2, sh, rw } from "./lib/fx.js";
import { WORDS } from "./lib/words.js";
const nrm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
function wt(w, nth = 1) { let k = 0; for (const x of WORDS) if (nrm(x[0]) === nrm(w) && ++k === nth) return x[1]; throw new Error("word not found: " + w + " #" + nth); }
function we(w, nth = 1) { let k = 0; for (const x of WORDS) if (nrm(x[0]) === nrm(w) && ++k === nth) return x[2]; throw new Error("word not found: " + w + " #" + nth); }
const { THREE, V3, seg, eio, eout, ein, eback, clamp, lerp } = B;
const DUR = 57.0, PI = Math.PI;
const { renderer, cam } = B.createStage("world-canvas", { exposure: 1.0, tone: "neutral" });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const { scene, H } = buildSet();
const S = { town: scene };

// ---------------------------------------------------------------- key times (from the voice)
const T = {
  looks: wt("looksmaxxing"), except: wt("Except"), nobody: wt("Nobody"), they: wt("They"), this: wt("this", 2), mom: wt("My"), momMew: wt("Mewing"),
  teacher: wt("My", 2), teachMew: wt("Mewing", 2), even: wt("Even"), mailman: wt("mailman"), breakfast: wt("They", 2), sleep: wt("They", 3),
  started: wt("It"), jawline: wt("Jawline"), chin: wt("Chin"), tongue: wt("Tongue"), never: wt("Never"), andWhole: wt("And"), listened: wt("listened"),
  you: wt("You"), why: wt("Why"), because: wt("Because"), eating: wt("eating"), sandwich: wt("sandwich"), aSand: wt("A", 2), ruin: wt("ruin"),
  so: wt("So"), mogoff: wt("mog-off"), front: wt("front") - 0.12, he: wt("He", 2), chinB: wt("chin", 2), bigger: wt("bigger"), andI: wt("And", 2), smiled: wt("smiled"),
  then: wt("Then"), smiledBack: wt("They", 4), no: wt("No"), tongueUp: wt("Tongue", 2), tongueUp2: wt("Tongue", 3), late: wt("Too"), now: wt("Now"), well: wt("Well"), almost: wt("almost"),
};
const END_LOOKS = we("looksmaxxing"), END_THIS = we("this", 2), END_LISTEN = we("listened"), END_FRONT = we("everyone", 2);
// crowd mewing windows (the music plays here)
const MEWS = [[END_LOOKS + 0.02, T.except], [END_THIS - 0.05, T.mom], [END_LISTEN - 0.1, T.you], [END_FRONT - 0.05, T.he]];
const mewAt = (t) => { for (const [a, b] of MEWS) if (t >= a && t < b + 0.35) return t - a; return -1; };
const SMILE0 = T.then + 0.35;

// ---------------------------------------------------------------- places
const HERO_P = V3(0, 0, -85.5);
const XP = [V3(-2.3, 0, -87.3), V3(2.4, 0, -87.2), V3(-4.7, 0, -87.8), V3(4.8, 0, -87.6), V3(-1.1, 0, -89.3), V3(1.3, 0, -89.4)];
const ST_COACH = V3(1.0, 1.3, -121), ST_HERO = V3(-1.0, 1.3, -121), ST_C = V3(0, 1.3, -121);
const NB = [V3(-1.9, 0, 16), V3(0.1, 0, 16)], MOM = V3(-9.8, 0, 7), TEACH = V3(9.2, 0, -22.0), MAIL = V3(8.0, 0, -41.2);
const DAD = V3(-10.2, 0, -11.9), KID = V3(-8.95, 0, -11.9), SLEEP = V3(200, 0, 0.2), LAST = V3(-10.0, 0, 31.4);
const OFF = V3(0, -60, 0);

// ---------------------------------------------------------------- cast (own designs)
const L = (o) => new Looker(scene, o);
const hero = L({ skin: "#f2c09a", shirt: "#e9eef8", pants: "#1f2a44", shoes: "#c98a3a", hair: "spiky", hairColor: "#5a3418", jaw: 0, scale: 1.05, hoodie: true });
hero.hold("sandwich", sandwich(), -1);
const coach = L({ skin: "#e0a47a", shirt: "#151515", pants: "#c2453a", shoes: "#ffffff", hair: "short", hairColor: "#141010", jaw: 1.4, scale: 1.25, emblem: "M", emblemColor: "#ffd23f" });
B.box(coach.head, 0.7, 0.1, 0.64, "#ff3d6e", 0, 0.52, 0);                          // headband
const wh = whistle(); coach.body.add(wh); wh.position.set(0, 0.62, 0.21); wh.rotation.z = PI;
const mom = L({ skin: "#ffd9b8", shirt: "#ff7aa8", pants: "#4b3a6a", hair: "bob", hairColor: "#7a3e1f", jaw: 0.8 });
const teacher = L({ skin: "#d39b6e", shirt: "#7c8b5a", pants: "#3b3b3b", hair: "bald", glasses: true, jaw: 1.0 });
const mailman = L({ skin: "#a8714a", shirt: "#3f6bd6", pants: "#2b3550", hair: "short", hairColor: "#141010", hat: "cap", hatColor: "#3f6bd6", jaw: 1.1 });
mailman.body.add(Object.assign(mailbag(), {})); mailman.body.children.at(-1).position.set(0.42, 0.2, 0.12);
const nb1 = L({ skin: "#ffd9b8", shirt: "#58d68d", pants: "#6a4b3a", hair: "bun", hairColor: "#d9a441", jaw: 0.9 });
const nb2 = L({ skin: "#7a4f33", shirt: "#ffd23f", pants: "#2b3550", hair: "short", hairColor: "#141010", jaw: 1.1 });
const dad = L({ skin: "#f2c09a", shirt: "#3fa7ff", pants: "#3a3550", hair: "sides", hairColor: "#6b3e1f", jaw: 1.0 });
const kid = L({ skin: "#f2c09a", shirt: "#b388ff", pants: "#262a40", hair: "spiky", hairColor: "#6b3e1f", jaw: 0.7, scale: 0.7 });
const sleeper = L({ skin: "#d39b6e", shirt: "#e9e3d8", pants: "#5a6b8a", hair: "short", hairColor: "#2a1a10", jaw: 1.0 });
const last = L({ skin: "#ffd9b8", shirt: "#8a6bd6", pants: "#2b2b3b", hair: "spiky", hairColor: "#d24a2a", jaw: 1.2, scale: 0.9 });
const XS = [["#3fa7ff", "short"], ["#ffd23f", "bob"], ["#e8505b", "spiky"], ["#b388ff", "bun"], ["#58d68d", "short"], ["#ff5f6d", "long"]];
const X = XS.map((s, i) => L({ hoodie: i % 2 === 0, skin: B.SKINS[(i * 2) % 5], shirt: s[0], pants: "#2b3550", hair: s[1], hairColor: ["#2a1a10", "#7a3e1f", "#d9a441", "#141010"][i % 4], jaw: 1.0 + (i % 3) * 0.15 }));
const ALL = [hero, coach, mom, teacher, mailman, nb1, nb2, dad, kid, sleeper, last, ...X];

// ---------------------------------------------------------------- crowd in the plaza
const CN = 420;
const crowd = new Crowd(scene, CN, (i, r) => {
  let x, z;
  for (;;) { x = -30 + r() * 60; z = -114 + r() * 26.5; if (Math.hypot(x - HERO_P.x, z - HERO_P.z) > 3 && !XP.some((p) => Math.hypot(p.x - x, p.z - z) < 1.1)) break; }
  return { x, z };
}, 5);
shadows(scene);
const smileAt = (b) => SMILE0 + Math.abs(b.z - (-118)) * 0.035 + Math.abs(b.x) * 0.012;
const angLerp = (a, b, u) => { let d = ((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI; return a + d * u; };
const lookYaw = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function crowdRot(t, b) {
  if (t < T.started) return 0;
  if (t >= T.why - 0.1 && t < T.so) { const u = eio(seg(t, T.why - 0.1 + b.lag * 2, T.why + 0.35 + b.lag * 2)); return angLerp(PI, lookYaw(b.x, b.z, HERO_P.x, HERO_P.z), u); }
  return PI;
}
function crowdPose(i, t, b) {
  const rotY = crowdRot(t, b), pos = V3(b.x, 0, b.z), k = Math.sin(t * 2 + b.ph);
  if (t >= T.now) { const x = Math.sin(PI * (t - T.now) * 2.2 + b.ph); return { pos, rotY, face: Math.floor(t * 2 + b.ph) % 2 ? "cheer" : "happy", l: [2.5 + 0.5 * x, 0.6], r: [2.5 - 0.5 * x, 0.6], hop: 0.25 * Math.abs(x), tilt: 0.1 * x, jaw: 0.7 }; }
  if (t >= smileAt(b)) { const u = seg(t, smileAt(b), smileAt(b) + 0.3); return { pos, rotY, face: "happy", head: [0, -0.05], hop: 0.08 * Math.sin(u * PI), jaw: lerp(1, 0.8, u) }; }
  const m = mewAt(t);
  if (m >= 0) return { pos, rotY, mew: m };
  let face = "mog", head = [0.08 * k, -0.12];
  if (t >= T.because + 0.6 && t < T.so) face = "shock";
  if (t >= T.you - 0.05 && t < T.why + 0.3) face = "shock";
  return { pos, rotY, face, head, bob: k };
}

// ---------------------------------------------------------------- effects
const conf = B.confetti(scene, { n: 260, seed: 9 }), conf2 = B.confetti(scene, { n: 220, seed: 12 });
const spark = B.marker(scene, "✦", { color: "#fff3b0", size: 0.5 }), heart = B.marker(scene, "♥", { color: "#ff5f8a", size: 0.5 });
const bite = B.marker(scene, "!", { color: "#ffd23f", size: 0.6 });

// ---------------------------------------------------------------- helpers
const put = (ch, pos, rotY, p = {}) => { ch.root.visible = true; ch.set({ pos, rotY, ...p }); ch.root.rotation.x = 0; ch.root.rotation.z = 0; };
const hide = (ch) => { ch.set({ pos: OFF }); ch.root.visible = false; ch.glint.visible = false; };
const idle = (t, ph = 0) => ({ face: "mog", head: [0.1 * Math.sin(t * 1.7 + ph), -0.12], bob: Math.abs(Math.sin(t * 2 + ph)) });
const between = (t, a, b) => t >= a && t < b;

function pose(t) {
  H.town.tick(t); if (H.clouds) H.clouds(t);
  aimSun(t);
  for (const [f, k] of H.flags) f.rotation.z = Math.sin(t * 2.2 + k) * 0.2;
  crowd.update(t, crowdPose);
  for (const ch of ALL) hide(ch);
  spark.visible = heart.visible = bite.visible = false; H.zz.visible = false;

  // ---------------- plaza: hook (hero + front row facing the camera)
  if (t < T.nobody || between(t, END_THIS - 0.05, T.mom) || between(t, T.started, T.so)) {
    const plazaTurn = t >= T.started;
    X.forEach((ch, k) => {
      const m = mewAt(t), sm = t >= SMILE0 + 0.1 * k;
      let rot = plazaTurn ? PI : 0;
      if (between(t, T.why - 0.1, T.so)) rot = angLerp(PI, lookYaw(XP[k].x, XP[k].z, HERO_P.x, HERO_P.z), eio(seg(t, T.why - 0.1, T.why + 0.3)));
      if (m >= 0) put(ch, XP[k], rot, { mew: m - k * 0.04, ph: k });
      else put(ch, XP[k], rot, { ...idle(t, k), face: between(t, T.because + 0.6, T.so) || between(t, T.you, T.why + 0.3) ? "shock" : "mog" });
    });
  }
  if (t < T.nobody) {
    let p = { face: "neutral", l: [0.9, 0.15], show: { sandwich: true }, head: [0.15 * Math.sin(t * 1.5), 0] };
    if (t >= END_LOOKS) p = { face: "shock", l: [0.9, 0.15], show: { sandwich: true }, head: [-0.5 + 0.1 * Math.sin(t * 3), 0.05] };   // looks around at the mewing
    if (t >= T.except) { const u = seg(t, T.except + 0.25, T.except + 0.5); p = { face: u > 0 ? "laugh" : "smug", l: [lerp(0.9, 2.5, eout(u)), lerp(0.15, 0.55, u)], r: [0.4, 0.75], show: { sandwich: true }, head: [0, -0.05] }; }
    put(hero, HERO_P, 0, p);
  }
  if (between(t, T.started, T.so)) {
    // hero at the back of the crowd, facing the stage; eats when asked
    let p = { face: "neutral", l: [0.9, 0.15], show: { sandwich: true } };
    if (t >= T.you) p = { face: t < T.you + 0.7 ? "scream" : "shock", l: [0.9, 0.15], show: { sandwich: true }, head: [0, 0.05], lean: -0.08 * (1 - seg(t, T.you, T.you + 0.7)) };
    if (t >= T.because) { const u = seg(t, T.eating, T.eating + 0.2) * (1 - seg(t, T.sandwich + 0.35, T.sandwich + 0.6)); p = { face: u > 0.5 ? "laugh" : "happy", l: [lerp(0.9, 2.35, eout(u)), lerp(0.15, -0.5, u)], show: { sandwich: true }, head: [0, 0.08 * u] }; }
    if (t >= T.aSand) p = { face: "happy", l: [1.2, 0.1], r: [0.4, 0.7], show: { sandwich: true } };
    put(hero, HERO_P, PI, p);
    if (between(t, T.sandwich, T.sandwich + 0.5)) { bite.visible = true; bite.position.copy(hero.headWorld()).add(V3(0.5, 0.5, 0)); }
  }

  // ---------------- street: two neighbours who just stare (then mew)
  if (between(t, T.nobody, T.mom)) {
    const m = t >= END_THIS - 0.05 ? t - (END_THIS - 0.05) : -1;
    put(nb1, NB[0], PI / 2, m >= 0 ? { mew: m, ph: 1 } : idle(t, 1));
    put(nb2, NB[1], -PI / 2, m >= 0 ? { mew: m - 0.1, ph: 2 } : idle(t, 2.5));
    if (between(t, T.nobody, T.they)) { put(nb1, NB[0], PI / 2, { face: "mog", head: [0, -0.15] }); put(nb2, NB[1], -PI / 2, { face: "mog", head: [0, -0.15] }); }
  }
  // ---------------- mom / teacher / mailman
  if (between(t, T.mom, T.teacher)) put(mom, MOM, PI / 2, t >= T.momMew - 0.15 ? { mew: t - (T.momMew - 0.15) } : { ...idle(t), face: "mog" });
  if (between(t, T.teacher, T.even)) {
    const p = t >= T.teachMew - 0.15 ? { mew: t - (T.teachMew - 0.15) } : { face: "mog", l: [1.55, 0.25], head: [0.4, -0.1] };
    put(teacher, TEACH, -PI / 2, p);
  }
  if (between(t, T.even, T.breakfast)) put(mailman, MAIL, -PI / 2 + 0.3, t >= T.mailman ? { mew: t - T.mailman } : { ...walk(t), face: "mog" });
  if (between(t, T.even, T.mailman)) put(mailman, MAIL.clone().add(V3(0, 0, lerp(2.2, 0, seg(t, T.even, T.mailman)))), -PI / 2 + 0.3, { ...walk(t), face: "mog" });
  // ---------------- breakfast + sleep
  if (between(t, T.breakfast, T.sleep)) {
    put(dad, DAD, 0, { mew: t - T.breakfast - 0.05 }); put(kid, KID, 0, { mew: t - T.breakfast - 0.15, ph: 2 });
  }
  if (between(t, T.sleep, T.started)) {
    put(sleeper, SLEEP, 0, { mew: t - T.sleep - 0.1, keepFace: false });
    sleeper.root.rotation.x = -PI / 2; sleeper.root.position.set(SLEEP.x, 0.95, SLEEP.z + 0.9);
    H.zz.visible = true; const u = (t * 0.8) % 1; H.zz.position.set(SLEEP.x + 0.4 + u * 0.4, 1.9 + u * 0.9, SLEEP.z - 0.8); H.zz.scale.setScalar(0.3 + u * 0.3);
  }

  // ---------------- coach on stage
  if (between(t, T.started, T.so)) {
    let p = { face: "mog", l: [-0.1, 0.55], r: [-0.1, 0.55], head: [0, -0.15] };
    if (t >= T.jawline - 0.05 && t < T.chin) p = { mew: t - (T.jawline - 0.05) };
    if (t >= T.chin && t < T.tongue) p = { face: "mog", l: [-0.1, 0.55], r: [-0.1, 0.55], head: [0, lerp(-0.1, -0.45, eout(seg(t, T.chin, T.chin + 0.3)))] };
    if (t >= T.tongue && t < T.never) p = { mew: 0.45 };
    if (t >= T.never && t < T.andWhole) p = { face: "fierce", l: [1.55 + 0.2 * Math.sin(t * 24), 0.05], r: [-0.1, 0.55], head: [0.2 * Math.sin(t * 12), 0] };
    if (t >= T.andWhole && t < T.you) p = { face: "mog", l: [-0.1, 0.55], r: [-0.1, 0.55], head: [0.15 * Math.sin(t * 1.4), -0.25] };
    if (t >= T.you && t < T.because) p = { face: "furious", r: [1.62, -0.05], l: [-0.1, 0.55], lean: 0.08, head: [0.08 * Math.sin(t * 20), 0] };
    if (t >= T.because && t < T.aSand) p = { face: "annoyed", l: [-0.1, 0.55], r: [-0.1, 0.55] };
    if (t >= T.aSand) p = { face: "scream", l: [2.75, 0.25], r: [2.75, 0.25], lean: -0.12, head: [0, 0.1] };
    put(coach, ST_C.clone().add(V3(0, 0, 0.5)), 0, p);
    coach.setJaw(1.4);
  }
  // ---------------- the mog-off (hero and coach face to face on stage)
  if (t >= T.so && t < T.well) {
    const jaw = t < T.chinB ? 1.4 : t < T.tongueUp2 + 0.3 ? lerp(1.4, 3.0, eback(seg(t, T.chinB, T.bigger + 0.2))) + 0.05 * Math.sin(t * 30) * (1 - seg(t, T.bigger, T.bigger + 0.6)) : lerp(3.0, 0.9, eout(seg(t, T.tongueUp2 + 0.3, T.tongueUp2 + 0.9)));
    coach.setJaw(jaw);
    let pc = { face: "mog", l: [-0.1, 0.55], r: [-0.1, 0.55], head: [0, -0.2] };
    if (t >= T.he) pc = { mew: t - T.he + 0.6 };
    if (t >= T.smiledBack) pc = { face: "scream", l: [1.6, 0.5], r: [1.6, 0.5], lean: -0.1 };
    if (t >= T.no) { const x = Math.sin(t * 20); pc = { face: "furious", l: [2.4 + 0.5 * x, 0.6], r: [2.4 - 0.5 * x, 0.6], hop: 0.12 * Math.abs(x), head: [0, -0.3] }; }
    if (t >= T.late) { const x = Math.sin(PI * (t - T.late) * 2.2); pc = { face: t > T.now + 0.6 ? "happy" : "sad", l: [t > T.now + 0.6 ? 2.5 + 0.5 * x : 0.2, 0.5], r: [t > T.now + 0.6 ? 2.5 - 0.5 * x : 0.2, 0.5], hop: t > T.now + 0.6 ? 0.2 * Math.abs(x) : 0 }; }
    put(coach, ST_COACH, -PI / 2, pc);
    let ph = { face: "neutral", l: [0.9, 0.15], show: { sandwich: true } };
    if (t >= T.he) ph = { face: t >= T.bigger ? "shock" : "worried", l: [0.9, 0.15], show: { sandwich: true }, head: [0, 0.05], lean: t >= T.bigger ? -0.1 : 0 };
    if (t >= T.andI) ph = { face: t >= T.smiled - 0.05 ? "happy" : "neutral", l: [0.9, 0.15], show: { sandwich: true } };
    if (t >= T.then) ph = { face: "happy", l: [0.9, 0.15], show: { sandwich: true }, head: [0.25 * Math.sin(t * 2), 0] };
    if (t >= T.now) { const x = Math.sin(PI * (t - T.now) * 2.2 + 1); ph = { face: "cheer", l: [2.5 + 0.5 * x, 0.6], r: [2.5 - 0.5 * x, 0.6], hop: 0.25 * Math.abs(x), show: { sandwich: true } }; }
    put(hero, ST_HERO, PI / 2, ph);
    if (between(t, T.smiled, T.smiled + 1.0)) { spark.visible = true; spark.position.copy(hero.headWorld()).add(V3(0.45, 0.5, 0.35)); spark.scale.setScalar(0.35 * Math.sin(seg(t, T.smiled, T.smiled + 1.0) * PI)); spark.material.rotation = t * 3; }
    if (between(t, T.smiledBack, T.no)) { heart.visible = true; const u = seg(t, T.smiledBack, T.no); heart.position.set(0, 4 + u * 2, -112); heart.scale.setScalar(1.4 * Math.sin(u * PI)); }
    X.forEach((ch, k) => {
      if (t >= SMILE0 + 0.1 * k) { const x = Math.sin(PI * (t - T.now) * 2.2 + k); put(ch, XP[k], PI, t >= T.now ? { face: "cheer", l: [2.5 + 0.5 * x, 0.6], r: [2.5 - 0.5 * x, 0.6], hop: 0.25 * Math.abs(x) } : { face: "happy", head: [0, -0.05] }); }
      else { const m = mewAt(t); put(ch, XP[k], PI, m >= 0 ? { mew: m - k * 0.04, ph: k } : idle(t, k)); }
    });
  }
  // ---------------- alley: almost everyone
  if (t >= T.well) {
    const u = seg(t, T.almost - 0.1, T.almost + 0.3);
    put(last, V3(LAST.x, lerp(-2.2, 0, eback(u, 2.2)), LAST.z), PI / 2 + 0.25, t >= T.almost + 0.35 ? { mew: t - T.almost - 0.35 } : { face: "mog", head: [0.3 * Math.sin(t * 3), -0.1] });
  }

  // ---------------- confetti
  conf(t, T.smiledBack + 0.05, V3(0, 6, -110), 10); conf2(t, T.now, V3(0, 8, -105), 14);
}
const walk = (t) => B.walkCycle(t, 1, 0.5);
function aimSun(t) {
  if (t < T.nobody || between(t, END_THIS + 1.0, T.mom) || between(t, T.started, T.well)) return H.aim(0, -104);
  if (t < T.mom) return H.aim(-1, 16);
  if (t < T.teacher) return H.aim(MOM.x, MOM.z);
  if (t < T.even) return H.aim(TEACH.x, TEACH.z);
  if (t < T.breakfast) return H.aim(MAIL.x, MAIL.z);
  if (t < T.sleep) return H.aim(DAD.x, DAD.z);
  if (t < T.started) return H.aim(SLEEP.x, SLEEP.z);
  return H.aim(LAST.x, LAST.z);
}

// ---------------------------------------------------------------- camera
const hh = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy - 0.12, 0));
const chin = (ch) => () => ch.chinWorld();
const body = (ch, dy = 1.1) => () => ch.root.position.clone().add(V3(0, dy * ch.o.scale, 0));
const SH = [
  rw(0.0, "town", V3(0, 26, -60), V3(0, 6, -79), V3(0, 0, -104), () => hero.headWorld(), { fov: 50, punch: 0.2 }),   // hook: swoop over the whole mewing town down to the hero
  sh(0.95, "town", hh(hero), 0.12, 2.6, 0.15, { dd: -0.6, fov: 38 }),
  sh(END_LOOKS - 0.02, "town", hh(X[1]), 0.18, 2.7, 0.0, { whip: 1, dd: -0.3, fov: 36 }),                         // the mewing starts
  sh(END_LOOKS + 0.6, "town", hh(X[0]), -0.35, 2.6, 0.05, { dd: -0.2, fov: 36, dyaw: -0.2 }),
  sh(END_LOOKS + 1.15, "town", V3(0, 1.6, -96), 0.1, 15, 1.5, { dd: -3, fov: 46 }),
  sh(T.except, "town", hh(hero), 0.0, 3.0, 0.05, { whip: -1, dd: -0.4, fov: 36 }),
  sh(T.nobody, "town", V3(-0.9, 1.7, 16), 0, 7.5, 0.4, { dd: -1.2, fov: 40 }),                                        // two neighbours stare
  sh(T.they, "town", V3(-0.9, 1.9, 16), 0.5, 6.0, 0.1, { dyaw: 0.2, fov: 40 }),
  sh(END_THIS - 0.1, "town", hh(nb1), PI / 2 - 0.9, 2.7, 0.0, { whip: 1, fov: 36 }),
  sh(END_THIS + 0.55, "town", hh(nb2), -PI / 2 + 0.9, 2.7, 0.05, { fov: 36 }),
  sh(END_THIS + 1.05, "town", V3(0, 1.6, -94), 0.25, 11, 1.2, { dd: -3, dyaw: -0.2, fov: 48 }),
  sh(T.mom, "town", body(mom, 1.75), PI / 2 + 0.2, 4.6, 0.2, { dd: -1, fov: 38 }),
  sh(T.momMew - 0.05, "town", hh(mom), PI / 2 - 0.05, 2.6, 0.0, { whip: 1, dd: -0.2, fov: 36 }),
  sh(T.teacher, "town", body(teacher, 1.3), -PI / 2 - 0.55, 4.5, 0.3, { dd: -0.8, fov: 40 }),
  sh(T.teachMew - 0.05, "town", hh(teacher), -PI / 2 + 0.05, 2.6, 0.0, { whip: -1, dd: -0.2, fov: 36 }),
  sh(T.even, "town", body(mailman, 1.2), -PI / 2 + 0.6, 4.6, 0.4, { dd: -1, fov: 40 }),
  sh(T.mailman + 0.05, "town", hh(mailman), -PI / 2 + 0.35, 2.7, 0.0, { whip: 1, dd: -0.3, fov: 36 }),
  sh(T.breakfast, "town", V3(-9.6, 1.6, -11.9), 0, 4.2, 0.4, { dd: -0.8, fov: 40 }),
  sh(T.sleep, "town", hh(sleeper), 0.6, 3.6, 2.6, { dd: -0.5, fov: 42 }),
  rw(T.started, "town", V3(0, 6.5, -100), V3(0, 4.2, -109), V3(0, 4, -121), V3(0, 3.6, -121), { fov: 46 }),         // the stage
  sh(T.jawline - 0.08, "town", hh(coach), 0.25, 3.3, -0.5, { whip: 1, dd: -0.5, fov: 36, punch: 0.25 }),
  sh(T.chin, "town", hh(coach), 0.0, 3.1, -0.35, { dd: -0.3, fov: 34 }),
  sh(T.tongue, "town", hh(coach), -0.45, 2.7, 0.0, { whip: -1, fov: 34 }),
  sh(T.never, "town", hh(coach), 0.3, 3.4, -0.15, { fov: 36, roll: 0.1 }),
  rw(T.andWhole, "town", V3(0, 5.5, -116), V3(0, 7, -114), V3(0, 1, -95), V3(0, 1, -95), { fov: 50 }),
  sh(END_LISTEN, "town", hh(X[3]), PI + 0.2, 2.8, 0.05, { whip: 1, fov: 36 }),
  rw(END_LISTEN + 0.75, "town", V3(16, 18, -88), V3(10, 22, -82), V3(0, 1, -100), V3(0, 1, -102), { fov: 48 }),
  sh(T.you, "town", body(coach, 1.6), 0.15, 3.0, 0.2, { whip: -1, fov: 40, punch: 0.25 }),
  sh(T.why, "town", V3(0, 2.0, -90), PI, 7.5, 1.2, { dd: -2.5, fov: 44 }),                                           // everyone turns to the hero
  sh(T.because, "town", hh(hero), PI, 2.9, 0.05, { dd: -0.3, fov: 36 }),
  sh(T.sandwich + 0.3, "town", V3(0, 1.8, -88), 0.0, 3.8, 0.2, { dyaw: 0.3, fov: 42 }),
  sh(T.aSand, "town", hh(coach), 0.1, 3.0, -0.1, { whip: 1, fov: 36, punch: 0.25 }),
  sh(T.ruin, "town", hh(coach), -0.3, 2.6, 0.0, { dd: -0.25, fov: 34 }),
  sh(T.so, "town", V3(0, 2.4, -121), 0.0, 9, 0.5, { dd: -2, fov: 42 }),                                          // mog-off
  sh(T.mogoff, "town", hh(hero), PI / 2 - 0.6, 3.4, 0.1, { whip: 1, fov: 40, punch: 0.25 }),
  rw(T.front, "town", V3(0, 4.6, -117), V3(0, 6, -115.5), V3(0, 1.2, -96), V3(0, 1.2, -96), { fov: 50 }),
  sh(END_FRONT + 0.35, "town", hh(X[2]), PI - 0.25, 2.8, 0.05, { whip: -1, fov: 36 }),
  rw(END_FRONT + 0.95, "town", V3(-20, 14, -86), V3(-14, 17, -80), V3(0, 1, -100), V3(0, 1, -101), { fov: 46 }),
  sh(T.he, "town", hh(coach), -0.95, 3.5, -0.1, { dd: -0.5, fov: 38 }),
  sh(T.chinB, "town", chin(coach), -1.1, 3.3, -0.35, { whip: 1, dd: -0.2, fov: 40 }),
  sh(T.andI, "town", hh(hero), 0.85, 2.9, 0.0, { dd: -0.6, fov: 36 }),
  sh(T.then, "town", hh(X[1]), PI, 2.9, 0.05, { dd: -0.3, fov: 36 }),
  sh(T.smiledBack, "town", V3(0, 1.6, -100), PI, 14, 3, { whip: 1, dd: -3, fov: 46 }),
  sh(T.no, "town", hh(coach), -0.95, 3.3, -0.1, { whip: -1, fov: 38, roll: -0.12 }),
  sh(T.tongueUp2 + 0.3, "town", chin(coach), -1.1, 3.1, 0.2, { fov: 40 }),
  rw(T.late, "town", V3(0, 4, -108), V3(0, 18, -78), V3(0, 2, -118), V3(0, 1, -105), { fov: 48 }),
  sh(T.now + 0.9, "town", V3(0, 2.2, -121), 0.0, 8.5, 0.8, { dyaw: 0.5, fov: 44 }),
  rw(T.well, "town", V3(-3.5, 1.5, 33.5), V3(-4.2, 1.4, 33.0), V3(-10, 1.0, 31), V3(-10, 1.0, 31), { fov: 38 }),
  sh(T.almost + 0.3, "town", hh(last), PI / 2 + 0.25, 2.8, 0.0, { dd: -0.4, fov: 36 }),
];

// ---------------------------------------------------------------- look
const F = (t, at, len = 0.18, a = 1) => (t >= at && t < at + len ? a * (1 - (t - at) / len) : 0);
function look(t) {
  const Lk = { vig: 0.3 };
  const m = mewAt(t);
  if (m >= 0 || between(t, T.momMew, T.teacher) || between(t, T.teachMew, T.even) || between(t, T.mailman, T.breakfast)) { Lk.tint = "#2a1238"; Lk.tintA = 0.22; Lk.vig = 0.6; }   // the moody mewing look
  if (between(t, T.sleep, T.started)) { Lk.tint = "#101838"; Lk.tintA = 0.35; Lk.vig = 0.7; }
  if (t >= T.well) { Lk.tint = "#1a1030"; Lk.tintA = 0.35; Lk.vig = 0.75; }
  const fl = Math.max(F(t, 0, 0.2, 0.8), F(t, END_LOOKS, 0.15, 0.6), F(t, T.jawline - 0.05, 0.2, 0.8), F(t, T.mogoff, 0.2, 0.7), F(t, T.bigger, 0.15, 0.6), F(t, T.smiled, 0.35, 0.5), F(t, T.smiledBack, 0.3, 0.6), F(t, T.no, 0.15, 0.5));
  if (fl) { Lk.flash = fl; Lk.flashColor = between(t, T.smiled, T.smiled + 0.5) ? "#ffe8a0" : "#ffffff"; }
  Lk.lines = Math.max(F(t, END_LOOKS, 0.7, 0.6), F(t, T.jawline - 0.05, 0.8, 0.8), F(t, T.mogoff, 0.8, 0.8), F(t, T.bigger, 0.6, 0.7), F(t, T.no, 0.8, 0.6), F(t, T.aSand, 0.6, 0.5));
  Lk.shake = Math.max(F(t, 0, 0.4, 0.2), F(t, T.mogoff, 0.35, 0.12), F(t, T.bigger, 0.4, 0.1), F(t, T.no, 1.2, 0.1));
  if (between(t, T.smiled, T.then)) { Lk.tint = "#ffcf6a"; Lk.tintA = 0.12; }
  return Lk;
}
run2({ renderer, cam, S, SH, DUR, pose, look });
