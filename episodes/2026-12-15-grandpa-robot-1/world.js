// Grandpa vs. the Robot – Part 1. Pure function of t; shots roughly every 1-1.5 s, timed to words.json.
import * as B from "./lib/blockworld.js";
import { buildWorld } from "./lib/grandpa.js";
const { THREE, V3, seg, eio, eout, eback, clamp, lerp } = B;
const DUR = 53.6;
const { renderer, cam } = B.createStage();
const { S, H, C, P } = buildWorld();
const G = C.grandpa, K = C.kid, M = C.mayor, R = C.robot, X = C.crowd;
const PI = Math.PI;

// ---------------------------------------------------------------- episode-specific set dressing
H.stage.visible = false;
for (const k in H.scores) H.scores[k].visible = false;
S.town.add(H.trophy); H.trophy.position.set(-5.2, 1.3, -73.2); H.trophy.scale.setScalar(1.1);
B.box(S.town, 0.9, 1.3, 0.9, "#fffaf0", -5.2, 0.65, -73.2);
H.clock.set(11.966);
const pop = B.puff(S.town), popShop = B.puff(S.shop);
const spark = B.marker(S.town, "✦", { color: "#ffe36a", size: 0.5 }), spark2 = B.marker(S.town, "✦", { color: "#ffffff", size: 0.35 });
const huh = B.marker(S.town, "?", { color: "#ffffff", size: 0.8 });

// ---------------------------------------------------------------- helpers
const face = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const at = (x, z) => V3(x, 0, z);
const path = (t, t0, t1, a, b, ease = eio) => a.clone().lerp(b, ease(seg(t, t0, t1)));
const head = (ch, dy = 0) => () => ch.headWorld().add(V3(0, dy - 0.1, 0));
const pol = (c, yaw, d, h) => V3(c.x + Math.sin(yaw) * d, c.y + h, c.z + Math.cos(yaw) * d);
const fnv = (v) => (typeof v === "function" ? v : () => v);
/** Orbit-style shot around a target: camera at yaw/d/h, drifting by dyaw/dd/dh during the shot. */
function shot(t0, sc, tgt, yaw, d, h, o = {}) {
  const A = fnv(tgt), Bt = o.to ? fnv(o.to) : A;
  return [t0, o.fov ?? 38, (t) => pol(A(t), yaw, d, h), (t) => pol(Bt(t), yaw + (o.dyaw ?? 0.1), d + (o.dd ?? -0.4), h + (o.dh ?? 0)), A, Bt, sc];
}
/** Explicit camera positions. */
const raw = (t0, sc, from, to, look, lookTo, fov = 38) => [t0, fov, fnv(from), to ? fnv(to) : null, fnv(look), lookTo ? fnv(lookTo) : null, sc];

// key positions
const GIN = H.gInside;                         // Grandpa inside his shop, facing +x
const WS = { g: at(0, -2.0), toaster: V3(-0.75, 1.3, -0.8), wheel: V3(3.2 + 0.62 * Math.cos(0.15), 0.42, -0.6 - 0.62 * Math.sin(0.15)), cuckoo: V3(2.1, 2.9, -4.1) };
const ROB = V3(12.8, 0, 0), RHEAD = V3(12.8, 2.2, 0);
const BOARD = V3(-8.5, 2.35, -72.9), NAMES = V3(-8.4, 1.52, -72.9);
const RC = V3(-8.5, 0, -72.6);                 // crowd circle centre at the board
const ring = (i, n, r, a0 = -1.15, a1 = 1.15) => { const a = n > 1 ? lerp(a0, a1, i / (n - 1)) : 0; return V3(RC.x + Math.sin(a) * r, 0, RC.z + Math.cos(a) * r); };

