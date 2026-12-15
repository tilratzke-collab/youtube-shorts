// Grandpa vs. the Robot – Part 2: the contest. Pure function of t, timed to words.json.
import * as B from "./lib/blockworld.js";
import * as P from "./lib/props.js";
import { buildWorld } from "./lib/grandpa.js";
import { shot, raw, run, face, at, path } from "./lib/shots.js";
const { THREE, V3, seg, eio, eout, eback, clamp, lerp } = B;
const DUR = 56.8, PI = Math.PI;
const { renderer, cam } = B.createStage();
const { S, H, C } = buildWorld();
const G = C.grandpa, K = C.kid, M = C.mayor, R = C.robot, X = C.crowd, T = S.town;

// ---------------------------------------------------------------- set dressing
H.clock.set(11.966);
const SY = H.stageY;                                    // stage floor height
const RPOS = at(-3, -64.9, SY), GPOS = at(3, -65.1, SY);
const bikes = [-3, 3].map((x) => { const b = P.bike({ color: x < 0 ? "#25c6f0" : "#e8505b" }); T.add(b); b.position.set(x, SY, -62.4); return b; });
const radios = [-3, 3].map((x) => { const r = P.radio(); T.add(r); r.position.set(x, 2.12, -63.4); return r; });
const toolboxFloor = P.toolbox(); T.add(toolboxFloor); toolboxFloor.position.set(4.6, SY, -64.2); toolboxFloor.rotation.y = -0.4;
const PARTS = []; { const q = B.rng(12); for (let i = 0; i < 14; i++) { const m = i % 3 === 0 ? B.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), ["#d4a634", "#7b838d", "#2fa86b"][i % 3], T) : B.box(T, 0.14 + q() * 0.08, 0.06, 0.1 + q() * 0.08, ["#2fa86b", "#d8323a", "#7b838d", "#3fa7ff"][i % 4]); PARTS.push([m, q() * 2 - 1, 0.6 + q() * 0.9, q() * 2 - 1, q()]); } }
const notes = [0, 1, 2].map(() => B.marker(T, "♪", { color: "#ffd84a", size: 0.45 }));
const conf = B.confetti(T), pf = B.puff(T), pf2 = B.puff(T);
const zap = [B.marker(T, "✦", { color: "#ff5a3d", size: 0.5 }), B.marker(T, "✦", { color: "#ffe36a", size: 0.4 })];
const ex = B.marker(T, "!", { color: "#ff4a3d", size: 0.9 });
const SEATS = []; for (let row = 0; row < 3; row++) for (const sx of [-1, 1]) for (const o of [-2.2, 0, 2.2]) SEATS.push(at(sx * 4.4 + o, -55 + row * 2.4 - 0.05, 0));
const KSEAT = SEATS[1];                                 // kid: front row, left bench, middle seat (x -4.4)
const crowdSeats = SEATS.filter((s) => s !== KSEAT);
const CLOCK = H.clockPos.clone();

