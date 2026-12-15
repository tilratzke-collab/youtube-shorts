// Zombie Town – one 63 s Short. Pure function of t; cuts every 0.5-1 s on the words and the 120 bpm beat.
import * as B from "./lib/blockworld.js";
import { buildSet, cast, Horde, DANCE, beat, mixPose } from "./lib/zombie.js";
import { run2, sh, rw, debris, gas, shockwave } from "./lib/fx.js";
import { WORDS } from "./lib/words.js";
import { ZombieMonster, MDANCE, monsterDance } from "./lib/monster.js";
const nrm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** start time of the nth word that equals `w` exactly (case and punctuation ignored) */
// music-only dance break: BRK_LEN s inserted at story time BRK_AT (words.json has the real, shifted times;
// the world runs in story time, run2 plays the break with its own shots)
const BRK_AT = 3.95, BRK_LEN = 1.0;
const story = (x) => (x >= BRK_AT + BRK_LEN ? x - BRK_LEN : x);
function wt(w, nth = 1) { let k = 0; for (const x of WORDS) if (nrm(x[0]) === nrm(w) && ++k === nth) return story(x[1]); throw new Error("word not found: " + w + " #" + nth); }
const { THREE, V3, seg, eio, eout, ein, clamp, lerp } = B;
const DUR = 63.0, PI = Math.PI;
const { renderer, cam } = B.createStage("world-canvas", { exposure: 1.0, tone: "neutral" });
const { scene, H } = buildSet();
const C = cast(scene);
const { hero, doc, giant: blockGiant, mom, teacher, nb1, nb2, victim, last, extras: X } = C;
blockGiant.root.visible = false; blockGiant.root.position.set(0, -500, 0);
const giant = new ZombieMonster(scene, { scale: 1.8, seed: 5, fur: 0.65 });   // the furry zombie cyclops (realistic look)
const S = { town: scene };

// ---------------------------------------------------------------- key times (from the voice)
const T = {
  zombie: wt("zombie"), except: wt("Except"), bite: wt("And"), DANCE: wt("DANCE"), started: wt("It"), him: wt("him"),
  hold: wt("Hold"), still: wt("still"), one: wt("One"), shot: wt("shot"), andYou: wt("and", 2), dance: wt("dance", 2), forever: wt("forever"),
  neighbors: wt("He"), teacher: wt("My", 2), mom: wt("Even"), but: wt("But"), me: wt("me", 2), fought: wt("I", 1),
  imp: wt("Impossible"), why: wt("Why"), work: wt("work"), because: wt("Because"), strongest: wt("strongest"), andIve: wt("And", 3), anti: wt("antidote"),
  then: wt("Then"), boy: wt("boy"), against: wt("Against"), army: wt("army"), thousand: wt("A", 2), oneOf: wt("One", 2), lets: wt("Let's"),
  moon: wt("They", 3), flip: wt("I", 2), worm: wt("They", 4), back: wt("I", 3), BACK: wt("BACKWARDS"), nobody: wt("Nobody"), beats: wt("beats"), moves: wt("moves"),
  so: wt("So"), antiFall: wt("antidote", 2), right: wt("right"), BEAT: wt("beat"), stopped: wt("They", 5), blinked: wt("They", 6), human: wt("They", 7),
  evenMom: wt("Even", 2), evenDoc: wt("Even", 3), now: wt("Now"), dances: wt("dances"), because2: wt("because", 2), well: wt("Well"), almost: wt("almost"),
};
const DROP = 37.17, IMPACT = 49.67, CURE = T.human;

// ---------------------------------------------------------------- places
const PLAZA_HERO = V3(3, 0, -100), GIANT = V3(0, 0, -138);
const VIC = V3(0, 0, 0), STREET_HERO = V3(-4, 0, -16), ARENA_HERO = V3(0, 0, -20), ARENA_DOC = V3(0, 0, -27.5);
const MOM_HOUSE = V3(-11.6, 0, -24), WATCH = V3(-8, 0, -24), SCHOOL = V3(10.3, 0, -36), GARDEN = [V3(-11.8, 0, -4.4), V3(-11.8, 0, -6.2)];
const FRONT = { mom: V3(2.3, 0, -31.6), teacher: V3(-2.3, 0, -31.6), nb1: V3(4.6, 0, -32), nb2: V3(-4.6, 0, -32), victim: V3(8.6, 0, -32.3) };
const XPLAZA = [V3(4.4, 0, -100.7), V3(1.6, 0, -100.9), V3(2.2, 0, -102.1), V3(4.5, 0, -102.3), V3(0.4, 0, -101.6), V3(5.9, 0, -101.4)];
const XFRONT = [V3(6.8, 0, -32), V3(0.0, 0, -32.7), V3(-6.8, 0, -32), V3(8.6, 0, -33.8), V3(-8.7, 0, -32.3), V3(6.1, 0, -34.0)];
const VIAL_LAND = V3(0, 0.15, -24.6);
const OFF = V3(0, -50, 0);