// ---------------------------------------------------------------- shots
const SH = [
  shot(0.0, "shop", () => G.headWorld().add(V3(0, -0.3, 0)), 0.3, 3.3, 0.05, { dd: -0.9, dyaw: -0.15 }),
  shot(1.25, "town", V3(-9, 2.8, -0.6), PI / 2 + 0.55, 9.5, 0.4, { dd: -2.5, dyaw: -0.12 }),
  shot(3.53, "shop", WS.toaster, 0.35, 1.5, 0.3, { dd: -0.3 }),
  shot(4.19, "shop", WS.wheel, -0.5, 1.6, 0.45, { dyaw: 0.3 }),
  shot(4.71, "shop", WS.cuckoo, 0.15, 1.45, -0.15, { dd: -0.35 }),
  shot(5.81, "shop", () => G.handWorld(1).add(V3(0, 0.15, 0)), -0.35, 1.7, 0.05, { dyaw: 0.2 }),
  shot(6.79, "shop", () => G.handWorld(-1).add(V3(0, 0.1, 0)), 0.4, 1.7, 0.05, { dyaw: -0.2 }),
  shot(7.84, "shop", V3(0, 1.5, -1.5), -0.25, 3.8, 0.5, { dyaw: 0.25, dd: -0.6 }),
  shot(9.21, "town", V3(9, 2.6, 0), -PI / 2 + 0.38, 14, 0.2, { dd: -3 }),
  shot(10.33, "town", H.rSign, -PI / 2 - 0.15, 6.2, -3.2, { dd: -1.2, fov: 40 }),
  shot(11.46, "town", V3(12.8, 1.7, 0), -PI / 2, 8, 0.3, { dd: -4.2, dyaw: 0 }),
  shot(12.13, "town", RHEAD, -PI / 2 + 0.28, 2.8, 0.15, { dd: -0.5 }),
  shot(12.77, "town", V3(12.8, 1.9, 0), -PI / 2 - 0.85, 4.6, -0.1, { fov: 44, dyaw: 0.3 }),
  shot(13.79, "town", RHEAD, -PI / 2 + 0.55, 3.0, 0.3, { dyaw: -0.35 }),
  shot(15.1, "town", V3(11.4, 1.35, -0.5), -PI / 2 - 0.35, 2.6, 0.6, { dd: -0.5 }),
  shot(16.02, "town", RHEAD, -PI / 2, 1.7, 0.0, { dd: -0.3, fov: 34 }),
  shot(17.07, "town", V3(7.8, 1, 10), -0.95, 15, 6, { dh: 3, dd: 2, dyaw: 0.2 }),
  shot(17.9, "town", V3(7.8, 1.6, 8), PI + 0.5, 6, 0.2, { dd: -1.5 }),
  shot(18.64, "town", H.gBell, PI / 2 + 0.2, 1.5, -0.35, { dd: -0.3 }),
  shot(19.4, "town", () => G.headWorld(), PI / 2 + 0.05, 4.6, -0.1, { dd: -1.2 }),
  shot(20.44, "town", V3(-9, 1.4, 1.2), PI / 2 + 0.75, 7.5, 0.3, { dyaw: -0.25 }),
  shot(21.82, "town", () => X[10].headWorld().add(V3(0, -0.2, 0)), -PI / 2 + 0.45, 2.6, 0.0, { dd: -0.4 }),
  shot(22.73, "town", () => X[11].headWorld().add(V3(0, -0.15, 0)), -PI / 2 + 0.55, 2.3, 0.1, { dd: -0.3 }),
  shot(23.6, "town", () => G.headWorld().add(V3(0, -0.25, 0)), PI / 2 - 0.28, 2.75, 0.05, { dd: -0.3 }),
  shot(24.54, "town", () => K.headWorld().add(V3(0, -0.2, 0)), 0.35, 3.6, 0.35, { dd: -0.6 }),
  raw(25.39, "town", V3(-12.9, 2.25, 0.5), V3(-12.7, 2.15, 0.7), () => K.headWorld(), null, 40),
  shot(26.48, "town", () => K.headWorld().add(V3(0, -0.25, 0)), 0.25, 2.5, 0.1, { dd: -0.4 }),
  shot(27.62, "town", V3(0, 10, -82), 0.12, 34, -5, { dd: -5, dh: -1 }),
  shot(28.25, "town", BOARD, 0.3, 4.4, 0.0, { dd: -0.6 }),
  shot(29.59, "town", V3(-8.5, 2.9, -72.9), 0.0, 3.6, 0.0, { dd: -0.5, dyaw: 0.08 }),
  shot(31.32, "town", V3(-8.4, 1.8, -70.2), 0.75, 9.5, 2.2, { dyaw: -0.6 }),
  shot(32.67, "town", V3(-8.5, 2.35, -72.9), -0.12, 3.0, 0.0, { dd: -0.4 }),
  shot(33.85, "town", V3(-5.2, 2.35, -73.2), 0.45, 3.3, 0.2, { dyaw: 0.7, dd: -0.4 }),
  shot(35.1, "town", () => R.root.position.clone().add(V3(0, 1.6, 0)), 0.9, 7.2, 1.2, { dyaw: -0.3 }),
  shot(35.97, "town", NAMES, 0.12, 3.6, 0.05, { dd: -0.4 }),
  shot(36.96, "town", V3(-8.2, 1.5, -68), PI + 0.55, 6.6, 0.6, { dyaw: 0.15 }),
  shot(38.29, "town", () => G.root.position.clone().add(V3(0, 1.7, 0)), PI + 0.3, 4.4, 0.3, { dyaw: -0.1 }),
  shot(39.3, "town", () => G.handWorld(1), PI / 2 + 0.6, 1.4, 0.15, { dd: -0.2 }),
  shot(39.9, "town", V3(-8.45, 1.5, -72.9), 0.45, 3.4, 0.3, { dd: -0.4, dyaw: -0.1 }),
  shot(41.41, "town", V3(-8.4, 1.52, -72.9), -0.12, 3.2, 0.0, { dd: -0.4 }),
  shot(42.02, "town", () => R.head.getWorldPosition(V3(0, 0, 0)), PI - 0.15, 2.2, 0.0, { dd: -0.3 }),
  shot(42.95, "town", V3(-8.4, 1.4, -68.6), PI + 0.62, 6.8, 1.6, { dd: -1.0, dyaw: -0.1 }),
  shot(44.19, "town", () => X[2].headWorld().add(V3(0, -0.15, 0)), PI + 0.45, 2.3, 0.0, { dd: -0.3, fov: 34 }),
  shot(45.17, "town", () => G.headWorld().add(V3(0, -0.1, 0)), 0.2, 2.1, 0.0, { dd: -0.4 }),
  shot(46.8, "town", () => G.headWorld().add(V3(0, -0.2, 0)), -0.08, 2.3, -0.02, { dd: -0.45, fov: 34 }),
  raw(47.84, "town", V3(-11.0, 2.6, -69.6), V3(-10.7, 2.5, -69.9), V3(-6.75, 2.1, -71.4), null, 34),
  raw(48.86, "town", V3(-5.2, 2.7, -73.6), V3(-5.5, 2.6, -73.4), V3(-9.3, 1.9, -71.4), null, 34),
  raw(50.0, "town", V3(3, 2.2, -55), V3(2.2, 3.2, -59), V3(0, 4, -81), V3(0, 16.6, -81), 40),
];