// ---------------------------------------------------------------- shots
const head = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy, 0));
const SH = [
  shot(0.0, "town", V3(0, 2, -59), 0.35, 24, 12, { dd: -5, dh: -4, dyaw: -0.2 }),
  shot(1.26, "town", V3(0, 5.6, -66), -0.25, 13.5, -2.4, { dyaw: 0.35, dd: -1 }),
  shot(3.05, "town", V3(0, 1.0, -52.6), PI + 0.45, 12, 5.0, { dyaw: -0.25 }),
  shot(4.14, "town", V3(-2, 2.5, -59), -1.15, 19, 6, { dyaw: 0.2, dd: -2 }),
  shot(5.24, "town", V3(-3, 2.7, -64.9), 0.3, 6.5, 0.4, { dd: -1.5 }),
  shot(6.09, "town", head(R, -0.6), -0.35, 4.0, 0.2, { dyaw: 0.2 }),
  shot(6.93, "town", V3(-3, 2.6, -64.9), 0.55, 3.6, -0.9, { dyaw: -0.4, fov: 44 }),
  shot(8.24, "town", head(R, -0.35), 0.05, 2.2, 0.0, { dd: -0.3 }),
  shot(9.54, "town", () => G.root.position.clone().add(V3(0, 1.5, 0)), -0.55, 5.5, 0.6, { dyaw: 0.2 }),
  shot(10.24, "town", head(G, -0.35), -PI / 2 + 0.55, 2.8, 0.0, { dd: -0.4, dyaw: 0.4 }),
  shot(11.34, "town", () => G.handWorld(-1).add(V3(0, -0.35, 0)), 0.4, 2.8, 0.45, { dd: -0.4, dyaw: 0.2 }),
  shot(13.32, "town", head(M, -0.4), 0.1, 3.8, 0.2, { dd: -0.6 }),
  shot(14.03, "town", V3(0, 1.6, -62.6), 0.02, 16, 5, { dd: -2 }),
  shot(15.24, "town", V3(-3, 2.1, -63.3), 0.55, 3.6, 0.6, { dyaw: -0.25 }),
  shot(16.18, "town", head(R, -0.35), 0.0, 2.1, 0.0, { dd: -0.3 }),
  shot(17.24, "town", V3(3, 1.9, -63.6), -0.45, 3.8, 0.4, { dyaw: 0.25 }),
  shot(18.96, "town", V3(-4.4, 1.1, -53.4), PI + 0.2, 5.5, 1.0, { dyaw: -0.2 }),
  shot(19.6, "town", head(X[3], -0.35), PI + 0.3, 2.4, 0.0, { dd: -0.3 }),
  shot(20.14, "town", V3(8.2, 3.6, -63.5), -0.45, 6.8, 0.0, { dd: -0.8 }),
  shot(21.33, "town", V3(3, 2.45, -63.4), -0.3, 2.4, 0.35, { dd: -0.4 }),
  shot(22.54, "town", head(R, -0.5), 0.35, 3.4, 0.2, { dyaw: -0.2 }),
  shot(24.72, "town", V3(-3, 2.7, -63.6), 0.65, 5.6, 0.8, { dyaw: -0.2, dd: -0.6 }),
  shot(26.07, "town", V3(-3, 3.0, -63.4), -0.55, 3.4, 0.2, { dyaw: 0.2 }),
  shot(27.13, "town", head(R, -0.6), 0.0, 3.6, 0.1, { dd: -0.5 }),
  shot(27.87, "town", V3(3, 2.6, -63.6), -0.95, 2.4, 0.15, { dyaw: 0.15 }),
  shot(29.23, "town", head(G, -0.3), -0.45, 2.3, 0.1, { dd: -0.3 }),
  shot(30.5, "town", V3(8.2, 3.6, -63.5), -0.45, 6.2, 0.0, { dd: -0.8 }),
  shot(31.4, "town", head(R, -0.7), 0.3, 4.8, 0.8, { dyaw: -0.2 }),
  shot(32.34, "town", () => K.headWorld().add(V3(0, -0.25, 0)), PI + 0.2, 2.6, 0.1, { dd: -0.3 }),
  shot(33.42, "town", V3(-4.4, 0.7, -55), PI + 1.0, 4.0, 0.7, { dyaw: -0.15 }),
  shot(34.42, "town", head(M, -0.7), 0.05, 7.0, 0.3, { dd: -2.8 }),
  shot(35.44, "town", head(M, -0.25), -0.2, 2.2, 0.0, { dd: -0.3 }),
  shot(36.24, "town", head(M, 0.2), 0.35, 3.4, -1.4, { dyaw: 0.15, fov: 44 }),
  raw(37.61, "town", V3(2.2, 2.8, -57.5), V3(1.6, 3.4, -58.5), V3(0, 3.3, -62.8), CLOCK, 40),
  shot(38.7, "town", CLOCK, 0.05, 10, -1.5, { dd: -2.5 }),
  shot(39.45, "town", CLOCK, -0.1, 5.4, -0.5, { dd: -0.6 }),
  shot(40.33, "town", V3(-4.4, 1.2, -53.4), PI + 0.25, 6.0, 1.4, { dyaw: -0.2 }),
  raw(41.5, "town", V3(-4.6, 4.2, -61.4), V3(-4.4, 4.6, -61.8), V3(-2, 7, -72), CLOCK, 44),
  shot(42.47, "town", head(R, -0.4), PI, 2.3, 0.3, { dd: -0.3 }),
  shot(42.95, "town", head(R, 0.3), -PI / 2 - 0.2, 5.5, 0.8, { dyaw: 0.35 }),
  shot(44.57, "town", head(R, -0.35), PI + 0.1, 2.0, 0.1, { dd: -0.3 }),
  shot(46.39, "town", V3(-3, 2.3, -64.9), PI + 0.55, 5.6, 0.6, { dyaw: -0.3 }),
  shot(47.29, "town", head(R, -0.35), PI - 0.15, 1.9, 0.0, { dd: -0.3 }),
  shot(48.09, "town", V3(4.4, 1.2, -53.4), PI - 0.25, 6.0, 1.2, { dd: -1.0 }),
  shot(48.85, "town", head(G, -0.5), -0.6, 3.4, 0.2, { dd: -0.5 }),
  shot(50.04, "town", () => G.handWorld(1), 0.55, 1.8, 0.1, { dd: -0.3 }),
  raw(50.78, "town", V3(3.9, 1.7, -60.6), V3(3.7, 1.6, -61.2), V3(3, 3.4, -65.1), V3(3, 3.6, -65.1), 44),
  raw(52.9, "town", V3(9.5, 3.0, -60.5), V3(9.0, 3.4, -61.5), V3(3, 3.2, -65.1), CLOCK, 40),
];