// ---------------------------------------------------------------- horde (plaza crowd, then the army on the street)
const HN = 600;
const horde = new Horde(scene, HN, (i, r) => {
  let x, z;
  for (;;) { x = -34 + r() * 68; z = -127 + r() * 33; if (Math.hypot(x - PLAZA_HERO.x, z - PLAZA_HERO.z) > 3.6 && Math.abs(x) + (z + 138) * 0.3 > 4) break; }
  const row = Math.floor(i / 20), col = i % 20;
  return { x, z, rotY: (r() - 0.5) * 0.6, ax: -9.2 + col * 0.97 + (r() - 0.5) * 0.3, az: -34.6 - row * 1.55 + (r() - 0.5) * 0.3 };
}, 3);
const STYLES = ["wobble", "flail", "chicken", "jelly"];
const hitTime = (p) => IMPACT + Math.hypot(p.x - VIAL_LAND.x, p.z - VIAL_LAND.z) / 34;
const cureTime = (p) => CURE + Math.hypot(p.x - VIAL_LAND.x, p.z - VIAL_LAND.z) * 0.012;
function armyPose(t, b, ph, base, i) {
  // what the army does at time t (pose fields); also used for front-row BlockChars
  const bt = beat(t);
  if (t < T.against) return { ...DANCE.wobble(bt * 0.5, ph), hop: 0 };
  if (t < T.thousand) return { ...DANCE.flail(bt, ph), face: "zgroan" };
  if (t < DROP) return { ...DANCE.wobble(bt * 0.5, ph), lean: 0.3 };
  if (t < T.moon) return DANCE.flail(bt, ph);
  if (t < T.flip) return DANCE.moon(bt, 0);
  if (t < T.worm) return { ...DANCE.chicken(bt, ph), face: "zgroan" };
  if (t < T.back + 0.3) return { worm: clamp((t - T.worm) / 0.25), face: "zombie", l: [2.8, 0.2], r: [2.8, 0.2] };
  if (t < T.nobody) return DANCE.jelly(bt, ph);
  if (t < T.so) return DANCE.robot(bt, 0);
  return DANCE.wobble(bt, ph);
}
function crowdPose(i, t, b) {
  const ph = b.ph;
  if (t < 30) {
    const style = STYLES[i % 4];
    return { pos: V3(b.x, 0, b.z), rotY: b.rotY, ...DANCE[style](beat(t) * (style === "flail" ? 1 : 0.5), ph) };
  }
  const p = V3(b.ax, 0, b.az);
  if (t >= T.moon && t < T.flip + 0.5) p.z -= Math.min(1.6, (t - T.moon) * 1.5);
  else if (t >= T.flip + 0.5) p.z -= Math.max(0, 1.6 - (t - T.flip - 0.5) * 2);
  const hit = hitTime(p), cure = cureTime(p);
  if (t >= cure) return { pos: p, rotY: 0, cured: true, ...DANCE.party(beat(t), ph) };
  const tp = Math.min(t, hit);
  const o = { pos: p, rotY: 0, ...armyPose(tp, beat(tp), ph, b, i) };
  if (t > hit) { o.worm = 0; o.face = "zombie"; o.lean = 0; o.hop = 0; }
  if (t >= 31.6 && t < T.against) { const u = seg(t, 31.6, T.against); o.hop = (o.hop || 0) - 0.6 * (1 - u); }
  return o;
}

// ---------------------------------------------------------------- effects
const dbr = debris(scene, { n: 70, seed: 5 }), gold = debris(scene, { n: 90, seed: 8, size: 0.22, colors: ["#ffd84a", "#fff3b0", "#ffb52e"] });
const green = gas(scene, { color: "#8dff5a", n: 16 }), green2 = gas(scene, { color: "#b6ff7a", n: 12, seed: 4 });
const goldGas = gas(scene, { color: "#ffe27a", n: 18, seed: 6, dur: 1.2 });
const wave = shockwave(scene), conf = B.confetti(scene, { n: 220, seed: 9 }), conf2 = B.confetti(scene, { n: 220, seed: 12 });
const dust = gas(scene, { color: "#e8c9a0", n: 14, seed: 9, dur: 0.8 });
const vialFree = (C.vialFree = (() => { const v = hero.props.vial.clone(); scene.add(v); v.visible = false; return v; })());
const spark = B.marker(scene, "✦", { color: "#fff3b0", size: 0.3 });

// ---------------------------------------------------------------- choreography helpers
const put = (ch, pos, rotY, pose = {}) => { ch.set({ pos, rotY, ...pose }); ch.root.rotation.x = 0; ch.root.rotation.z = 0; };
const hide = (ch) => { ch.set({ visible: false, pos: OFF }); ch.root.visible = false; };
const show = (ch) => { ch.root.visible = true; };
const run = (t, sp = 1.6) => { const s = Math.sin(t * 7.5 * sp); return { l: [s * 1.1, 0.1], r: [-s * 1.1, 0.1], ll: -s * 0.9, rl: s * 0.9, lean: 0.25, hop: Math.abs(s) * 0.12 }; };
const walk = (t) => B.walkCycle(t, 1, 0.5);
const path = (t, t0, t1, a, b, e = eio) => a.clone().lerp(b, e(seg(t, t0, t1)));
function flipAround(ch, base, ang, lift) {
  // rotate the whole character about its waist (1.1 m) instead of its feet
  const c = 1.1 * ch.o.scale; ch.root.rotation.x = ang;
  ch.root.position.set(base.x, base.y + lift + c - c * Math.cos(ang), base.z - c * Math.sin(ang) * Math.cos(ch.root.rotation.y));
}