// ---------------------------------------------------------------- poses
function pose(t, sc) {
  H.hideAll();
  H.tickWorld(t);
  const sp = (k) => t >= k;   // "after word" helper
  // ----- workshop (0 – 9.2)
  if (sc === "shop") {
    H.place(G, "shop");
    const hammerT = t < 3.53 ? Math.max(0, Math.sin(t * 7)) : t < 4.19 ? Math.max(0, Math.sin((t - 3.53) * 15)) : 0;
    let p = { pos: WS.g, rotY: 0, face: "happy", bob: Math.sin(t * 2), show: { hammer: true }, r: [1.3 + hammerT * 0.6, 0.12], l: B.ARMS.down, head: [0, 0.15] };
    if (t < 1.25) p = { ...p, face: "proud", r: [2.3 + Math.sin(t * 3) * 0.08, 0.25], head: [Math.sin(t * 1.5) * 0.08, 0] };
    if (t >= 3.53 && t < 4.19) p = { ...p, head: [-0.3, 0.35], face: "determined" };
    if (t >= 4.19 && t < 5.81) p = { ...p, show: { pliers: true }, r: B.ARMS.down, l: [1.0, 0.3], head: [0.45, 0.2], face: "happy" };
    if (t >= 5.81 && t < 6.79) p = { ...p, show: { hammer: true }, r: [2.35, 0.1], l: B.ARMS.down, face: "proud", head: [0.1, -0.05] };
    if (t >= 6.79 && t < 7.84) p = { ...p, show: { hammer: true, pliers: true }, r: [2.35, 0.1], l: [2.35, 0.1], face: "proud", head: [-0.1, -0.05] };
    if (t >= 7.84) p = { ...p, show: { pliers: true }, l: [1.05 + Math.sin(t * 1.4) * 0.05, -0.1], r: [1.0, -0.15], face: "happy", head: [0.2, 0.25], lean: 0.12 };
    G.set(p);
    // toaster: toast pops on the last tap
    const tp = seg(t, 3.92, 4.05); H.wsToaster.userData.toast.position.y = t < 3.92 ? -0.12 : -0.12 + eback(tp) * 0.32; H.wsToaster.userData.smoke.visible = t < 3.92;
    H.wsToaster.userData.smoke.children.forEach((m, i) => (m.position.y = 0.55 + ((t * 0.5 + i * 0.14) % 0.6)));
    H.wsBike.userData.front.rotation.z = -t * (t >= 4.19 && t < 4.71 ? 14 : 2); H.wsBike.userData.rear.rotation.z = -t * 1.5;
    H.wsCuckoo.userData.bird.position.z = 0.25 + (t >= 5.0 ? eback(seg(t, 5.0, 5.15)) * 0.22 * (1 - seg(t, 5.55, 5.7)) : 0);
    H.wsBell.rotation.z = 0;
    popShop(t, 3.95, V3(-0.75, 1.5, -0.8), 0.6);
    return;
  }
  // ----- town
  H.neon.material.color.set(t < 10.06 ? "#2a2a2a" : t < 10.2 ? "#ffffff" : t < 10.28 ? "#555555" : "#ffffff");
  H.doorbell.rotation.z = 0;
  // Grandpa
  if (t < 3.53) { H.place(G, "town"); G.set({ pos: H.gDoor.clone().add(V3(0.2, 0, 0)), rotY: PI / 2, face: "happy", r: [2.6 + Math.sin(t * 9) * 0.25, 0.9], l: B.ARMS.down, show: { hammer: false } }); }
  else if (t < 9.21 + 1.12) { H.place(G, "town"); G.set({ pos: H.gDoor.clone().add(V3(-0.2, 0, 0)), rotY: PI / 2 + 0.25, face: t > 10.06 ? "shock" : "neutral", l: B.ARMS.down, r: [0.6, 0.1], head: [0.2, 0] }); }
  else if (t < 27.62) {
    H.place(G, "town");
    let p = { pos: GIN, rotY: PI / 2, face: "neutral", show: { hammer: true }, r: [1.0, 0.1], l: B.ARMS.down, head: [0.3, 0.1], bob: Math.sin(t * 2) };
    if (t >= 19.4) p = { ...p, face: "worried", head: [0.55 + Math.sin(t * 0.8) * 0.05, 0.05] };
    if (t >= 21.95) p = { ...p, face: "sad", head: [0, 0.25], r: [0.5, 0.1] };
    if (t >= 23.6) p = { ...p, face: "sad", head: [-0.15, 0.35], r: [0.25, 0.1], lean: 0.08 };
    if (t >= 24.54) p = { ...p, face: "sad", head: [0.15, 0.1] };
    G.set(p);
  } else if (t >= 38.29) {
    H.place(G, "town");
    const A = at(-8.4, -65.6), Bp = at(-8.85, -71.5);
    const walking = t < 39.55;
    const pos = path(t, 38.29, 39.55, A, Bp, (u) => u);
    let p = { pos, rotY: PI, face: "determined", ...(walking ? B.walkCycle(t, 1.3) : {}), show: {} };
    if (t >= 39.3) p = { ...p, show: { pen: true }, r: walking ? [1.1, 0.1] : [1.4, 0.05], face: "determined" };
    if (t >= 39.9 && t < 41.2) { const u = seg(t, 39.9, 41.1); p = { ...p, pos: Bp, rotY: PI, r: [1.62 + Math.sin(t * 22) * 0.04, -0.15 + u * 0.55], l: B.ARMS.down, head: [0, 0.25], face: "determined" }; }
    if (t >= 41.2) p = { ...p, pos: path(t, 41.2, 41.7, Bp, at(-8.85, -70.6)), r: [0.5, 0.1], show: { pen: true }, rotY: PI, face: "happy" };
    if (t >= 42.95) p = { ...p, face: "neutral" };
    if (t >= 42.95) p.rotY = lerp(PI, 0.1, eio(seg(t, 42.95, 43.6)));
    if (t >= 45.17) p = { ...p, face: "happy", r: B.ARMS.down, show: {} };
    if (t >= 46.8) p = { ...p, face: "smug", head: [0.05, -0.05], headTilt: 0.12 };
    if (t >= 47.84) p = { ...p, pos: at(-9.3, -71.4), rotY: PI / 2, face: "determined", headTilt: 0, head: [0, 0], show: { hammer: true }, r: [1.3, 0.2] };
    G.set(p);
  }
  // Robot
  if (t >= 9.21 && t < 18.64) {
    H.place(R, "town");
    const on = t >= 12.13;
    let p = { pos: ROB, rotY: -PI / 2, t, screen: on ? "eyes" : "blink", arms: "tuck" };
    if (t < 12.13) p.screen = (t * 10 | 0) % 2 && t > 11.9 ? "eyes" : "blink";
    if (t >= 12.77) p = { ...p, arms: t < 13.79 ? "up" : "idle", screen: "happy" };
    if (t >= 13.79) p = { ...p, screen: "smug", headTilt: 0.15 };
    if (t >= 15.1) p = { ...p, arms: t < 16.35 ? "work" : "up", screen: t < 16.02 ? "fast" : "3s", lean: t < 16.35 ? 0.15 : 0, headTilt: 0 };
    if (t >= 17.07) p = { ...p, arms: "work", screen: "fast", lean: 0.12 };
    R.set(p);
    const tt = H.rToaster.userData.toast; tt.position.y = t < 16.35 ? -0.12 : -0.12 + eback(seg(t, 16.35, 16.5)) * 0.32; H.rToaster.userData.smoke.visible = t < 15.6;
    spark.visible = t >= 15.1 && t < 16.4 && ((t * 12) | 0) % 2 === 0; spark.position.set(11.2 + Math.sin(t * 40) * 0.25, 1.45 + Math.cos(t * 33) * 0.15, -0.5 + Math.sin(t * 27) * 0.2);
    spark2.visible = t >= 15.1 && t < 16.4 && ((t * 12) | 0) % 2 === 1; spark2.position.set(11.1 + Math.cos(t * 37) * 0.3, 1.5 + Math.sin(t * 29) * 0.2, -0.6 + Math.cos(t * 23) * 0.25);
  } else { spark.visible = spark2.visible = false; }
  if (t >= 35.1) {
    H.place(R, "town");
    const A = at(-3.2, -71.5), Bp = at(-7.05, -71.5), Cp = at(-6.2, -70.9);
    let p = { t, pos: path(t, 35.1, 35.69, A, Bp), rotY: -PI / 2, screen: "smug", arms: "idle", roll: lerp(0, 3.85, eio(seg(t, 35.1, 35.69))) };
    if (t >= 35.69) p = { ...p, rotY: lerp(-PI / 2, -PI + 0.35, eio(seg(t, 35.69, 35.9))), arms: "point", screen: "happy" };
    if (t >= 36.75) p = { ...p, pos: path(t, 36.75, 37.3, Bp, Cp), arms: "idle", screen: "smug" };
    if (t >= 36.75) p.rotY = lerp(-PI + 0.35, -2 * PI + 0.4, eio(seg(t, 36.75, 37.3)));
    if (t >= 41.41) p = { ...p, pos: Cp, rotY: -PI + 0.6, headYaw: lerp(0, -0.5, eio(seg(t, 41.6, 42.0))), screen: t >= 42.02 ? "wow" : "smug", arms: t >= 42.02 ? "flail" : "idle" };
    if (t >= 42.95) p = { ...p, screen: "happy", arms: "idle", headYaw: 0, rotY: -2 * PI + 0.4 };
    if (t >= 47.84) p = { ...p, pos: at(-6.75, -71.4), rotY: -PI / 2, screen: t < 49.5 ? "smug" : "scan", arms: "idle", beam: 0 };
    R.set(p);
  }
  // Queue / crowd
  if (t >= 17.07 && t < 20.44) {
    for (let i = 0; i < 10; i++) { const c = X[i]; H.place(c, "town"); c.set({ pos: at(7.9 + (i % 2) * 0.25, 4.0 + i * 1.35), rotY: PI, face: i % 3 ? "happy" : "neutral", bob: Math.sin(t * 2 + i), head: [Math.sin(t * 1.3 + i) * 0.4, 0], show: i % 2 ? { toaster: true } : { phone: true }, l: i % 2 ? [0.9, 0.1] : B.ARMS.down, r: i % 2 ? B.ARMS.down : [1.0, 0.0] }); }
  }
  if (t >= 20.44 && t < 24.54) {
    const walkers = [[10, -5.6, 1.4], [11, -6.8, 2.4], [12, -8.0, 0.6]];
    for (const [i, z0, stop] of walkers) {
      const c = X[i]; H.place(c, "town");
      const z = Math.min(z0 + (t - 20.44) * 2.6, stop), walking = z < stop;
      const pos = at(i === 11 ? -7.55 : -7.85 + (i - 10) * 0.2, z);
      let p = { pos, rotY: 0, face: "happy", ...(walking ? B.walkCycle(t + i, 1.2) : {}) };
      if (!walking || t > 21.95) p = { ...p, ...B.laugh(t, i), rotY: -PI / 2 + 0.4 * (i - 11), head: [0, 0] };
      if (i === 11 && t >= 22.73) p = { ...p, face: "laugh", r: [1.55, 0.05], l: [0.6 + Math.sin(t * 9) * 0.2, 0.4], rotY: -PI / 2, lean: 0.05 + Math.sin(t * 9) * 0.04 };
      c.set(p);
    }
  }
  // Kid
  if (t >= 24.54 && t < 27.62) {
    H.place(K, "town");
    const pos = path(t, 24.54, 26.4, at(3.6, -5.0), at(3.6, 1.6), (u) => u);
    let p = { pos, rotY: 0.1, face: "worried", head: [0.6, 0.15], show: { phone: true }, ...(t < 26.4 ? B.walkCycle(t, 1.1, 0.5) : {}), r: [1.0, 0.05] };
    if (t >= 26.4) p = { ...p, face: "sad", head: [0.1, 0.35], r: [2.6, -0.2], l: B.ARMS.down, show: {} };
    K.set(p);
  }
  // Square: mayor + poster + crowd
  H.poster.scale.setScalar(t < 28.25 ? 0.001 : eback(seg(t, 28.25, 28.5)));
  H.name1.set(seg(t, 35.85, 36.65)); H.name2.set(seg(t, 39.9, 41.05));
  if (t >= 27.62 && t < 31.32) {
    H.place(M, "town");
    let p = { pos: at(-6.6, -72.1), rotY: t < 28.4 ? -PI / 2 - 0.3 : 0.25, face: "happy", r: t < 28.4 ? [1.6, 0.2] : [2.6 + Math.sin(t * 8) * 0.2, 0.6], l: t < 28.4 ? [1.5, -0.1] : B.ARMS.down };
    M.set(p);
  }
  if (t >= 31.32) {
    for (let i = 0; i < 10; i++) {
      const c = X[i]; H.place(c, "town");
      let r = i < 6 ? 3.7 : 5.3, pos = ring(i < 6 ? i : i - 6, i < 6 ? 6 : 4, r, i < 6 ? -1.1 : -0.9, i < 6 ? 1.1 : 0.9);
      if (t >= 36.96) pos = ring(i < 6 ? i : i - 6, i < 6 ? 6 : 4, r + eout(seg(t, 36.96, 37.6)) * 0.9, i < 6 ? -1.1 : -0.9, i < 6 ? 1.1 : 0.9);
      if (t >= 38.0 && (i === 2 || i === 3)) pos = pos.clone().add(V3((i === 2 ? -1.1 : 1.1) * eio(seg(t, 38.0, 38.6)), 0, 0));
      let p = { pos, rotY: face(pos, BOARD), face: "neutral", bob: Math.sin(t * 2 + i), head: [Math.sin(t * 0.9 + i) * 0.2, -0.1] };
      if (t >= 31.32 && t < 35.1) p = { ...p, face: i % 3 === 0 ? "shock" : "happy", head: [Math.sin(t * 2 + i) * 0.3, -0.15] };
      if (t >= 35.1) p = { ...p, face: "shock", rotY: face(pos, R.root.position), head: [0, 0] };
      if (t >= 36.96) p = { ...p, face: "worried", head: [Math.sin(t * 7 + i) * 0.35, 0], l: B.ARMS.down, r: B.ARMS.down };
      if (t >= 38.29) p = { ...p, face: "shock", rotY: face(pos, G.root.position), head: [0, 0] };
      if (t >= 42.95) p = { ...p, ...B.laugh(t, i * 1.3), rotY: face(pos, G.root.position), head: [0, 0] };
      if (t >= 47.84) p = { ...p, face: "shock", bob: 0, hop: 0, lean: 0, l: B.ARMS.down, r: B.ARMS.down, rotY: face(pos, V3(-8.1, 0, -71.4)) };
      c.set(p);
    }
    H.place(K, "town");
    K.set({ pos: at(-4.6, -65.4), rotY: face(at(-4.6, -65.4), BOARD), face: t < 42.95 ? "worried" : "sad", r: [2.6, -0.2], head: [0, 0.2] });
  }
  huh.visible = t >= 36.96 && t < 38.29; huh.position.set(-8.2, 3.6 + Math.sin(t * 4) * 0.1, -66.5);
  if (t >= 31.32 && t < 35.1) { /* crowd chatter */ }
  // trophy spin + glint
  H.trophy.rotation.y = t * 0.8;
  pop(t, 28.3, V3(-8.5, 2.4, -72.7), 0.7);
}

