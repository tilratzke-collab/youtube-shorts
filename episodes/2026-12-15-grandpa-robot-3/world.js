// Grandpa vs. the Robot – Part 3: the clock tower. Pure function of t, timed to words.json.
import * as B from "./lib/blockworld.js";
import * as P from "./lib/props.js";
import { buildWorld } from "./lib/grandpa.js";
import { shot, raw, run, face, at, path } from "./lib/shots.js";
const { THREE, V3, seg, eio, eout, eback, clamp, lerp } = B;
const DUR = 57.2, PI = Math.PI;
const { renderer, cam } = B.createStage();
const { S, H, C } = buildWorld();
const G = C.grandpa, K = C.kid, M = C.mayor, R = C.robot, X = C.crowd, T = S.town, TW = S.tower;

// ---------------------------------------------------------------- set dressing
const SY = H.stageY, CLOCK = H.clockPos.clone(), BELL = H.bellPos.clone();
const RPOS = at(-3, -64.9, SY);
const rings = [0, 1, 2].map(() => { const m = B.mesh(new THREE.TorusGeometry(1, 0.08, 8, 40), new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, depthWrite: false }), T); m.visible = false; return m; });
const rings2 = [0, 1].map(() => { const m = B.mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, depthWrite: false }), TW); m.rotation.x = PI / 2; m.visible = false; return m; });
const conf = B.confetti(T, { n: 220 }), conf2 = B.confetti(T, { n: 160, seed: 9 });
const sparks = [0, 1, 2].map((k) => B.marker(TW, "✦", { color: k ? "#ffe36a" : "#ffffff", size: 0.22 }));
const bang = B.marker(TW, "!", { color: "#ffd84a", size: 0.5 });
const heart = B.marker(T, "♥", { color: "#ff6b9a", size: 0.6 });
const plaque = B.sign(TW, "WINTER & SONS · CLOCKMAKERS · 1889", { w: 2.6, h: 0.32, bg: "#b08a3a", fg: "#3a2a10", border: "#6b5020", size: 0.48 }); plaque.position.set(0, 0.62, -2.48);
const spoonOnBench = P.spoon(); TW.add(spoonOnBench); spoonOnBench.visible = false;
const wsToaster2 = H.wsToaster;
const gsIn = (x, z) => H.gshop.localToWorld(V3(x, 0, z));
const G_IN = gsIn(-2.4, 0.5), R_IN = gsIn(-0.2, 0.1);
H.shop_queue = [];

// gears: stuck until the new gear is in; then tick-tock steps
const RUN0 = 30.92, BEAT = 0.76;
const steps = (t) => { if (t < RUN0) return 0; const k = (t - RUN0) / BEAT, n = Math.floor(k); return n + eback(clamp((k - n) / 0.25)); };