function pose(t) {
  const bt = beat(t);
  H.town.tick(t);
  for (const [f, k] of H.flags) f.rotation.z = Math.sin(t * 2.2 + k) * 0.2;
  // lab flasks bubbling + glow
  H.bubbles.forEach((b, k) => { const u = (t * 0.9 + k * 0.37) % 1, f = H.flasks[k % 3]; b.position.set(f.position.x + Math.sin(k * 3 + t * 3) * 0.06, 1.3 + u * 0.8, f.position.z); b.scale.setScalar(1 - u); });
  H.labGlow.intensity = 6 + 5 * Math.max(0, Math.sin(t * 13)) + (t > 7.5 && t < 9.6 ? 25 * Math.max(0, 1 - ((t - 7.62) % 1.0) * 5) : 0);

  // ---------------- horde
  horde.update(t, crowdPose);

  // ---------------- giant (plaza) – the weird dance, head pops off on the dance break
  show(giant);
  {
    const cured = t >= cureTime(GIANT) + 0.4;
    if (giant.isZombie === cured) giant.setZombie(!cured);
    let p = cured ? MDANCE.party(bt) : monsterDance(bt, 4);
    if (window.__brk) p = (t - BRK_AT) < 0.5 ? MDANCE.pogo(bt) : MDANCE.noodle(bt);   // the wild solo
    if (t > hitTime(GIANT) && !cured) p = { ...monsterDance(beat(hitTime(GIANT)), 4), face: "zblink", energy: 0.2 };
    // dance break: the head pops off its neck, spins once and lands back on
    const u = seg(t, 3.95, 4.92);
    if (u > 0 && u < 1 && !window.__brk) p = { ...p, headPop: 4 * 3.2 * u * (1 - u), head: [eio(u) * PI * 2, 0], headTilt: Math.sin(u * PI * 6) * 0.4 };
    put(giant, GIANT, 0, { ...p, t });
  }

  // ---------------- hero
  show(hero); hero.shades.visible = t >= T.lets + 0.1 && t < T.evenMom;
  if (t < T.started) {
    let f = t < T.except ? "worried" : t < T.bite ? "shock" : t < T.DANCE ? "worried" : "shock";
    put(hero, PLAZA_HERO, 0, { face: f, l: [0.6, 0.35], r: [0.6, 0.35], head: [0.25 * Math.sin(t * 2), 0], lean: -0.05 });
  } else if (t < T.but) {
    put(hero, WATCH, -PI / 2, { face: t > T.mom + 0.4 ? "cry" : "sad", l: [0.1, 0.1], r: [0.1, 0.1], head: [0, 0.15], lean: 0.05 });
  } else if (t < T.then) {
    const p = { face: t < T.me ? "worried" : "fierce", l: [0.4, 0.2], r: [0.4, 0.2] };
    if (t >= T.fought && t < T.because) { p.r = [1.45, -0.1]; p.l = [0.9, 0.3]; p.lean = -0.08; p.face = "fierce"; }
    if (t >= T.because && t < T.strongest) { p.l = [0.4, 1.5 + 0.1 * Math.sin(t * 20)]; p.r = [0.4, 1.5]; p.face = "proud"; }
    if (t >= T.strongest && t < T.andIve) { const u = eout(seg(t, T.strongest, T.strongest + 0.45)); p.l = [lerp(0.6, 3.05, u), 0.25]; p.r = [lerp(0.6, 3.05, u), 0.25]; p.face = u < 0.6 ? "determined" : "laugh"; p.lean = -0.06; }
    if (t >= T.andIve) { p.r = [1.75, 0.3]; p.face = "smug"; p.show = { vial: true }; p.head = [0.2, 0.1]; }
    put(hero, STREET_HERO, 0, p);
  } else {
    let p = { face: "determined", l: [0.3, 0.2], r: [0.3, 0.2] }, rot = PI, pos = ARENA_HERO.clone();
    if (t >= T.oneOf && t < T.lets) p = { face: "worried", l: [0.3, 0.25], r: [0.3, 0.25], head: [0, 0.1] };
    if (t >= T.lets && t < DROP) p = { face: "fierce", l: [0.2, 0.6], r: [1.8, -0.5], head: [0, -0.1] };
    if (t >= DROP && t < T.moon) p = { ...DANCE.robot(bt, 0), face: "fierce" };
    if (t >= T.moon && t < T.flip) p = { face: "smug", l: [-0.1, 0.55], r: [-0.1, 0.55] };
    if (t >= T.worm && t < T.back) p = { face: "smug", l: [-0.1, 0.55], r: [-0.1, 0.55], head: [0.3, 0] };
    put(hero, pos, rot, p);
    if (t >= T.flip && t < T.worm) {           // backflip with a freeze at the top
      const u = seg(t, T.flip + 0.05, T.flip + 0.75);
      put(hero, pos, rot, { face: "cheer", l: [2.9, 0.4], r: [2.9, 0.4], ll: 1.2 * Math.sin(u * PI), rl: 1.2 * Math.sin(u * PI) });
      flipAround(hero, pos, -u * 2 * PI, 2.4 * Math.sin(u * PI));
    }
    if (t >= T.back && t < T.BACK + 0.05) {    // the worm, backwards
      put(hero, pos.clone().add(V3(0, 0, (t - T.back) * 1.6)), rot, { face: "laugh", l: [2.9, 0.2], r: [2.9, 0.2] });
      hero.root.rotation.x = 0; hero.body.rotation.x = PI / 2 - 0.1 + 0.3 * Math.sin(t * 14); hero.body.position.y = 0.3;
    }
    if (t >= T.BACK + 0.05 && t < T.nobody) {   // headspin
      put(hero, pos.clone().add(V3(0, 0, 1)), rot + (t - T.BACK) * 22, { face: "laugh", l: [2.2, 1.2], r: [2.2, 1.2], ll: 0.7, rl: -0.7 });
      flipAround(hero, pos.clone().add(V3(0, 0, 1)), PI, 0.05);
    }
    if (t >= T.nobody && t < T.so) p = { face: "smug", l: [-0.1, 0.55], r: [-0.1, 0.55] };
    if (t >= T.nobody && t < T.so) put(hero, pos, rot, p);
    if (t >= T.so && t < IMPACT) {
      const u = seg(t, T.so, T.so + 0.35);
      put(hero, pos, rot, { face: "fierce", r: [lerp(1.0, 3.0, eout(u)), 0.1], l: [0.3, 0.3], show: { vial: t < T.so + 0.3 }, head: [0, -0.25 * u] });
    }
    if (t >= IMPACT && t < T.human) put(hero, pos, rot, { face: "determined", l: [1.2, -0.75], r: [1.2, -0.75], lean: 0.1 });
    if (t >= T.human && t < T.evenMom) put(hero, pos, rot, DANCE.party(bt));
    if (t >= T.evenMom && t < T.now) put(hero, pos, rot, { face: "laugh", l: [1.35, -0.45], r: [1.35, -0.45], lean: 0.08 });
    if (t >= T.now) put(hero, pos, rot, DANCE.party(bt, 1));
  }

  // ---------------- the free vial (toss -> slow fall -> smash)
  {
    const t0 = T.so + 0.3, peak = V3(0, 7.5, -21.5);
    vialFree.visible = t >= t0 && t < IMPACT;
    if (vialFree.visible) {
      const start = hero.handWorld(1);
      const u1 = seg(t, t0, T.antiFall), u2 = seg(t, T.antiFall, IMPACT);
      vialFree.position.copy(t < T.antiFall ? start.clone().lerp(peak, eout(u1)) : peak.clone().lerp(VIAL_LAND, ein(u2)));
      vialFree.rotation.set(t * 5, 0, t * 7);
    }
    spark.visible = false;
    if (spark.visible) { spark.position.copy(vialFree.visible ? vialFree.position : hero.handWorld(1)).add(V3(0.15, 0.25, 0.1)); spark.material.rotation = t * 3; spark.scale.setScalar(0.22 + 0.08 * Math.sin(t * 12)); }
  }

  // ---------------- doctor
  show(doc);
  if (t < T.started) hide(doc);
  else if (t < T.hold) {
    const lf = t > 9.57; put(doc, H.balcony.clone().add(V3(0, 0, 0.2)), 0, lf ? { ...B.laugh(t), face: "evillaugh", l: [2.8, 0.7], r: [2.8, 0.7] } : { face: "evil", l: [0.9, 0.3], r: [1.0, 0.1], show: { syringe: true } });
  } else if (t < T.neighbors) {
    const p0 = V3(0, 0, -7), p1 = V3(0, 0, -1.75), pos = path(t, T.hold, T.one + 0.2, p0, p1);
    let p = t < T.one + 0.2 ? { ...walk(t), face: "evil", r: [2.6, 0.1], show: { syringe: true } } : { face: "evil", r: [2.6, 0.1], show: { syringe: true } };
    if (t >= T.shot - 0.25 && t < T.andYou) { const u = seg(t, T.shot - 0.25, T.shot); p = { face: "evillaugh", r: [lerp(2.6, 1.35, eout(u)), lerp(0.1, -0.35, u)], show: { syringe: true }, lean: 0.12 * u }; }
    if (t >= T.andYou) p = { ...B.laugh(t), face: "evillaugh", r: [2.5, 0.3], show: { syringe: true } };
    put(doc, t >= T.andYou ? path(t, T.andYou, T.andYou + 0.4, p1, V3(-2.6, 0, -3.4)) : pos, t >= T.andYou ? 0.6 : 0, p);
  } else if (t < T.but) hide(doc);
  else if (t < T.then) {
    const a = V3(-4, 0, -4), b2 = V3(-4, 0, -14.3), pos = path(t, T.but, T.me + 0.25, a, b2, (u) => u);
    let p = t < T.me + 0.25 ? { ...run(t), face: "evil", r: [1.5, -0.1], show: { syringe: true } } : { face: "evil", r: [1.4, -0.15], show: { syringe: true } };
    if (t >= T.fought - 0.1 && t < T.imp) p = { face: "shock", r: [1.4, -0.2], show: { syringe: true }, lean: -0.05 };
    if (t >= T.imp && t < T.why) p = { face: "shock", r: [1.0, -0.1], l: [1.3, 0.6], show: { syringe: true }, lean: -0.15 };
    if (t >= T.why && t < T.work) { const u = seg(t, T.why, T.why + 0.3); p = { face: "annoyed", r: [lerp(1.0, 1.45, eout(u)), -0.22], show: { syringe: true }, lean: 0.12 * u }; }
    if (t >= T.work) p = { face: "annoyed", r: [1.9 + 0.35 * Math.sin(t * 34), 0.2], l: [1.1, 0.5], show: { syringe: true }, lean: -0.05 };
    if (t >= T.because) p = { face: t < T.andIve ? "shock" : "worried", r: [0.5, 0.3], l: [0.5, 0.3], show: { syringe: true }, lean: -0.15 };
    put(doc, t >= T.because ? path(t, T.because, T.because + 0.5, b2, V3(-1.3, 0, -14.6)) : pos, t >= T.because ? PI - 0.9 : PI, p);
    // needle bends against the hero's arm
    const nd = doc.props.syringe.userData.needle;
    nd.rotation.z = t >= T.fought + 0.2 ? 1.2 + (t >= T.why + 0.25 ? 0.9 + 0.3 * Math.sin(t * 40) * Math.exp(-(t - T.why - 0.25) * 4) : 0) : 0;
  } else {
    let p = { face: "evil", l: [0.4, 0.3], r: [0.4, 0.3] };
    if (t < T.boy) p = { face: "fierce", r: [1.55, 0.05], l: [0.3, 0.3], lean: 0.1 };
    else if (t < T.army + 0.4) p = { face: "evillaugh", l: [2.4, 1.1], r: [2.4, 1.1] };
    else if (t < T.nobody - 0.3) p = { face: "evil", l: [-0.1, 0.55], r: [-0.1, 0.55] };
    else if (t < T.nobody + 0.25) p = { ...DANCE.robot(bt, 1), face: "evillaugh" };
    else if (t < T.beats + 0.4) p = DANCE.splits(bt);
    else if (t < T.so) p = { ...DANCE.robot(bt, 0), face: "evillaugh" };
    else if (t < IMPACT) p = { face: "shock", l: [1.5, 0.5], r: [1.5, 0.5], head: [0, -0.5] };
    else if (t < T.evenDoc) p = { face: "shock", l: [1.5, 0.5], r: [1.5, 0.5], lean: -0.1 };
    else p = { ...DANCE.party(bt, 2) };
    put(doc, ARENA_DOC, 0, p);
    doc.props.syringe.userData.needle.rotation.z = 0;
  }

  // ---------------- victim (zombified on the street)
  if (t >= T.hold && t < T.neighbors) {
    show(victim);
    const z = t >= T.andYou - 0.1;
    if (victim.isZombie !== z) victim.setZombie(z);
    let p = { face: "shock", l: [1.6, 0.5], r: [1.6, 0.5], lean: -0.15, head: [0, -0.15] };
    if (t >= T.shot && t < T.andYou - 0.1) p = { face: "shock", l: [2.6, 0.8], r: [2.6, 0.8], hop: 0.25 * Math.max(0, Math.sin((t - T.shot) * 9)) };
    if (z) p = t < T.dance ? { face: "zblink", l: [0.2, 0.2], r: [0.2, 0.2] } : DANCE.wobble(bt * 0.5);
    put(victim, VIC, PI, p);
  } else if (t >= 30) { show(victim); if (!victim.isZombie && t < cureTime(FRONT.victim)) victim.setZombie(true); frontRow(victim, FRONT.victim, t, 1.3); }
  else hide(victim);

  // ---------------- neighbours / teacher / mom
  if (t >= T.neighbors && t < T.but) {
    show(nb1); show(nb2); show(teacher); show(mom);
    put(nb1, GARDEN[0], PI / 2, DANCE.jelly(bt * 0.5)); put(nb2, GARDEN[1], PI / 2, DANCE.chicken(bt * 0.5, 1));
    put(teacher, SCHOOL, -PI / 2, { ...DANCE.robot(bt, 0), face: "zgroan" });
    put(mom, MOM_HOUSE, PI / 2, DANCE.wobble(bt * 0.5, 0.5));
  } else if (t >= 30) {
    for (const [ch, k, ph] of [[nb1, "nb1", 0.7], [nb2, "nb2", 1.9], [teacher, "teacher", 2.6], [mom, "mom", 0.2]]) { show(ch); frontRow(ch, FRONT[k], t, ph); }
    if (t >= T.evenMom - 0.6) {                  // mom runs to the hero and hugs him
      const u = seg(t, T.evenMom - 0.6, T.evenMom - 0.05), pos = FRONT.mom.clone().lerp(V3(0.15, 0, -21.25), eio(u));
      put(mom, pos, u < 1 ? Math.atan2(-pos.x, -20 - pos.z) : 0, u < 1 ? { ...run(t), face: "cheer" } : { face: "laugh", l: [1.35, -0.45], r: [1.35, -0.45], lean: 0.08 });
    }
  } else for (const ch of [nb1, nb2, teacher, mom]) hide(ch);
  // ---------------- extras: around the hero in the plaza, then front row
  X.forEach((ch, k) => {
    if (t < T.started) {
      show(ch); if (!ch.isZombie) ch.setZombie(true);
      let p = DANCE[STYLES[k % 4]](bt * (k % 4 === 1 ? 1 : 0.5), k);
      let pos = XPLAZA[k], rot = 0;
      if (k === 0 && t >= T.bite - 0.2 && t < T.DANCE) { const u = eout(seg(t, T.bite - 0.2, T.bite + 0.4)); pos = XPLAZA[0].clone().lerp(V3(3.85, 0, -100.25), u); rot = -PI / 2 + 0.3; p = { face: "zgroan", l: [1.5, 0.15], r: [1.5, 0.15], lean: 0.25 * u, head: [0, 0.2] }; }
      if (k === 0 && t >= T.DANCE) { rot = 0.4; p = DANCE.flail(bt * 1.5, 0); }
      put(ch, pos, rot, p);
    } else if (t >= 30) { show(ch); frontRow(ch, XFRONT[k], t, k * 0.9); }
    else hide(ch);
  });
  // ---------------- last zombie in the alley
  if (t >= T.well) {
    show(last); if (!last.isZombie) last.setZombie(true);
    const u = seg(t, T.almost - 0.1, T.almost + 0.3), pos = V3(-11.8, lerp(-2.1, 0, eback(u)), 21.1);
    if (t > T.almost + 0.85) pos.copy(path(t, T.almost + 0.85, T.almost + 1.25, V3(-11.8, 0, 21.1), V3(-10.2, 0, 23.4)));
    let p = { face: t < T.almost + 0.6 ? "zblink" : "zombie", l: [0.3, 0.2], r: [0.3, 0.2], head: [0.4 * Math.sin(t * 3), 0] };
    if (t > T.almost + 0.9) p = DANCE.wobble(bt * 0.5);
    put(last, pos, 0.58, p);
  } else hide(last);

  // ---------------- car lift
  {
    const lift = seg(t, T.strongest, T.strongest + 0.45);
    if (t >= T.strongest && t < T.andIve) { H.car.position.set(lerp(-7.2, -4, eout(lift)), lerp(0, 2.55 * 1.06, eout(lift)) + 0.04 * Math.sin(t * 25), -16 + lerp(1.4, 0, eout(lift))); H.car.rotation.set(0, PI / 2, 0.08 * Math.sin(t * 6)); }
    else { H.car.position.set(-7.5, 0, -14); H.car.rotation.set(0, 0.1, 0); }
  }

  // ---------------- particles
  green(t, T.shot + 0.05, V3(0, 1.4, -0.7), 0.7); green2(t, T.andYou - 0.12, V3(0, 1.5, 0), 1.2);
  dbr(t, T.strongest + 0.1, V3(-5.6, 0.2, -15), 0.9);
  dust(t, T.strongest + 0.05, V3(-6, 0.1, -15.5), 1.6);
  dust(t, T.flip + 0.75, V3(0, 0.1, -20), 1.2);
  gold(t, IMPACT, VIAL_LAND, 1.6, 2.2); goldGas(t, IMPACT, VIAL_LAND.clone().add(V3(0, 0.5, 0)), 3);
  wave(t, IMPACT, VIAL_LAND, 160, 2.6);
  conf(t, T.human + 0.1, V3(0, 3, -30), 9); conf2(t, T.now, V3(0, 5, -32), 12);
}
// front-row character during the battle (same choreography as the army, cured by the wave)
function frontRow(ch, p, t, ph) {
  const hit = hitTime(p), cure = cureTime(p);
  if (t >= cure) { if (ch.isZombie) ch.setZombie(false); put(ch, p, 0, DANCE.party(beat(t), ph)); return; }
  if (!ch.isZombie) ch.setZombie(true);
  const tp = Math.min(t, hit), q = { ...armyPose(tp, beat(tp), ph) };
  if (t > hit) { q.worm = 0; q.face = t > T.blinked && t < T.blinked + 0.25 ? "zblink" : "zombie"; }
  const pp = p.clone();
  if (tp >= T.moon && tp < T.flip + 0.5) pp.z -= Math.min(1.6, (tp - T.moon) * 1.5);
  else if (tp >= T.flip + 0.5 && tp < T.nobody) pp.z -= Math.max(0, 1.6 - (tp - T.flip - 0.5) * 2);
  put(ch, pp, 0, q);
  if (q.worm) { ch.body.rotation.x = q.worm * (PI / 2 - 0.15 + 0.25 * Math.sin(t * 9 + ph)); ch.body.position.y = 0.9 - q.worm * 0.62; }
}
const eback = (u) => B.eback(u, 2.2);