// ---------------------------------------------------------------- render
const dir = B.director(cam, SH, DUR);
const shake = (t) => (t >= 42.95 && t < 44.6 ? 0.06 : t >= 10.06 && t < 10.3 ? 0.05 : t >= 28.25 && t < 28.45 ? 0.07 : 0);
function render(t) {
  t = clamp(t, 0, DUR - 0.001); window.__curT = t;
  let si = 0; while (si + 1 < SH.length && SH[si + 1][0] <= t) si++;
  pose(t, SH[si][6] || "town");
  const d = dir(t);
  const s0 = SH[d.shot][0], u = seg(t, s0, s0 + 0.28);
  cam.fov = SH[d.shot][1] * (0.9 + 0.1 * eout(u)); cam.updateProjectionMatrix();
  const a = shake(t); if (a) { cam.position.x += Math.sin(t * 71) * a; cam.position.y += Math.cos(t * 63) * a; }
  window.__dbg = { t, scene: d.scene, shot: d.shot, cam: cam.position.toArray().map((v) => +v.toFixed(2)), g: G.root.position.toArray(), gv: G.root.visible, gp: G.root.parent && G.root.parent.uuid === S.shop.uuid, hw: G.headWorld().toArray().map((v) => +v.toFixed(2)), look: cam.getWorldDirection(V3(0, 0, 0)).toArray().map((v) => +v.toFixed(2)) };
  renderer.render(S[d.scene], cam);
}
B.bindRender(render);