// ---------------------------------------------------------------- shots
const head = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy, 0));
const SH = [
  shot(0.0, "town", head(R, -0.1), PI, 3.2, 0.3, { dd: -0.4 }),
  shot(1.31, "town", V3(-3, 2.4, -64.9), PI + 0.5, 5.2, 0.4, { dyaw: -0.25 }),
  shot(2.35, "town", head(R, -0.4), PI - 0.3, 2.2, 0.1, { dd: -0.3 }),
  shot(3.6, "town", CLOCK, 0.1, 14, -3, { dd: -3, dh: 1 }),
  shot(4.71, "tower", V3(0, 0.75, -2.48), 0.1, 4.6, 0.1, { dd: -0.8 }),
  shot(6.7, "town", V3(-3, 2.3, -64.9), PI + 0.25, 6.2, 1.2, { dyaw: 0.4 }),
  shot(8.0, "town", head(R, -0.4), PI, 2.4, 0.2, { dyaw: 0.3 }),
  shot(8.91, "tower", () => G.root.position.clone().add(V3(0, 1.4, 0)), PI / 2 + 0.3, 4.2, 0.6, { dyaw: 0.2 }),
  shot(10.02, "tower", () => G.root.position.clone().add(V3(0, 1.6, 0)), 0.2, 4.6, 2.2, { dd: -0.5 }),
  shot(10.85, "tower", () => K.root.position.clone().add(V3(0, 1.2, 0)), PI / 2 + 0.5, 3.4, 0.8, { dyaw: -0.2 }),
  shot(12.04, "tower", V3(0, 2.4, -1.5), 0.25, 8.2, 1.8, { dd: -1.2, dyaw: -0.15, fov: 44 }),
  shot(13.09, "tower", V3(0.8, 3.0, -2.3), -0.35, 4.2, 0.6, { dyaw: 0.25 }),
  shot(14.06, "tower", () => G.headWorld().add(V3(0, -0.3, 0)), PI / 2 + 0.2, 3.2, 0.2, { dd: -0.4 }),
  shot(14.99, "tower", () => G.headWorld().add(V3(0, -0.15, 0)), PI / 2 - 0.25, 2.1, 0.1, { dd: -0.3 }),
  shot(16.22, "tower", () => G.headWorld().add(V3(0, -0.15, 0)), PI / 2 + 0.1, 2.3, 0.0, { dd: -0.5 }),
  shot(17.0, "tower", () => K.headWorld().add(V3(0, -0.3, 0)), 2.3, 2.6, 0.2, { dd: -0.3 }),
  shot(18.05, "tower", () => G.headWorld().add(V3(0, -0.15, 0)), PI / 2 - 0.1, 2.0, 0.0, { dd: -0.3 }),
  shot(19.38, "tower", H.gearSlot, -0.3, 1.8, 0.1, { dd: -0.5 }),
  shot(20.72, "tower", () => G.handWorld(1).add(V3(0, 0.1, 0)), 0.5, 1.4, 0.15, { dd: -0.3 }),
  shot(22.33, "tower", () => G.headWorld().add(V3(0, -0.5, 0)), -0.4, 2.8, 0.2, { dyaw: 0.2 }),
  shot(23.26, "tower", () => G.handWorld(-1).add(V3(0, 0.15, 0)), -0.2, 1.4, 0.1, { dd: -0.2 }),
  shot(24.73, "tower", V3(2.45, 1.3, 1.0), 0.45, 1.6, 0.35, { dyaw: -0.15 }),
  shot(25.67, "tower", V3(2.45, 1.4, 1.0), -0.5, 1.6, 0.3, { dyaw: 0.15 }),
  shot(26.52, "tower", V3(2.45, 1.3, 1.0), 0.9, 1.9, 0.6, { dyaw: -0.2 }),
  shot(27.5, "tower", V3(1.8, 2.0, 0.2), 0.0, 6.5, 2.0, { dyaw: 0.8, dd: -1.5, fov: 44 }),
  shot(29.02, "tower", H.gearSlot, -0.55, 1.5, 0.05, { dd: -0.3 }),
  shot(30.92, "tower", V3(0, 1.8, -2.3), 0.0, 4.8, 0.4, { dd: -0.6 }),
  shot(31.68, "tower", V3(0, 1.0, -2.0), -0.5, 2.8, 0.3, { dd: -0.4 }),
  shot(32.47, "town", CLOCK, 0.0, 6.2, -0.4, { dd: -1.2 }),
  shot(33.77, "tower", V3(0.6, 7.8, -0.6), 0.6, 7.5, -3.5, { dyaw: -0.3, fov: 44 }),
  shot(34.81, "town", V3(0, 21, -84), 0.1, 26, -14, { dd: -4, dh: 2, fov: 42 }),
  shot(36.25, "tower", () => K.headWorld().add(V3(0, -0.3, 0)), 0.35, 2.6, 0.2, { dd: -0.3 }),
  shot(37.06, "town", V3(-2, 1.3, -60), PI + 0.15, 12, 2.5, { dd: -2 }),
  shot(38.31, "town", head(X[2], -0.3), PI + 0.3, 2.6, 0.0, { dd: -0.3 }),
  shot(39.92, "town", V3(0, 1.4, -62), PI + 0.4, 14, 5, { dyaw: -0.4, dh: 1 }),
  shot(40.6, "town", head(X[5], -0.3), PI + 0.2, 2.6, 0.0, { dyaw: 0.2 }),
  shot(41.08, "town", () => R.root.position.clone().add(V3(0, 1.6, 0)), PI / 2 + 0.6, 7.5, 1.0, { dyaw: -0.3 }),
  shot(42.19, "town", () => G.headWorld().add(V3(0, -0.4, 0)), -0.3, 3.4, 0.3, { dd: -0.4 }),
  shot(43.04, "town", head(R, -0.2), 2.75, 3.2, 0.3, { dd: -0.6 }),
  shot(44.26, "town", head(R, 0), 2.85, 2.0, 0.0, { dd: -0.3 }),
  shot(45.27, "town", H.rFront.clone().add(V3(0, 2.5, 0)), -PI / 2 + 0.3, 11, 0.5, { dd: -2.5 }),
  shot(46.39, "town", H.rFront.clone().add(V3(0, 2.0, 0)), -PI / 2 - 0.2, 5.0, -0.6, { dd: -0.8 }),
  shot(47.61, "shop", V3(-0.2, 1.8, -1.6), 0.3, 5.0, 0.6, { dd: -1 }),
  shot(48.49, "shop", head(R, -0.4), -0.3, 2.6, 0.1, { dd: -0.3 }),
  shot(49.29, "shop", V3(0.3, 1.9, -1.9), -0.1, 6.2, 0.5, { dyaw: 0.25 }),
  shot(50.59, "town", () => K.root.position.clone().add(V3(0, 1.2, 0)), PI / 2 + 0.75, 5.5, 0.8, { dyaw: -0.3 }),
  shot(51.6, "town", V3(-9, 1.7, 1.2), PI / 2 + 0.05, 5.2, 0.1, { dd: -0.8 }),
  shot(52.59, "town", () => K.headWorld().add(V3(0, -0.3, 0)), -PI / 2 + 0.3, 2.4, 0.1, { dd: -0.2 }),
  shot(53.6, "town", V3(-9, 3.4, 0.5), PI / 2 + 0.55, 10, 1.5, { dd: 4, dh: 2.5, dyaw: 0.2 }),
];