// ---------------------------------------------------------------- camera
const hh = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy - 0.12, 0));
const body = (ch, dy = 1.1) => () => ch.root.position.clone().add(V3(0, dy * ch.o.scale, 0));
const hand = (ch, s = 1) => () => ch.handWorld(s);
const SH = [
  sh(0.0, "town", hh(giant, -6), 0.0, 30, -6.5, { dd: -3, fov: 50, punch: 0.25 }),   // hook: the monster from frame 1
  sh(T.zombie - 0.72, "town", V3(0, 11, -138), 0.28, 36, -8.8, { dd: -5, dyaw: -0.12, fov: 40 }),
  sh(T.zombie, "town", hh(giant, -1), -0.15, 34, -7, { dd: -4, whip: 1, fov: 34 }),
  sh(T.except, "town", hh(hero), 0.1, 2.2, 0.08, { dd: -0.7, whip: -1, fov: 36 }),
  rw(3.95, "town", V3(-4, 5, -78), V3(-3, 4, -84), V3(0, 13, -138), V3(0, 15, -138), { fov: 46 }),
  sh(4.42, "town", () => giant.head.getWorldPosition(V3(0, 0, 0)).add(V3(0, 2.7, 0)), 0.3, 36, -6, { dyaw: 0.3, whip: 1, fov: 40 }),
  rw(4.95, "town", V3(6.5, 1.1, -96), V3(5, 1.6, -97), V3(0, 2.2, -112), V3(0, 2.6, -112), { fov: 50 }),
  sh(T.bite - 0.02, "town", V3(3.45, 1.75, -100.3), 0.2, 4.6, 0.3, { dd: -0.6, fov: 38 }),
  sh(T.DANCE - 0.05, "town", hh(X[0]), 0.35, 2.6, -0.7, { whip: 1, fov: 42, dyaw: 0.4 }),
  sh(T.DANCE + 0.42, "town", V3(0, 2, -112), 0.9, 26, 12, { dyaw: -0.45, dd: -3, fov: 44 }),
  rw(T.started, "town", V3(7, 4.5, -103), V3(5, 4, -106), V3(-26, 13, -116), V3(-26, 15, -115), { fov: 44 }),
  sh(T.him - 0.25, "town", hh(doc), 0.2, 2.6, 0.05, { dd: -1.0, fov: 34 }),
  sh(9.57, "town", hh(doc), -0.35, 1.9, -0.45, { roll: 0.16, dyaw: 0.2, fov: 40 }),
  sh(T.hold, "town", hh(doc), 0.22, 7.2, 0.5, { dd: -1.5, fov: 38 }),
  sh(T.still, "town", hh(victim), PI + 0.05, 1.8, 0.1, { whip: -1, dd: -0.3, fov: 36 }),
  sh(T.one, "town", hand(doc, 1), 0.9, 1.9, 0.15, { dyaw: 0.25, fov: 38 }),
  sh(T.shot - 0.25, "town", V3(0, 1.45, -0.9), PI / 2, 3.6, 0.1, { whip: 1, fov: 40 }),
  sh(T.andYou, "town", hh(victim), PI - 0.1, 2.1, 0.05, { dd: -0.5, fov: 38 }),
  sh(T.dance, "town", body(victim, 1.0), PI + 0.7, 4.2, 0.8, { dyaw: -1.5, fov: 42 }),
  sh(T.forever, "town", body(victim, 1.0), PI, 6, 1.5, { dh: 6, dd: 4, fov: 42 }),
  sh(T.neighbors, "town", V3(-11.8, 1.4, -5.3), PI / 2, 6.5, 0.5, { dd: -1.5, fov: 38 }),
  sh(T.teacher, "town", body(teacher, 1.1), -PI / 2 + 0.2, 4.8, 0.3, { dd: -1, fov: 38 }),
  sh(T.mom, "town", hh(mom), PI / 2 - 0.15, 2.6, 0.1, { dd: -0.5, fov: 36 }),
  sh(T.mom + 0.72, "town", hh(hero), -PI / 2 + 0.1, 1.8, 0.05, { dd: -0.35, fov: 34 }),
  sh(T.but, "town", body(doc, 1.2), PI + 0.1, 4.2, -0.6, { whip: 1, fov: 46 }),
  sh(T.me - 0.05, "town", hh(hero), 0.12, 1.7, 0.02, { dd: -0.4, fov: 34 }),
  sh(T.fought, "town", V3(-4, 1.5, -15.1), PI / 2, 3.7, 0.3, { whip: -1, fov: 40 }),
  sh(22.73, "town", hh(hero), 0.6, 3.1, 0.1, { dyaw: 0.35, fov: 38 }),
  sh(T.imp, "town", hh(doc), PI + 1.0, 1.9, 0.0, { whip: 1, dd: -0.3, fov: 36 }),
  sh(T.why, "town", V3(-4, 1.45, -15.1), -PI / 2, 3.2, 0.2, { fov: 40, dd: -0.4 }),
  sh(T.work, "town", hh(doc), PI - 1.0, 2.2, -0.3, { roll: 0.2, fov: 38 }),
  sh(T.because, "town", body(hero, 1.3), -0.4, 3.6, -0.3, { whip: -1, fov: 40 }),
  sh(T.strongest, "town", V3(-4, 2.6, -16), 0.12, 7, -2.4, { dd: -1.2, fov: 46 }),
  sh(T.andIve, "town", () => hero.handWorld(1).lerp(hero.headWorld(), 0.35), 0.15, 2.2, 0.1, { whip: 1, fov: 36 }),
  sh(T.anti, "town", hand(hero, 1), 0.45, 1.5, 0.15, { dd: -0.2, fov: 34 }),
  sh(T.then, "town", hh(doc), 0.05, 1.9, -0.25, { roll: -0.14, fov: 36 }),
  sh(T.boy, "town", hh(doc), 0.3, 1.35, -0.1, { fov: 34 }),
  rw(T.against, "town", V3(0.5, 1.6, -23.5), V3(7, 15, -12), V3(0, 2, -28), V3(0, 3, -52), { fov: 46 }),
  sh(T.army, "town", V3(0, 1.7, -36), 0.35, 6, -0.9, { dd: -1.5, fov: 52 }),
  sh(T.thousand, "town", hh(hero), 0.28, 3.4, 0.45, { dd: -0.5, fov: 42 }),
  sh(T.oneOf, "town", hh(hero), PI, 1.6, 0.0, { dd: -0.25, fov: 34 }),
  sh(T.lets, "town", hh(hero), PI + 0.3, 1.3, -0.1, { whip: 1, fov: 34 }),
  rw(DROP, "town", V3(7.5, 0.6, -21.5), V3(6, 0.9, -23), V3(0, 2.2, -30), V3(0, 2.4, -30), { fov: 54 }),
  sh(DROP + 0.5, "town", body(hero, 1.0), PI, 4, 0.5, { dyaw: 1.2, fov: 44 }),
  rw(T.moon, "town", V3(10.6, 3.6, -30), V3(10.6, 3.6, -32.5), V3(0, 0.9, -37), V3(0, 0.9, -39), { fov: 50, whip: -1 }),
  sh(T.moon + 0.55, "town", V3(0, 0.5, -33.5), 0.6, 3.2, 0.25, { dyaw: 0.3, fov: 40 }),
  sh(T.flip, "town", () => hero.body.getWorldPosition(V3(0, 0, 0)).add(V3(0, 0.6, 0)), PI / 2, 5.6, -0.6, { whip: -1, fov: 50, dyaw: 0 }),
  sh(T.worm, "town", V3(0, 0.5, -40), 0.3, 10, 7.5, { dyaw: 0.2, fov: 44 }),
  sh(T.worm + 0.55, "town", V3(0, 0.6, -34.5), 0.55, 4, 0.7, { dyaw: -0.2, fov: 42 }),
  sh(T.back, "town", () => hero.body.getWorldPosition(V3(0, 0, 0)), PI / 2 + 0.3, 3.3, 0.3, { whip: 1, fov: 42 }),
  sh(T.BACK, "town", V3(0, 1.4, -19), PI - 0.4, 3.6, 0.2, { dyaw: 0.9, fov: 44 }),
  sh(42.95, "town", V3(0, 2, -30), 0.45, 12, 3, { dyaw: -0.2, fov: 44 }),
  sh(T.nobody - 0.7, "town", body(doc, 1.2), 0.2, 3.3, 0.2, { whip: 1, fov: 42 }),
  sh(T.nobody, "town", body(doc, 0.8), -0.3, 4.2, -0.4, { fov: 46 }),
  rw(T.beats, "town", V3(1.7, 1.2, -18.5), V3(1.9, 1.5, -17.5), V3(0, 4, -60), V3(0, 5, -60), { fov: 40 }),
  sh(T.moves, "town", hh(doc), 0.3, 1.8, -0.2, { fov: 36 }),
  sh(T.so, "town", hh(hero), PI + 0.25, 2.2, 0.15, { whip: -1, fov: 38 }),
  sh(T.antiFall, "town", () => vialFree.position.clone(), 0.3, 1.6, -0.4, { fov: 40 }),
  sh(T.right, "town", () => vialFree.position.clone(), -0.4, 2.2, 0.7, { fov: 42 }),
  rw(IMPACT, "town", V3(15, 19, -5), V3(17, 22, -2), V3(0, 0, -30), V3(0, 0, -34), { fov: 52 }),
  rw(IMPACT + 0.7, "town", V3(6, 1.0, -22), V3(5, 1.2, -24), V3(0, 1.6, -40), V3(0, 1.8, -42), { fov: 48 }),
  sh(T.stopped, "town", V3(0, 1.6, -34.5), 0.2, 6.5, 0.2, { dd: -2, fov: 42 }),
  sh(T.blinked, "town", hh(X[1]), 0.0, 1.45, 0.0, { dd: -0.2, fov: 34 }),
  sh(T.human, "town", V3(0, 2, -40), 0.15, 17, 6, { dd: -2, fov: 46 }),
  sh(T.human + 0.75, "town", V3(0, 1.6, -34), -0.3, 5, -0.4, { dyaw: 0.3, fov: 46 }),
  sh(T.evenMom - 0.65, "town", hh(hero), PI, 1.9, 0.05, { fov: 36 }),
  sh(T.evenMom, "town", V3(0.1, 1.7, -20.6), PI / 2 + 0.6, 3.4, 0.6, { dd: -0.4, fov: 38 }),
  sh(T.evenDoc, "town", hh(doc), 0.2, 2.1, 0.0, { whip: 1, fov: 38 }),
  rw(T.now, "town", V3(0, 3, -12), V3(0, 21, 4), V3(0, 3, -40), V3(0, 9, -100), { fov: 46 }),
  sh(T.dances, "town", V3(0, 1.8, -31), 0.6, 7, -0.5, { dyaw: -0.5, fov: 46 }),
  sh(T.because2, "town", V3(0, 11, -138), 0.2, 40, -8, { dd: -4, fov: 42 }),
  rw(T.well, "town", V3(-7.6, 1.3, 27.5), V3(-8.2, 1.2, 26.5), V3(-11.5, 0.8, 22), V3(-11.5, 0.8, 22), { fov: 40 }),
  sh(T.almost, "town", hh(last), 0.58, 2.4, 0.05, { dd: -0.5, fov: 36 }),
  sh(T.almost + 0.85, "town", body(last, 1.0), 0.58, 3.6, 0.8, { dd: -1.2, fov: 42 }),
];