// ---------------------------------------------------------------- poses
function seated(c, seat, extra = {}) { c.set({ pos: seat, rotY: PI, hop: -0.27, ll: 1.45, rl: 1.45, l: [0.6, 0.1], r: [0.6, 0.1], ...extra }); }
function pose(t, sc) {
  H.hideAll(); H.tickWorld(t);
  H.stage.visible = true; H.tables.visible = t >= 20.14;
  for (const k in H.scores) H.scores[k].visible = k === (t < 16.43 ? "0 : 0" : t < 27.13 ? "1 : 0" : "2 : 0");
  H.trophy.rotation.y = t * 0.8;
  // ----- audience
  const lookUp = t >= 37.0 && t < 41.5 ? -0.5 : t >= 41.5 && t < 48.85 ? -0.3 : 0;
  X.forEach((c, i) => {
    H.place(c, "town");
    const s = crowdSeats[i];
    let p = { face: "happy", bob: Math.sin(t * 2 + i), head: [Math.sin(t * 0.8 + i) * 0.15, lookUp] };
    if (t < 3.05) p = { ...p, ...B.clap(t, i), face: "happy" };
    if (t >= 6.09 && t < 9.54) p = { ...p, face: i % 3 ? "happy" : "shock" };
    if (t >= 10.24 && t < 13.32) p = { ...p, face: i % 2 ? "smug" : "neutral" };
    if (t >= 16.18 && t < 17.24) p = { ...p, ...B.clap(t, i) };
    if (t >= 18.96 && t < 20.14) p = { ...p, ...B.laugh(t, i), hop: 0 };
    if (t >= 27.13 && t < 27.87) p = { ...p, ...B.clap(t, i) };
    if (t >= 28.4 && t < 30.4) p = { ...p, face: i % 3 ? "laugh" : "smug" };
    if (t >= 30.5 && t < 32.34) p = { ...p, ...B.cheer(t, i), hop: 0 };
    if (t >= 34.42) p = { ...p, face: "neutral", l: [0.6, 0.1], r: [0.6, 0.1] };
    if (t >= 37.6) p = { ...p, face: "shock" };
    if (t >= 41.5) p = { ...p, face: "worried" };
    if (t >= 46.39) p = { ...p, face: "shock", head: [0, 0] };
    if (t >= 48.85) p = { ...p, face: "shock", head: [0.4 * Math.sign(3 - s.x), 0] };
    seated(c, s, { ...p, hop: -0.27 + (p.hop ?? 0) });
  });
  // kid
  H.place(K, "town");
  { let p = { face: t < 18.96 ? "happy" : "worried", head: [0, lookUp] };
    if (t >= 18.96 && t < 20.14) p = { ...p, face: "sad", head: [0, 0.3] };
    if (t >= 30.5) p = { ...p, face: "sad", head: [0, 0.3], l: [2.5, -0.3], r: [2.5, -0.3] };
    let seat = KSEAT;
    if (t >= 32.34 && t < 34.42) seat = KSEAT.clone().add(V3(0, -1.3 * eio(seg(t, 32.6, 34.0)), 0));
    if (t >= 34.42) p = { ...p, face: "worried", l: [0.6, 0.1], r: [0.6, 0.1], head: [0, lookUp] };
    if (t >= 46.39) p = { ...p, face: "shock" };
    seated(K, seat, p); }
  pf(t, 33.2, V3(-4.4, 0.2, -55.05), 0.9);
  // ----- mayor
  H.place(M, "town");
  { const mp = t < 34.42 ? at(0, -62.6, SY) : path(t, 34.42, 35.3, at(0, -62.6, SY), at(0, -62.1, SY));
    let p = { pos: mp, rotY: 0, face: "happy", r: B.ARMS.down, l: B.ARMS.down };
    if (t < 3.05) p = { ...p, face: "cheer", r: [2.6 + Math.sin(t * 8) * 0.2, 0.7], l: [2.6 - Math.sin(t * 8) * 0.2, 0.7] };
    if (t >= 3.05 && t < 13.32) p = { ...p, rotY: t < 9.54 ? -0.5 : 0.5, r: t < 9.54 ? B.ARMS.down : [1.5, 0.3], l: t < 9.54 ? [1.5, 0.3] : B.ARMS.down };
    if (t >= 13.32 && t < 14.6) p = { ...p, face: "cheer", r: [2.9, 0.2] };
    if (t >= 20.14 && t < 21.3) p = { ...p, face: "cheer", r: [2.9, 0.2] };
    if (t >= 34.42) p = { ...p, face: "determined" };
    if (t >= 36.24) p = { ...p, rotY: lerp(0, -0.2, eio(seg(t, 36.24, 36.6))), r: [3.05, 0.05], head: [0, -0.25], face: "determined" };
    if (t >= 38.7) p = { ...p, r: [3.05, 0.05], head: [0, -0.5], face: "worried" };
    if (t >= 41.5) p = { ...p, rotY: -0.9, r: B.ARMS.down, head: [-0.2, -0.2], face: "worried" };
    if (t >= 46.39) p = { ...p, face: "shock" };
    if (t >= 48.85) p = { ...p, rotY: 0.9, face: "shock" };
    M.set(p); }
  // ----- robot
  H.place(R, "town");
  { let p = { t, pos: RPOS, rotY: 0, screen: "eyes", arms: "idle" };
    if (t < 5.24) p.screen = "happy";
    if (t >= 6.09 && t < 6.93) p = { ...p, spin: eio(seg(t, 6.1, 6.9)) * PI * 2, screen: "smug" };
    if (t >= 6.93 && t < 8.24) p = { ...p, arms: t >= 7.42 ? "up" : "idle", screen: "happy" };
    if (t >= 8.24 && t < 9.54) p = { ...p, screen: (t * 3 | 0) % 2 ? "happy" : "eyes" };
    if (t >= 13.32 && t < 15.24) p = { ...p, pos: at(-3, -63.6, SY), screen: "smug" };
    if (t >= 15.24 && t < 17.24) p = { ...p, pos: at(-3, -63.6, SY), arms: t < 16.43 ? "work" : "up", screen: t < 16.18 ? "fast" : "9s", lean: t < 16.43 ? 0.25 : 0 };
    if (t >= 17.24 && t < 20.14) p = { ...p, pos: at(-3, -63.6, SY), arms: "idle", screen: "smug" };
    if (t >= 22.54 && t < 24.72) p = { ...p, screen: "smug", headYaw: 0.5, arms: "tuck" };
    if (t >= 24.72 && t < 27.13) p = { ...p, arms: "work", screen: "fast", lean: 0.2 };
    if (t >= 27.13 && t < 30.5) p = { ...p, arms: t < 28.4 ? "up" : "idle", screen: t < 28.4 ? "done" : "smug" };
    if (t >= 30.5 && t < 34.42) p = { ...p, arms: "up", screen: "happy", spin: Math.sin(t * 4) * 0.3 };
    if (t >= 34.42 && t < 41.3) p = { ...p, screen: t >= 37.6 ? "eyes" : "smug", headPitch: t >= 37.6 ? -0.25 : 0 };
    if (t >= 41.3) {                                    // turn round towards the clock and scan
      const turn = eio(seg(t, 41.3, 41.7));
      p = { ...p, rotY: turn * PI, headPitch: -0.55 * turn, beam: t < 44.57 ? Math.min(turn, 1) * (0.8 + 0.2 * Math.sin(t * 20)) : 0, beamPitch: -0.95, beamYaw: t >= 42.95 ? Math.sin((t - 42.95) * 5) * 0.25 : 0, screen: t < 42.95 ? "scan" : (t * 4 | 0) % 2 ? "scan" : "scan2", arms: "tuck" };
    }
    if (t >= 44.57) p = { ...p, screen: t < 45.33 ? "scan2" : t < 46.39 ? ((t * 8 | 0) % 2 ? "error" : "scan2") : t < 47.29 ? "error" : "noblue", arms: t >= 46.39 ? "flail" : "tuck", beam: 0, headPitch: -0.2 };
    if (t >= 48.85) p = { ...p, rotY: PI - 0.5, screen: "noblue", arms: "tuck", headPitch: 0, tilt: 0.12 };
    R.set(p); }
  ex.visible = t >= 46.39 && t < 48.0; ex.position.set(-3, 4.3 + Math.sin(t * 8) * 0.1, -64.9);
  zap.forEach((z, k) => { z.visible = (t >= 46.39 && t < 48.6 && ((t * 10 + k) | 0) % 2 === 0) || (t >= 15.24 && t < 16.43 && k === 1) || (t >= 24.72 && t < 27.13 && k === 1 && (t * 9 | 0) % 2 === 0); z.position.set(-3 + Math.sin(t * 31 + k) * 0.7, 2.6 + Math.cos(t * 23 + k) * 0.6, -64.4 + k * 0.3); });
  pf2(t, 46.45, V3(-3, 3.2, -64.9), 0.8);
  // ----- grandpa
  H.place(G, "town");
  { let p = { pos: GPOS, rotY: 0, face: "happy", show: {} };
    if (t < 9.54) p = { ...p, pos: at(7.5, -63.0, 0), rotY: -PI / 2, visible: true };
    if (t >= 9.54 && t < 13.32) { const w = t < 10.9; p = { ...p, pos: path(t, 9.54, 10.9, at(6.0, -63.4, SY), at(3.9, -64.0, SY), (u) => u), rotY: w ? -PI / 2 : -0.2, ...(w ? B.walkCycle(t, 0.9, 0.45) : {}), show: { toolbox: true }, l: [0.05, 0.12], face: "happy", r: w ? [Math.sin(t * 6.7) * 0.4, 0.1] : [2.6 + Math.sin(t * 9) * 0.2, 0.8] }; }
    if (t >= 13.32 && t < 20.14) p = { ...p, pos: at(3.4, -63.5, SY), rotY: -0.35, show: { pliers: true }, l: [1.2 + Math.sin(t * 3) * 0.08, 0.1], r: [1.0, 0.1], lean: 0.35, head: [0, 0.35], face: "determined" };
    if (t >= 18.21 && t < 20.14) p = { ...p, lean: 0.05, r: [2.7, -0.4], face: "happy", head: [0, 0] };   // wipes his forehead
    if (t >= 20.14 && t < 30.5) p = { ...p, pos: at(3, -64.5, SY), rotY: 0, show: { pliers: true }, l: [1.15, 0.05], r: [1.1, 0.05], lean: 0.2, head: [0, 0.25], face: "determined" };
    if (t >= 27.87 && t < 30.5) p = { ...p, lean: 0.62, tilt: 0.18, head: [-0.7, 0.1], headTilt: 0.5, face: "determined", r: [1.0, 0.1] };   // ear to the radio
    if (t >= 30.5) p = { ...p, pos: GPOS, rotY: 0, hop: -0.37, ll: 1.45, rl: 1.45, lean: 0, tilt: 0, headTilt: 0, head: [0, lookUp * 0.8], face: t < 34.42 ? "neutral" : "determined", l: [0.6, 0.1], r: [0.6, 0.1], show: {} };
    if (t >= 41.5) p = { ...p, head: [-0.5, -0.1], face: "neutral" };
    if (t >= 48.85) { const u = eio(seg(t, 48.85, 49.5)); p = { ...p, hop: -0.37 * (1 - u), ll: 1.45 * (1 - u), rl: 1.45 * (1 - u), head: [0, 0], face: "determined", pos: GPOS.clone().add(V3(0, 0, 0.5 * u)) }; }
    if (t >= 50.04) { const u = eback(seg(t, 50.2, 50.75)); p = { ...p, show: { hammer: true }, r: [lerp(0.3, 2.5, u), 0.15], face: "determined" }; }
    if (t >= 52.9) p = { ...p, rotY: lerp(0, PI - 0.15, eio(seg(t, 52.9, 53.8))), head: [0, -0.25] };
    G.set(p);
    if (t < 9.54) G.root.visible = false; }
  toolboxFloor.visible = t >= 13.32;
  // ----- bikes (round 1): front wheel off until repaired
  bikes.forEach((b, i) => {
    b.visible = t >= 13.32 && t < 20.14;
    const fixedAt = i === 0 ? 16.43 : 18.21, w = b.userData.front, done = t >= fixedAt;
    const u = done ? eback(seg(t, fixedAt - 0.25, fixedAt)) : 0;
    w.position.set(lerp(1.25, 0.62, u), lerp(0.06, 0.42, u), lerp(0.55, 0, u)); w.rotation.set(lerp(PI / 2, 0, u), 0, done ? -t * 8 : 0);
    b.userData.rear.rotation.z = done ? -t * 8 : 0;
  });
  // ----- radios (round 2): robot swaps every part, grandpa listens
  radios.forEach((r) => (r.visible = t >= 20.14 && t < 48.85));
  PARTS.forEach(([m, dx, up, dz, ph], i) => {
    const t0 = 24.72 + i * 0.16, u = t - t0; m.visible = u > 0 && t < 30.5;
    const ground = 1.2;
    m.position.set(-3 + dx * u * 1.6, Math.max(ground, 2.3 + up * 4 * u - 6 * u * u), -63.4 + dz * u * 0.8 + 0.3);
    m.rotation.set(u * 7 * ph, u * 5, u * 3);
  });
  notes.forEach((n, k) => { n.visible = t >= 27.13 && t < 30.5; const u = ((t - 27.13) * 0.6 + k / 3) % 1; n.position.set(-3 + 0.3 * k - 0.3, 2.6 + u * 1.4, -63.3); n.material.opacity = 1 - u; });
  conf(t, 0.3, V3(0, 6.5, -62), 5); if (t >= 16.43 && t < 20) conf(t, 16.43, V3(-3, 3.5, -63), 2); else if (t >= 30.5 && t < 34) conf(t, 30.5, V3(-3, 4, -63), 3);
}
const shake = (t) => (t >= 46.39 && t < 47.2 ? 0.07 : t >= 30.5 && t < 30.8 ? 0.05 : t >= 33.2 && t < 33.5 ? 0.05 : 0);
run({ renderer, cam, S, SH, DUR, pose, shake });