// ---------------------------------------------------------------- poses
function crowdStand(t, i) {
  // standing in the square, facing the tower (looking up) – rows behind the benches area
  const row = Math.floor(i / 6), col = i % 6;
  return at(-6 + col * 2.4 + (row % 2) * 1.2, -57 - row * 2.0);
}
function pose(t, sc) {
  H.hideAll(); H.tickWorld(t);
  H.stage.visible = true; H.tables.visible = true; for (const k in H.scores) H.scores[k].visible = k === "2 : 0";
  H.trophy.rotation.y = t * 0.8;
  const run = t >= RUN0, st = steps(t);
  // ----- tower mechanism
  H.gears.forEach(({ g, ratio, base }) => (g.rotation.z = base - (st * 0.26) / ratio));
  H.pendulum.rotation.z = run ? Math.sin(((t - RUN0) / BEAT) * PI) * 0.35 : 0;
  const gearOut = t >= 20.4, newIn = t >= 29.6;
  H.brokenGear.visible = !(gearOut && t >= 22.33);
  if (gearOut && t < 22.33) H.brokenGear.position.copy(G.handWorld(1).add(V3(0, 0.12, 0.05)));
  else H.brokenGear.position.copy(H.gearSlot);
  H.newGear.visible = newIn; H.newGear.position.copy(H.gearSlot).add(V3(0, 0, 0.12 * (1 - eout(seg(t, 29.6, 29.95)))));
  H.newGear.rotation.z = -st * 0.26 / (-24 / 8);
  const bellSwing = t >= 33.77 ? Math.sin((t - 33.77) * 4.2) * 0.45 * Math.exp(-(t - 33.77) * 0.12) : 0;
  H.tBell.rotation.z = bellSwing; H.towerBell.rotation.z = bellSwing;
  H.clock.set(t < 32.6 ? 11.966 : lerp(11.966, 12.0, eback(seg(t, 32.6, 33.6))));
  H.tclock.set(t < 32.6 ? 11.966 : lerp(11.966, 12.0, eback(seg(t, 32.6, 33.6))));
  rings.forEach((m, k) => { const u = ((t - 33.8) * 0.7 + k / 3) % 1; m.visible = t >= 33.8 && t < 37.0; m.position.copy(BELL); m.scale.setScalar(2 + u * 14); m.material.opacity = 0.7 * (1 - u); });
  rings2.forEach((m, k) => { const u = ((t - 33.8) * 0.9 + k / 2) % 1; m.visible = t >= 33.8 && t < 37.0; m.position.set(0.6, 8.2, -0.6); m.scale.setScalar(1.2 + u * 4); m.material.opacity = 0.6 * (1 - u); });
  const work = (a, b) => t >= a && t < b;
  sparks.forEach((s, k) => { s.visible = (work(24.73, 25.6) || work(26.52, 27.4) || work(27.5, 29.0)) && ((t * 14 + k) | 0) % 2 === 0; s.position.set(2.45 + Math.sin(t * 37 + k) * 0.25, 1.35 + Math.abs(Math.cos(t * 29 + k)) * 0.3, 1.0 + Math.sin(t * 23 + k * 2) * 0.2); });
  bang.visible = work(19.38, 20.72); bang.position.copy(H.gearSlot).add(V3(0, 0.55 + Math.sin(t * 8) * 0.05, 0.2));
  H.towerLantern.intensity = 0;
  // ----- town: robot, crowd, mayor
  if (sc === "town") {
    const inSquare = t < 45.27;
    if (inSquare) {
      H.place(R, "town");
      let p = { t, pos: RPOS, rotY: PI, screen: "noblue", arms: "tuck", headPitch: -0.2 };
      if (t >= 1.31 && t < 2.35) p = { ...p, screen: "error", arms: "flail" };
      if (t >= 2.35 && t < 6.7) p = { ...p, screen: "sad", tilt: 0.15, headPitch: 0.25 };
      if (t >= 6.7 && t < 8.91) p = { ...p, spin: (t - 6.7) * 9, screen: "dizzy", arms: "flail", rotY: PI + (t - 6.7) * 2 };
      if (t >= 8.91) p = { ...p, screen: "sad", rotY: PI, headPitch: -0.3 };
      if (t >= 32.47) p = { ...p, screen: "wow", headPitch: -0.55 };
      if (t >= 39.92) p = { ...p, screen: "happy", arms: "up", headPitch: -0.3 };
      if (t >= 41.08) { const A = at(-3, -63.6, 0), Bp = at(-0.6, -73.6, 0); const u = eio(seg(t, 41.08, 42.6)); p = { ...p, pos: A.clone().lerp(Bp, u), rotY: face(A, Bp), roll: u * 10.3, arms: "tuck", screen: "eyes", headPitch: 0 };
        if (t >= 42.6) p = { ...p, rotY: face(Bp, at(0.9, -76.4)) + 0.2, screen: t < 44.26 ? "eyes" : "teach", arms: t < 44.26 ? "bow" : "idle", lean: t < 44.26 ? 0.25 : 0 }; }
      R.set(p);
      // stage remains: robot drives down the front steps (no steps modelled; it just glides off the stage)
      if (t >= 41.08) R.root.position.y = lerp(SY, 0, eio(seg(t, 41.3, 41.9)));
      X.forEach((c, i) => {
        H.place(c, "town");
        const pos = crowdStand(t, i);
        let p = { pos, rotY: PI + (pos.x * -0.02), face: "sad", head: [0, -0.35], bob: Math.sin(t * 2 + i) };
        if (t < 8.91) p = { ...p, face: i % 2 ? "worried" : "sad", head: [Math.sin(t + i) * 0.2, 0] };
        if (t >= 32.47) p = { ...p, face: "shock", head: [0, -0.55] };
        if (t >= 37.06) p = { ...p, face: "shock", head: [0, -0.5], bob: 0 };
        if (t >= 39.92) p = { ...p, ...B.cheer(t, i), head: [0, -0.3] };
        if (t >= 42.19) p = { ...p, ...B.cheer(t, i), rotY: face(pos, at(0.5, -76)), head: [0, 0] };
        c.set(p);
      });
      H.place(M, "town");
      M.set({ pos: at(1.2, -62.2, SY), rotY: t >= 32.47 ? PI : 0.4, face: t >= 39.92 ? "cheer" : t >= 32.47 ? "shock" : "worried", head: [0, t >= 32.47 ? -0.5 : 0], r: t >= 39.92 ? [2.8, 0.5] : B.ARMS.down, l: t >= 39.92 ? [2.8, 0.5] : B.ARMS.down });
      if (t >= 41.08) {
        H.place(G, "town"); H.place(K, "town");
        const gp = at(0.9, -76.4);
        G.set({ pos: gp, rotY: face(gp, R.root.position), face: t < 44.26 ? "happy" : "proud", r: t >= 44.6 ? [1.4, 0.1] : B.ARMS.down, show: { hammer: true } });
        K.set({ pos: at(2.4, -76.0), rotY: face(at(2.4, -76.0), R.root.position) - 0.3, face: "cheer", r: [2.6 + Math.sin(t * 8) * 0.2, 0.5] });
      }
      heart.visible = t >= 44.26 && t < 45.27; heart.position.copy(R.headWorld()).add(V3(0.5, 0.8 + (t - 44.26) * 0.4, 0));
    } else {
      H.shutter.visible = true; H.neon.material.color.set("#333333");
      // street: grandpa + robot inside the shop, kid walks past, queue at Grandpa's door
      H.place(G, "town"); H.place(R, "town"); H.place(K, "town");
      G.set({ pos: G_IN, rotY: PI / 2 - 0.5, face: "happy", r: [1.5, 0.2], show: { hammer: false }, l: B.ARMS.down, head: [0.3, 0] });
      R.set({ t, pos: R_IN, rotY: PI / 2 + 0.5, screen: "happy", arms: "work", lean: 0.1 });
      const kp = path(t, 50.59, 52.4, at(-6.1, -6), at(-6.4, 1.7), (u) => u);
      let kpose = { pos: kp, rotY: 0, face: "happy", ...B.walkCycle(t, 1.1, 0.5), head: [-0.7, 0] };
      if (t >= 51.9) kpose = { ...kpose, rotY: -PI / 2 + 0.5, face: "cheer", r: [2.6 + Math.sin(t * 9) * 0.25, 0.9], l: B.ARMS.down, ll: 0, rl: 0, hop: 0, head: [0, 0] };
      K.set(kpose);
      for (let i = 0; i < 7; i++) { const c = X[i]; H.place(c, "town"); c.set({ pos: at(-7.9 + (i % 2) * 0.25, -3.6 - i * 1.3), rotY: 0, face: "happy", bob: Math.sin(t * 2 + i), head: [Math.sin(t * 1.1 + i) * 0.3, 0], show: i % 2 ? { toaster: true } : {}, l: i % 2 ? [0.9, 0.1] : B.ARMS.down }); }
      H.doorbell.rotation.z = Math.sin(t * 14) * 0.4 * (Math.sin(t * 1.3) > 0 ? 1 : 0.2);
    }
  }
  if (sc === "tower") {
    H.place(G, "tower"); H.place(K, "tower");
    // stairs: y -7 at z 4.2 → y 0 at z -0.8, x -3.4
    const stair = (u) => V3(-3.4, lerp(-7, 0, u), lerp(4.4, -1.0, u));
    let gp = { pos: at(-0.4, -1.4), rotY: PI, face: "determined", show: {} };
    if (t < 12.04) { const u = seg(t, 8.0, 11.0); const pos = u < 1 ? stair(u) : path(t, 11.0, 12.0, stair(1), at(-1.4, -1.2), (v) => v); gp = { ...gp, pos, rotY: PI, ...B.walkCycle(t, 0.9, 0.5), face: "determined" }; }
    if (t >= 12.04 && t < 14.06) gp = { ...gp, pos: path(t, 12.04, 13.5, at(-1.4, -1.2), at(0.85, -1.65)), rotY: PI - 0.3, face: "neutral", head: [0.3 * Math.sin(t * 1.5), -0.3], ...(t < 13.5 ? B.walkCycle(t, 0.8, 0.4) : {}) };
    if (t >= 14.06 && t < 19.38) gp = { ...gp, pos: at(0.85, -1.68), rotY: PI - 0.25, lean: 0.35, tilt: -0.1, head: [-1.3, 0.1], headTilt: 0.4, face: t < 16.22 ? "neutral" : t < 18.05 ? "sleep" : "happy", l: [0.9, 0.1], r: [1.3, -0.2] };
    if (t >= 19.38 && t < 22.33) gp = { ...gp, pos: t < 20.4 ? at(2.1, -1.5) : at(1.3, -1.6), rotY: PI - 0.2, face: "happy", r: t >= 20.4 ? [1.3, 0.1] : [1.7, 0.05], head: [0, 0.2] };
    if (t >= 20.72 && t < 22.33) gp = { ...gp, rotY: 0.2, r: [1.5, 0.05], head: [0.1, 0.35], face: "happy" };
    if (t >= 22.33 && t < 29.02) {
      gp = { ...gp, pos: at(2.45, 0.05), rotY: 0.0, face: "determined", head: [0, 0.4], lean: 0.15 };
      if (t < 24.73) gp = { ...gp, show: { spoon: t >= 23.26 }, l: t >= 23.26 ? [lerp(0.3, 1.6, eback(seg(t, 23.26, 23.7))), 0.1] : [0.2, 0.3], face: "happy", head: [0, 0.2] };
      else if (t < 25.67) gp = { ...gp, show: { file: true }, r: [1.25, -0.15 + Math.sin(t * 22) * 0.25], l: [1.1, -0.1] };
      else if (t < 26.52) gp = { ...gp, show: { pliers: true }, r: [1.2, -0.2 + Math.sin(t * 6) * 0.15], l: [1.2, -0.25], tilt: Math.sin(t * 6) * 0.05 };
      else if (t < 27.5) gp = { ...gp, show: { hammer: true }, r: [1.3 + Math.max(0, Math.sin(t * 15)) * 0.7, 0.1], l: [1.1, -0.1] };
      else { const k = Math.floor(t * 3) % 3; gp = { ...gp, show: k === 0 ? { file: true } : k === 1 ? { hammer: true } : { pliers: true }, r: [1.3 + Math.sin(t * 30) * 0.3, -0.1 + Math.cos(t * 27) * 0.2], l: [1.1, -0.1], bob: Math.sin(t * 40) }; }
    }
    if (t >= 29.02 && t < 33.77) gp = { ...gp, pos: at(1.25, -1.6), rotY: PI - 0.1, face: t < 30.92 ? "determined" : "proud", show: { gear: t < 29.6 }, r: t < 29.95 ? [1.45, -0.1] : B.ARMS.down, head: [0, 0.15] };
    if (t >= 33.77) gp = { ...gp, pos: at(0.9, -1.2), rotY: 0.3, face: "laugh", head: [0, -0.4], r: [2.7, 0.5], l: [2.7, 0.5] };
    G.set(gp);
    // kid
    let kp = { pos: at(-1.8, 0.3), rotY: PI - 0.5, face: "worried", show: {} };
    if (t < 13.0) { const u = seg(t, 10.0, 12.6); const pos = u < 1 ? stair(u) : at(-2.1, -0.6); kp = { ...kp, pos, rotY: PI, ...(u < 1 ? B.walkCycle(t + 0.3, 1.0, 0.5) : {}), face: "worried", head: [Math.sin(t * 2) * 0.3, -0.2] }; }
    else if (t < 22.33) kp = { ...kp, pos: at(-0.9, -0.2), rotY: face(at(-0.9, -0.2), V3(0.9, 0, -1.6)), face: t >= 18.05 ? "happy" : "worried", ll: t >= 16.22 && t < 18.05 ? Math.max(0, Math.sin(t * 10)) * 0.25 : 0, l: [0.2, 0.2], r: t >= 16.22 && t < 18.05 ? [2.6, -0.2] : [0.2, 0.2] };
    else if (t < 29.02) kp = { ...kp, pos: at(1.3, 1.6), rotY: face(at(1.3, 1.6), V3(2.45, 0, 1.0)), face: t >= 27.5 ? "sleep" : "happy", head: [0, 0.2], lean: t >= 27.5 ? 0.15 : 0 };
    else if (t < 33.77) kp = { ...kp, pos: at(-1.7, -0.9), rotY: PI - 0.3, face: t >= 30.92 ? "cheer" : "happy", head: [0, -0.1] };
    else kp = { ...kp, pos: at(-0.6, -0.4), rotY: 0.4, face: "laugh", r: [2.8, -0.2], l: [2.8, -0.2], hop: Math.abs(Math.sin(t * 7)) * 0.15 };
    K.set(kp);
  }
  if (sc === "shop") {
    H.place(G, "shop"); H.place(R, "shop");
    R.set({ t, pos: at(-0.9, -2.2), rotY: 0, screen: t < 49.29 ? "eyes" : "happy", arms: t < 48.49 ? "point" : "work", lean: 0.12, headPitch: 0.3 });
    G.set({ pos: at(1.5, -1.8), rotY: -0.7, face: "proud", r: t < 49.29 ? [1.5, 0.05] : [2.6 + Math.sin(t * 8) * 0.2, 0.7], show: {}, head: [0.2, 0.15] });
    H.wsToaster.userData.toast.position.y = t < 49.6 ? -0.12 : -0.12 + eback(seg(t, 49.6, 49.75)) * 0.32; H.wsToaster.userData.smoke.visible = false;
  }
  conf(t, 39.92, V3(0, 6, -58), 6); conf2(t, 41.2, V3(0.5, 5, -74), 4);
}
const shake = (t) => (t >= 33.77 && t < 34.4 ? 0.06 : t >= 6.7 && t < 7.0 ? 0.03 : 0);
run({ renderer, cam, S, SH, DUR, pose, shake });