// ---------------------------------------------------------------- look: flashes, lines, tints, freezes, shake
const F = (t, at, len = 0.18, a = 1) => (t >= at && t < at + len ? a * (1 - (t - at) / len) : 0);
function look(t) {
  if (window.__brk) { const k = Math.abs(Math.sin(Math.PI * beat(t))); return { vig: 0.4, flash: F(t, BRK_AT, 0.15, 0.6), lines: 0.35 + 0.3 * k, shake: 0.18 * k }; }
  const L = { vig: 0.35 };
  if (t >= T.started && t < T.neighbors) { L.tint = "#2f6b1f"; L.tintA = 0.16; L.vig = 0.65; }
  if (t >= T.neighbors && t < T.but) { L.tint = "#2a3a6a"; L.tintA = 0.3; L.vig = 0.6; }
  if (t >= 22.73 && t < T.imp - 0.05) { L.warp = 22.76; L.tint = "#ffb52e"; L.tintA = 0.14; L.lines = 0.85; }
  if (t >= T.flip + 0.3 && t < T.flip + 0.62) { L.warp = T.flip + 0.3; L.lines = 0.9; L.tint = "#ffb52e"; L.tintA = 0.12; }
  let fl = Math.max(F(t, 0, 0.2, 0.9), F(t, T.zombie, 0.15, 0.6), F(t, T.DANCE, 0.2), F(t, 7.62, 0.12, 0.9), F(t, 8.3, 0.1, 0.7), F(t, T.shot + 0.02, 0.2, 0.8), F(t, 22.73, 0.22), F(t, T.strongest + 0.45, 0.2, 0.7),
    F(t, DROP, 0.25), F(t, T.flip + 0.3, 0.15, 0.6), F(t, T.BACK, 0.2), F(t, T.nobody + 0.25, 0.2, 0.7), F(t, IMPACT, 0.6), F(t, T.human, 0.35, 0.8), F(t, T.army, 0.15, 0.5));
  if (fl) { L.flash = fl; L.flashColor = t > 7.5 && t < 9 ? "#d8ffc0" : t >= T.shot && t < T.shot + 0.3 ? "#b6ff7a" : t >= IMPACT && t < IMPACT + 1 ? "#fff3c0" : t >= T.human && t < T.human + 0.5 ? "#ffe27a" : "#ffffff"; }
  const ln = Math.max(F(t, T.DANCE, 0.8, 0.8), F(t, T.but, 1.0, 0.7), F(t, T.strongest + 0.4, 0.9, 0.8), F(t, DROP, 1.2, 0.9), F(t, T.BACK, 0.7, 0.8), F(t, T.nobody + 0.25, 0.6, 0.6), F(t, IMPACT, 1.0, 1), F(t, T.human, 0.9, 0.7));
  L.lines = Math.max(L.lines || 0, ln);
  L.shake = Math.max(F(t, 0, 0.5, 0.3), F(t, 22.73, 0.35, 0.12), F(t, T.army - 0.1, 1.2, 0.18), F(t, IMPACT, 1.0, 0.5), F(t, DROP, 0.4, 0.12), F(t, T.strongest + 0.4, 0.4, 0.12), F(t, 4.92, 0.3, 0.25));
  if (t >= T.well) { L.tint = "#1a1030"; L.tintA = 0.35; L.vig = 0.75; }
  return L;
}

const BRK_SH = [
  sh(BRK_AT, "town", hh(giant, -7), 0.05, 30, -8, { dd: -5, fov: 52 }),
  sh(BRK_AT + 0.5, "town", hh(giant, -4), 0.75, 34, -11, { dyaw: -0.35, fov: 42 }),
];
run2({ renderer, cam, S, SH, DUR, pose, look, insert: { at: BRK_AT, len: BRK_LEN, SH: BRK_SH } });
