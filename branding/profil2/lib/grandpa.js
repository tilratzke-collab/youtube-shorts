// grandpa.js – sets and cast for the series "Grandpa vs. the Robot" (own story, own designs).
// Scenes: "town" (street with Grandpa's REPAIRS shop and the ROBO-FIX shop, market square, town hall with
// clock tower), "shop" (Grandpa's workshop), "tower" (inside the clock tower).
// Characters are single instances; place(char, sceneName) moves them into the scene being shown.
import * as B from "./blockworld.js";
import * as P from "./props.js";
const { THREE, V3, TAU, mesh, box, flat, toon, canvasTex, rng, clamp } = B;

const cyl = (parent, r0, r1, h, color, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), color, parent, x, y, z);
const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const neonSign = (parent, text, { w = 5, h = 1, color = "#3ff0ff", bg = "#10202c" } = {}) => {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (c, cw, ch) => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.shadowColor = color; c.shadowBlur = 30; c.fillStyle = color; c.font = `900 ${Math.round(ch * 0.66)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, cw / 2, ch / 2 + 4); });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), parent);
};

export function buildWorld() {
  const S = { town: new THREE.Scene(), shop: new THREE.Scene(), tower: new THREE.Scene() };
  const H = {}; // handles for choreography

  // ================================================================ TOWN
  const T = S.town;
  B.skyAndLight(T, { fogNear: 70, fogFar: 260 });
  B.ground(T, "#77cc55");
  H.clouds = B.clouds(T, { n: 16, seed: 4, z: [-220, 20] });
  const cob = B.TEX.cobble(); cob.repeat.set(3, 20);
  B.flat(T, new THREE.PlaneGeometry(12, 80), new THREE.MeshToonMaterial({ map: cob }), 0, 0.01, 0);
  B.flat(T, new THREE.PlaneGeometry(1.4, 80), "#c9573f", 0, 0.015, 0);
  for (const sx of [-1, 1]) box(T, 3, 0.18, 80, "#e9e3d8", sx * 7.5, 0.09, 0);
  // the square
  const cob2 = B.TEX.cobble(); cob2.repeat.set(12, 10);
  B.flat(T, new THREE.PlaneGeometry(50, 42), new THREE.MeshToonMaterial({ map: cob2 }), 0, 0.012, -61);
  const fountain = new THREE.Group(); T.add(fountain); fountain.position.set(-13, 0, -50);
  cyl(fountain, 2.2, 2.4, 0.7, "#cfc6b8", 0, 0.35, 0, 24); cyl(fountain, 1.9, 1.9, 0.1, "#5fc8ff", 0, 0.66, 0, 24); cyl(fountain, 0.25, 0.35, 1.8, "#cfc6b8", 0, 1.2, 0, 12); cyl(fountain, 0.8, 0.3, 0.3, "#cfc6b8", 0, 2.1, 0, 16);

  // ordinary houses along the street (gap at z -5..5 for the two shops) and around the square
  const HC = ["#ffb3c7", "#ffd166", "#9ad1ff", "#b8f2a8", "#ffa07a", "#d7b8ff", "#fff1a8", "#8ee3d4"], RC = ["#e8505b", "#4b6cb7", "#7a4a2a", "#3aa76d", "#ff7f50"];
  const r = rng(21); let hi = 0;
  const street = (sx, zFrom, zTo) => { let z = zFrom; while (z - 4.5 > zTo) { const w = Math.min(z - zTo, 5 + r() * 3), h = 6 + r() * 5; const g = B.house(T, { w, h, d: 6, color: HC[hi % 8], roof: RC[hi % 5], floors: h > 9 ? 3 : 2, awning: r() > 0.6 ? ["#ff5f6d", "#3fa7ff", "#ffcc33"][hi % 3] : null, seed: 100 + hi }); g.position.set(sx * 12, 0, z - w / 2); g.rotation.y = -sx * Math.PI / 2; z -= w + 0.2; hi++; } };
  for (const sx of [-1, 1]) { street(sx, 40, 5.2); street(sx, -5.2, -39); }
  for (const sx of [-1, 1]) { let z = -42; while (z > -76) { const w = 6 + r() * 2, h = 7 + r() * 4; const g = B.house(T, { w, h, d: 6, color: HC[hi % 8], roof: RC[hi % 5], floors: 2, seed: 200 + hi }); g.position.set(sx * 28, 0, z - w / 2); g.rotation.y = -sx * Math.PI / 2; z -= w + 0.2; hi++; } }
  for (const sx of [-1, 1]) { const g = B.house(T, { w: 7, h: 8, d: 6, color: HC[(hi++) % 8], roof: RC[hi % 5], seed: 300 + hi }); g.position.set(sx * 18, 0, -88); }
  // lamps & potted trees
  for (const sx of [-1, 1]) for (let z = 34; z > -38; z -= 12) { if (Math.abs(z) < 7) continue; const L = new THREE.Group(); T.add(L); L.position.set(sx * 6.6, 0, z); cyl(L, 0.07, 0.1, 3.6, "#2b2f3a", 0, 1.8, 0, 8); mesh(new THREE.SphereGeometry(0.28, 12, 8), glow("#fff3c2"), L, 0, 3.75, 0); }
  // bunting over the street
  H.bunting = [];
  { const cols = ["#ff5f6d", "#ffd23f", "#3fa7ff", "#58d68d", "#b388ff", "#ff9f43"];
    for (const zz of [22, 13, -12, -24, -34]) for (let k = 0; k <= 16; k++) { const u = k / 16, x = -9 + 18 * u, y = 6.8 - Math.sin(u * Math.PI) * 1.1; const f = mesh(new THREE.ConeGeometry(0.28, 0.6, 3), cols[(k + zz) % 6 < 0 ? 0 : (k + zz) % 6], T, x, y - 0.3, zz); f.rotation.x = Math.PI; H.bunting.push([f, k + zz]); } }

  // ---------------------------------------------------------------- Grandpa's shop (left, front at x=-9, facing +x)
  const gs = (H.gshop = new THREE.Group()); T.add(gs); gs.position.set(-12, 0, 0); gs.rotation.y = Math.PI / 2;
  { const teal = "#5f9e96", trim = "#7a4a2a";
    box(gs, 0.6, 3.4, 0.3, teal, -3.7, 1.7, 3); box(gs, 4.0, 0.6, 0.3, teal, -1.4, 0.3, 3); box(gs, 0.8, 3.4, 0.3, teal, 1.0, 1.7, 3); box(gs, 1.4, 0.8, 0.3, teal, 2.1, 3.0, 3); box(gs, 1.2, 3.4, 0.3, teal, 3.4, 1.7, 3); box(gs, 4.0, 0.6, 0.3, teal, -1.4, 3.1, 3);
    box(gs, 4.2, 0.14, 0.5, trim, -1.4, 0.62, 3.1); box(gs, 0.12, 2.2, 0.36, trim, -3.42, 1.7, 3.05); box(gs, 0.12, 2.2, 0.36, trim, 0.62, 1.7, 3.05); box(gs, 4.2, 0.12, 0.36, trim, -1.4, 2.8, 3.05);
    const door = (H.gdoor = box(gs, 1.4, 2.6, 0.12, "#8a5a34", 2.1, 1.3, 3.0)); box(gs, 0.9, 0.8, 0.13, "#ffe9a8", 2.1, 1.9, 3.01); box(gs, 0.1, 0.1, 0.1, "#ffd54a", 2.6, 1.2, 3.1);
    box(gs, 8, 3.6, 6, "#e7d3b0", 0, 5.2, 0); box(gs, 8.3, 0.35, 6.3, "#f5f1ea", 0, 7.15, 0);
    const rf = mesh(new THREE.CylinderGeometry(0.01, 5.2, 2.2, 4, 1), "#7a4a2a", gs, 0, 8.4, 0); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.75);
    for (const x of [-2.4, 0, 2.4]) { box(gs, 1.15, 1.35, 0.1, "#fdfbf6", x, 5.3, 3.02); box(gs, 0.95, 1.15, 0.1, "#ffe9a8", x, 5.3, 3.05); }
    // interior seen through the window
    box(gs, 7.6, 3.4, 0.2, "#f0c98a", 0, 1.7, -2.6); box(gs, 0.2, 3.4, 5.6, "#e8bd7a", -3.9, 1.7, 0.2); box(gs, 0.2, 3.4, 5.6, "#e8bd7a", 3.9, 1.7, 0.2);
    B.flat(gs, new THREE.PlaneGeometry(7.6, 5.6), "#a87a4a", 0, 0.02, 0.2);
    box(gs, 5, 0.12, 1.1, "#8a5a34", -0.8, 1.0, -1.9); for (const x of [-3.1, 1.5]) box(gs, 0.12, 1.0, 1.0, "#6b4226", x, 0.5, -1.9);
    const peg = canvasTex(512, 256, (c) => { c.fillStyle = "#d9b98a"; c.fillRect(0, 0, 512, 256); c.fillStyle = "#b8956a"; for (let y = 16; y < 256; y += 32) for (let x = 16; x < 512; x += 32) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); } c.fillStyle = "#4a4f57"; c.fillRect(60, 60, 20, 130); c.fillRect(40, 50, 60, 26); c.fillRect(170, 50, 18, 150); c.beginPath(); c.arc(179, 50, 26, 0, TAU); c.fill(); c.fillStyle = "#d8323a"; c.fillRect(280, 110, 16, 90); c.fillRect(310, 110, 16, 90); c.fillStyle = "#4a4f57"; c.fillRect(380, 70, 90, 14); c.fillRect(380, 70, 14, 110); });
    mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshToonMaterial({ map: peg }), gs, -0.8, 2.3, -2.48);
    const tb = P.toaster(); gs.add(tb); tb.position.set(-2.2, 1.06, -1.8); const cl = P.cuckooClock(); gs.add(cl); cl.position.set(2.6, 2.4, -2.5); cl.scale.setScalar(0.9);
    const rd = P.radio(); gs.add(rd); rd.position.set(0.6, 1.06, -1.9);
    const glass = mesh(new THREE.PlaneGeometry(4, 2.2), new THREE.MeshBasicMaterial({ color: "#cfefff", transparent: true, opacity: 0.16, depthWrite: false }), gs, -1.4, 1.7, 3.05);
    const lamp = new THREE.PointLight("#ffd9a0", 14, 9, 1.4); lamp.position.set(-1, 3, 1); gs.add(lamp);
    // sign + awning + doorbell
    const sg = B.sign(gs, "REPAIRS", { w: 5.4, h: 1.1, bg: "#7a4a2a", fg: "#ffe9b0", border: "#3b2412", size: 0.6 }); sg.position.set(0, 3.95, 3.12);
    const sm = B.sign(gs, "SINCE 1976", { w: 2.4, h: 0.42, bg: "#ffe9b0", fg: "#3b2412", border: "#3b2412", size: 0.55 }); sm.position.set(0, 3.42 + 0.0, 3.14); sm.position.y = 4.75;
    const aw = canvasTex(256, 64, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#f4ecd8" : "#3aa76d"; c.fillRect(k * 32, 0, 32, 64); } });
    const awn = mesh(new THREE.PlaneGeometry(4.6, 1.3), new THREE.MeshToonMaterial({ map: aw, side: THREE.DoubleSide }), gs, -1.4, 3.05, 3.6); awn.rotation.x = -1.05;
    const bellArm = box(gs, 0.06, 0.06, 0.5, "#3b2412", 2.1, 2.85, 3.3);
    H.doorbell = new THREE.Group(); gs.add(H.doorbell); H.doorbell.position.set(2.1, 2.82, 3.5);
    const db = P.bigBell(0.13, "#e0b440"); H.doorbell.add(db);
    // "OPEN" plate in the door window
    const op = B.sign(gs, "OPEN", { w: 0.7, h: 0.28, bg: "#ffffff", fg: "#2fa86b", border: "#2fa86b", size: 0.6 }); op.position.set(2.1, 1.75, 3.09);
  }
  // local→world helpers for Grandpa's shop: inside spot and window
  gs.updateMatrixWorld(true);
  H.gInside = gs.localToWorld(V3(-1.2, 0, 0.6)); H.gWindow = gs.localToWorld(V3(-1.4, 1.7, 3.05)); H.gDoor = gs.localToWorld(V3(2.1, 0, 3.4)); H.gBell = gs.localToWorld(V3(2.1, 2.7, 3.5)); H.gSign = gs.localToWorld(V3(0, 4.2, 3.1));

  // ---------------------------------------------------------------- ROBO-FIX shop (right, front at x=+9, facing -x)
  const rs = (H.rshop = new THREE.Group()); T.add(rs); rs.position.set(12, 0, 0); rs.rotation.y = -Math.PI / 2;
  { const wht = "#f4f7fb";
    box(rs, 9, 1.8, 6, wht, 0, 5.1, 0); box(rs, 0.5, 4.2, 6, wht, -4.25, 2.1, 0); box(rs, 0.5, 4.2, 6, wht, 4.25, 2.1, 0); box(rs, 8, 4.2, 0.3, "#dfe8f2", 0, 2.1, -2.85);
    B.flat(rs, new THREE.PlaneGeometry(8, 6), "#e6edf5", 0, 0.03, 0); box(rs, 9.2, 0.22, 0.3, "#25c6f0", 0, 4.2, 3.0); box(rs, 9.2, 0.3, 6.2, "#cfd8e3", 0, 6.05, 0);
    box(rs, 3.6, 1.0, 0.9, wht, 0, 0.5, 0.9); box(rs, 3.62, 0.12, 0.92, "#25c6f0", 0, 0.8, 0.9);
    const sg = (H.neon = neonSign(rs, "ROBO-FIX", { w: 6, h: 1.25 })); sg.position.set(0, 5.15, 3.02);
    const sm = B.sign(rs, "FAST · CHEAP · NO WAITING", { w: 4.6, h: 0.42, bg: "#25c6f0", fg: "#ffffff", border: "#1a8fb3", size: 0.5 }); sm.position.set(0, 4.5, 3.04); sm.position.y = 3.85; sm.position.z = 3.1;
    for (const x of [-2.6, 2.6]) { const s = B.sign(rs, x < 0 ? "3 SEC" : "24/7", { w: 1.2, h: 0.6, bg: "#10202c", fg: "#3ff0ff", border: "#25c6f0", size: 0.5 }); s.position.set(x, 2.6, -2.68); }
    const pl = new THREE.PointLight("#bff6ff", 20, 10, 1.4); pl.position.set(0, 3.5, 0.5); rs.add(pl);
    // shutter (part 3: closed)
    H.shutter = new THREE.Group(); rs.add(H.shutter); H.shutter.position.set(0, 4.2, 3.05);
    const sh = canvasTex(256, 256, (c) => { c.fillStyle = "#9aa3ad"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#7b838d"; for (let y = 0; y < 256; y += 16) c.fillRect(0, y, 256, 5); });
    const shm = mesh(new THREE.PlaneGeometry(8, 4.2), new THREE.MeshToonMaterial({ map: sh }), H.shutter, 0, -2.1, 0);
    const cs = B.sign(H.shutter, "CLOSED", { w: 2.6, h: 0.8, bg: "#ffffff", fg: "#d8323a", border: "#d8323a", size: 0.6 }); cs.position.set(0, -2.0, 0.03);
    H.shutter.visible = false;
  }
  rs.updateMatrixWorld(true);
  H.rCounter = rs.localToWorld(V3(0, 0, -0.8)); H.rCounterTop = rs.localToWorld(V3(0, 1.02, 0.9)); H.rFront = rs.localToWorld(V3(0, 0, 3.5)); H.rSign = rs.localToWorld(V3(0, 5.1, 3));
  H.rToaster = P.toaster(); rs.add(H.rToaster); H.rToaster.position.set(-0.6, 1.0, 0.9); H.rToaster.rotation.y = Math.PI;

  // ---------------------------------------------------------------- town hall + clock tower
  const th = (H.hall = new THREE.Group()); T.add(th); th.position.set(0, 0, -86);
  { const stone = "#f1e4cc";
    box(th, 22, 9, 10, stone, 0, 4.5, 0); box(th, 22.6, 0.5, 10.6, "#fffaf0", 0, 9.25, 0);
    for (let k = 0; k < 4; k++) box(th, 10 - k * 0.0, 0.3, 1.2 - k * 0.0, "#d9ccb4", 0, 0.15 + k * 0.3, 5.6 + (3 - k) * 0.5 - 1.2).scale.x = 1 + (3 - k) * 0.08;
    for (const x of [-4, -1.4, 1.4, 4]) cyl(th, 0.35, 0.4, 7, "#fffaf0", x, 4.6, 5.6, 14);
    box(th, 10, 0.9, 1.6, "#fffaf0", 0, 8.4, 5.6); const pd = mesh(new THREE.CylinderGeometry(0.01, 6, 2, 3, 1), "#fffaf0", th, 0, 9.85, 5.6); pd.rotation.set(Math.PI / 2, 0, 0); pd.scale.set(1, 0.6, 0.32); pd.rotation.z = Math.PI;
    const ts = B.sign(th, "TOWN HALL", { w: 4.4, h: 0.6, bg: "#2b4a7a", fg: "#ffe9a8", border: "#ffd84a", size: 0.6 }); ts.position.set(0, 7.5, 5.1);
    box(th, 2.2, 3.6, 0.2, "#7a4a2a", 0, 1.8, 5.02);
    for (const x of [-8.5, -6.2, 6.2, 8.5]) for (const y of [3, 6.4]) { box(th, 1.3, 1.7, 0.1, "#fdfbf6", x, y, 5.02); box(th, 1.1, 1.5, 0.1, "#8fd3ff", x, y, 5.06); }
    // tower
    box(th, 5, 12, 5, stone, 0, 15, 1.5); box(th, 5.4, 0.4, 5.4, "#fffaf0", 0, 21.2, 1.5);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(th, 0.6, 3.6, 0.6, stone, sx * 2.2, 23.2, 1.5 + sz * 2.2);
    box(th, 5.4, 0.5, 5.4, "#fffaf0", 0, 25.2, 1.5);
    const sp = mesh(new THREE.ConeGeometry(4, 5, 4), "#4b6cb7", th, 0, 27.9, 1.5); sp.rotation.y = Math.PI / 4;
    mesh(new THREE.SphereGeometry(0.3, 12, 8), "#ffd84a", th, 0, 30.5, 1.5);
    H.towerBell = new THREE.Group(); th.add(H.towerBell); H.towerBell.position.set(0, 24.6, 1.5); H.towerBell.add(P.bigBell(1.1));
    const cf = (H.clock = P.clockFace(1.9)); th.add(cf.group); cf.group.position.set(0, 17, 4.05);
  }
  th.updateMatrixWorld(true);
  H.clockPos = th.localToWorld(V3(0, 17, 4.1)); H.bellPos = th.localToWorld(V3(0, 23.6, 1.5)); H.hallDoor = th.localToWorld(V3(0, 0, 7.5));
  // notice board with the contest poster (left of the stairs)
  const nb = (H.board = new THREE.Group()); T.add(nb); nb.position.set(-8.5, 0, -73);
  { for (const x of [-1.25, 1.25]) cyl(nb, 0.09, 0.09, 3.6, "#7a4a2a", x, 1.8, 0, 8); box(nb, 2.9, 2.6, 0.15, "#a8743e", 0, 2.35, 0); box(nb, 3.2, 0.2, 0.5, "#7a4a2a", 0, 3.75, 0.05);
    const po = P.poster([["THE GREAT", 54, "#d8323a"], ["REPAIR CONTEST", 54, "#d8323a"], ["MAN vs MACHINE", 40, "#1b1b1b"], ["---", 20], ["1st PRIZE:", 34, "#1b1b1b"], ["THE GOLDEN WRENCH", 36, "#c48a00"], ["---", 20], ["SIGN UP:", 34, "#1b1b1b"], ["1. ______________", 34, "#9a8a6a"], ["2. ______________", 34, "#9a8a6a"]], { w: 2.3, h: 2.4 });
    nb.add(po); po.position.set(0, 2.35, 0.09); H.poster = po;
    H.name1 = P.writing("ROBO-FIX X6", { w: 1.3, h: 0.2, color: "#1756c9", font: "900" }); nb.add(H.name1.group); H.name1.group.position.set(-0.55, 1.68, 0.1);
    H.name2 = P.writing("Walter, 78", { w: 1.3, h: 0.24 }); nb.add(H.name2.group); H.name2.group.position.set(-0.55, 1.36, 0.1);
    // 1st entry line y: poster centre 2.35, poster h 2.4 → canvas y→world: y = 2.35 + 1.2 - (cy/ch)*2.4
  }
  nb.updateMatrixWorld(true); H.boardPos = nb.localToWorld(V3(0, 2.35, 0.1)); H.posterNames = nb.localToWorld(V3(0, 1.5, 0.1));

  // ---------------------------------------------------------------- contest stage (parts 2 and 3)
  const st = (H.stage = new THREE.Group()); T.add(st); st.position.set(0, 0, -64);
  { box(st, 13, 1.0, 5, "#a8743e", 0, 0.5, 0); box(st, 13.2, 0.14, 5.2, "#7a4a2a", 0, 1.06, 0); for (let k = 0; k < 6; k++) box(st, 13 / 6 - 0.05, 0.9, 0.05, k % 2 ? "#d8323a" : "#ffffff", -13 / 2 + 13 / 12 + (k * 13) / 6, 0.5, 2.53);
    for (const x of [-6.2, 6.2]) cyl(st, 0.14, 0.14, 7, "#7a4a2a", x, 3.5, -2, 8);
    const ban = B.sign(st, "THE GREAT REPAIR CONTEST", { w: 11.6, h: 1.3, bg: "#ffd84a", fg: "#d8323a", border: "#d8323a", size: 0.52 }); ban.position.set(0, 6.3, -2);
    H.tables = new THREE.Group(); st.add(H.tables);
    for (const x of [-3, 3]) { box(H.tables, 2.6, 0.14, 1.4, "#f4ecd8", x, 2.05, 0.4); for (const sx of [-1, 1]) box(H.tables, 0.1, 0.95, 0.1, "#7a4a2a", x + sx * 1.1, 1.55, 0.4); }
    H.stool = box(st, 0.5, 0.5, 0.5, "#7a4a2a", 3, 1.37, -1.1);
    H.trophy = P.goldenWrench(); st.add(H.trophy); H.trophy.position.set(0, 1.12, 1.6); H.trophy.scale.setScalar(1.2);
    // scoreboard
    H.scores = {}; const sb = new THREE.Group(); st.add(sb); sb.position.set(8.2, 0, 0.5); sb.rotation.y = -0.45;
    for (const x of [-0.9, 0.9]) cyl(sb, 0.08, 0.08, 4, "#2b2f3a", x, 2, 0, 8);
    for (const sc of ["0 : 0", "1 : 0", "2 : 0"]) { const tex = canvasTex(512, 384, (c, w, h) => { c.fillStyle = "#16202c"; c.fillRect(0, 0, w, h); c.fillStyle = "#25c6f0"; c.font = "900 52px Inter"; c.textAlign = "center"; c.fillText("ROBOT", 130, 70); c.fillStyle = "#ffd84a"; c.fillText("GRANDPA", 380, 70); c.fillStyle = "#ffffff"; c.font = "900 190px Inter"; c.textBaseline = "middle"; c.fillText(sc, w / 2, 230); }); const m = mesh(new THREE.PlaneGeometry(2.6, 1.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), sb, 0, 3.6, 0.05); H.scores[sc] = m; m.visible = sc === "0 : 0"; }
    box(sb, 2.8, 2.15, 0.08, "#2b2f3a", 0, 3.6, 0);
    // benches for the audience (face -z towards the stage)
    for (let row = 0; row < 3; row++) for (const sx of [-1, 1]) { const b = box(T, 6.5, 0.12, 0.6, "#8a5a34", sx * 4.4, 0.55, -55 + row * 2.4); for (const lx of [-2.8, 2.8]) box(T, 0.12, 0.55, 0.5, "#6b4226", sx * 4.4 + lx, 0.27, -55 + row * 2.4); }
  }
  H.stageY = 1.12;

  // ================================================================ WORKSHOP interior
  const W = S.shop;
  W.background = new THREE.Color("#2a1c12");
  W.add(new THREE.HemisphereLight("#fff3dd", "#6b4a30", 1.5)); { const d = new THREE.DirectionalLight("#fff0d0", 1.2); d.position.set(3, 8, 6); W.add(d); }
  B.room(W, { w: 11, d: 9, h: 4.4, wall: "#f2d8a8", wall2: "#ead0a0" });
  { box(W, 7, 0.16, 1.3, "#8a5a34", 0, 1.0, -3.9); for (const x of [-3.3, 3.3]) box(W, 0.16, 1.0, 1.2, "#6b4226", x, 0.5, -3.9);
    box(W, 3.2, 0.14, 1.3, "#9a6a3e", 0, 1.0, -0.9); for (const x of [-1.45, 1.45]) for (const z of [-1.4, -0.4]) box(W, 0.12, 1.0, 0.12, "#6b4226", x, 0.5, z);
    const peg = canvasTex(512, 256, (c) => { c.fillStyle = "#d9b98a"; c.fillRect(0, 0, 512, 256); c.fillStyle = "#b8956a"; for (let y = 16; y < 256; y += 32) for (let x = 16; x < 512; x += 32) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); } c.fillStyle = "#4a4f57"; c.fillRect(160, 50, 18, 150); c.beginPath(); c.arc(169, 50, 26, 0, TAU); c.fill(); c.fillStyle = "#d8323a"; c.fillRect(280, 110, 16, 90); c.fillRect(310, 110, 16, 90); c.fillStyle = "#4a4f57"; c.fillRect(380, 70, 90, 14); c.fillRect(380, 70, 14, 110); c.fillRect(40, 60, 70, 16); for (let k = 0; k < 8; k++) c.fillRect(44 + k * 8, 76, 4, 10); });
    mesh(new THREE.PlaneGeometry(5, 2.4), new THREE.MeshToonMaterial({ map: peg }), W, -1.4, 2.5, -4.45);
    H.wsHammer = P.hammer(); W.add(H.wsHammer); H.wsHammer.position.set(-3.1, 2.15, -4.38); H.wsHammer.rotation.z = 0.15;
    H.wsToaster = P.toaster(); W.add(H.wsToaster); H.wsToaster.position.set(-0.75, 1.07, -0.8);
    H.wsRadio = P.radio(); W.add(H.wsRadio); H.wsRadio.position.set(0.75, 1.07, -0.95);
    H.wsCuckoo = P.cuckooClock(); W.add(H.wsCuckoo); H.wsCuckoo.position.set(2.1, 2.95, -4.5);
    H.wsBike = P.bike({ color: "#e8505b" }); W.add(H.wsBike); H.wsBike.position.set(3.2, 0, -0.6); H.wsBike.rotation.y = 0.15;
    // shelf with old clocks
    box(W, 0.6, 0.08, 3, "#8a5a34", -5.2, 2.4, -1.6); box(W, 0.6, 0.08, 3, "#8a5a34", -5.2, 1.5, -1.6);
    for (let k = 0; k < 3; k++) { const c = P.clockFace(0.28, { rim: "#7a4a2a" }); c.set(2 + k * 3.3); W.add(c.group); c.group.position.set(-5.05, 2.75, -2.6 + k); c.group.rotation.y = Math.PI / 2; }
    const lamp = new THREE.PointLight("#ffd9a0", 16, 9, 1.5); lamp.position.set(0, 3.0, -0.6); W.add(lamp);
    cyl(W, 0.02, 0.02, 0.9, "#222", 0, 3.95, -0.9, 6); const sh = mesh(new THREE.ConeGeometry(0.4, 0.35, 16, 1, true), toon("#3aa76d", { side: THREE.DoubleSide }), W, 0, 3.45, -0.9); mesh(new THREE.SphereGeometry(0.12, 10, 8), glow("#fff3c2"), W, 0, 3.32, -0.9);
    H.wsBell = new THREE.Group(); W.add(H.wsBell); H.wsBell.position.set(4.6, 3.3, 1.5); H.wsBell.add(P.bigBell(0.16, "#e0b440"));
    box(W, 0.12, 2.8, 1.4, "#8a5a34", 5.44, 1.4, 1.5);
  }

  // ================================================================ TOWER interior
  const R = S.tower;
  R.background = new THREE.Color("#0c0a10");
  R.fog = new THREE.Fog("#0c0a10", 10, 30);
  R.add(new THREE.HemisphereLight("#7c88b8", "#2a1a10", 0.7));
  { const brick = canvasTex(512, 512, (c) => { c.fillStyle = "#3b3038"; c.fillRect(0, 0, 512, 512); const q = rng(8); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const v = 70 + q() * 30; c.fillStyle = `rgb(${v + 10},${v},${v + 4})`; c.fillRect(x * 64 + (y % 2) * 32 - 30, y * 32 + 2, 60, 28); } }, { repeat: [3, 5] });
    const wm = new THREE.MeshToonMaterial({ map: brick });
    for (const [x, z, ry] of [[0, -4.5, 0], [-4.5, 0, Math.PI / 2], [4.5, 0, -Math.PI / 2], [0, 4.5, Math.PI]]) { const m = mesh(new THREE.PlaneGeometry(9, 22), wm, R, x, 3, z); m.rotation.y = ry; }
    const fl = B.TEX.wood(); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(4, 4);
    const floor = new THREE.Shape(); floor.moveTo(-4.5, -4.5); floor.lineTo(4.5, -4.5); floor.lineTo(4.5, 4.5); floor.lineTo(-4.5, 4.5); floor.closePath(); const hole = new THREE.Path(); hole.moveTo(-4.4, 4.4); hole.lineTo(-2.4, 4.4); hole.lineTo(-2.4, -0.6); hole.lineTo(-4.4, -0.6); hole.closePath(); floor.holes.push(hole);
    const fm = mesh(new THREE.ShapeGeometry(floor), new THREE.MeshToonMaterial({ map: fl }), R); fm.rotation.x = -Math.PI / 2;
    B.flat(R, new THREE.PlaneGeometry(9, 9), "#1a1416", 0, -7.5, 0);
    // stairs from y=-7 (z=+4) up to the floor (z=-0.6) along the left wall
    for (let k = 0; k < 14; k++) { const y = -7 + (k + 1) * 0.5, z = 4.2 - k * 0.36; box(R, 1.8, 0.12, 0.42, "#8a5a34", -3.4, y - 0.06, z); }
    const rail = B.stick(R, V3(-2.5, -6, 4.2), V3(-2.5, 1, -0.8), "#6b4226", 0.05); rail.material = toon("#6b4226");
    // beams
    for (const y of [6.5, 9.5]) { box(R, 9, 0.4, 0.4, "#5a3a22", 0, y, 0); box(R, 0.4, 0.4, 9, "#5a3a22", 0, y, 0); }
    // dial from inside (glowing), on the back wall
    const cf = (H.tclock = P.clockFace(2.3, { back: true, rim: "#5a4a3a" })); R.add(cf.group); cf.group.position.set(0, 3.2, -4.42);
    const dl = new THREE.PointLight("#ffd9a0", 26, 12, 1.4); dl.position.set(0, 3.2, -3.2); R.add(dl);
    // mechanism frame
    const fr = "#3a3f48"; for (const x of [-2.2, 2.2]) box(R, 0.18, 3.6, 0.18, fr, x, 1.8, -2.6); box(R, 4.6, 0.18, 0.18, fr, 0, 3.6, -2.6); box(R, 4.6, 0.18, 0.18, fr, 0, 0.5, -2.6);
    box(R, 0.12, 0.12, 1.9, "#7b838d", 0, 3.2, -3.5);
    H.gears = [];
    const addG = (R0, teeth, x, y, z, color, ratio, broken = 0) => { const g = P.gear(R0, { teeth, color, broken, depth: 0.16 }); R.add(g); g.position.set(x, y, z); H.gears.push({ g, ratio, base: (x * 7 + y * 3) % 1 }); cyl(R, 0.06, 0.06, 0.6, "#7b838d", x, y, z - 0.25, 8).rotation.x = Math.PI / 2; return g; };
    addG(1.15, 24, 0, 2.2, -2.35, "#c58a3a", 1);
    addG(0.62, 13, 1.66, 2.62, -2.35, "#b07030", -24 / 13);
    addG(0.5, 11, -1.5, 2.9, -2.35, "#d4a634", -24 / 11);
    addG(0.42, 9, -1.62, 1.35, -2.35, "#b07030", -24 / 9);
    H.brokenGear = P.gear(0.3, { teeth: 8, color: "#7a4a2a", broken: 3, depth: 0.14, spokes: 0 }); R.add(H.brokenGear); H.gearSlot = V3(1.12, 1.4, -2.25); H.brokenGear.position.copy(H.gearSlot);
    H.newGear = P.gear(0.3, { teeth: 8, color: "#dfe5ec", depth: 0.14, spokes: 0 }); R.add(H.newGear); H.newGear.visible = false;
    cyl(R, 0.05, 0.05, 0.5, "#7b838d", 1.12, 1.4, -2.5, 8).rotation.x = Math.PI / 2;
    // pendulum
    H.pendulum = new THREE.Group(); R.add(H.pendulum); H.pendulum.position.set(0, 0.9, -2.2);
    { const rod = box(H.pendulum, 0.05, 2.6, 0.05, "#7b838d", 0, -1.3, 0); const bob = cyl(H.pendulum, 0.32, 0.32, 0.08, "#d4a634", 0, -2.6, 0, 24); bob.rotation.x = Math.PI / 2; }
    H.pendulum.position.set(0, 1.85, -1.95); H.pendulum.scale.setScalar(0.6);
    // bell above
    H.tBell = new THREE.Group(); R.add(H.tBell); H.tBell.position.set(0.6, 9.3, -0.6); H.tBell.add(P.bigBell(1.2));
    const rope = box(R, 0.04, 6.2, 0.04, "#c9a46a", 0.6, 4.6, -0.6);
    // high window light shaft + dust
    const win = box(R, 1.2, 1.6, 0.1, "#dff4ff", 3.6, 7.8, -4.42); win.material = glow("#cfefff");
    const shaft = mesh(new THREE.CylinderGeometry(0.5, 1.8, 10, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#fff2c8", transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }), R, 1.6, 3.6, -1.8);
    shaft.rotation.set(-0.55, 0, 0.42);
    const sp = new THREE.SpotLight("#fff2d0", 40, 20, 0.5, 0.6, 1.2); sp.position.set(3.6, 7.8, -4.2); sp.target.position.set(0, 0, 0); R.add(sp, sp.target);
    const q = rng(77), N = 220, pos = new Float32Array(N * 3); H.dustBase = [];
    for (let i = 0; i < N; i++) { const p = [q() * 8 - 4, q() * 9 - 1, q() * 8 - 4]; H.dustBase.push(p); pos.set(p, i * 3); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    H.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: "#fff1c8", size: 0.05, transparent: true, opacity: 0.7, depthWrite: false })); R.add(H.dust);
    // workbench spot for filing the spoon (small table)
    box(R, 1.6, 0.1, 0.9, "#8a5a34", 2.6, 1.0, 1.0); for (const x of [1.95, 3.25]) box(R, 0.1, 1.0, 0.8, "#6b4226", x, 0.5, 1.0);
    H.vise = box(R, 0.3, 0.25, 0.25, "#3b6ea5", 2.3, 1.18, 1.0);
  }
  H.towerLantern = new THREE.PointLight("#ffcf8a", 0, 6, 1.6); R.add(H.towerLantern);

  // ================================================================ CAST
  const C = {};
  C.grandpa = new B.BlockChar(T, { skin: "#f2c09a", shirt: "#c9d3e0", pants: "#4a3f35", shoes: "#3b2a1a", hair: "sides", hairColor: "#e6e6e6", beard: true, beardColor: "#eeeeee", glasses: true, apron: "#3c6e9e" });
  C.kid = new B.BlockChar(T, { skin: "#f6cfa8", shirt: "#ff9f43", pants: "#3a7d44", shoes: "#ffffff", hair: "spiky", hairColor: "#3b2a1a", scale: 0.8 });
  C.mayor = new B.BlockChar(T, { skin: "#d39b6e", shirt: "#6c3aa8", pants: "#2b2f3a", hat: "tophat", hatColor: "#1b1b1b", hatBand: "#d8323a", emblem: "★", emblemColor: "#ffd84a", beard: true, beardColor: "#3b2a1a", hair: "short", hairColor: "#3b2a1a" });
  C.robot = new P.Robot(T, {});
  C.crowd = [];
  { const q = rng(55), shirts = ["#ff5f6d", "#3fa7ff", "#58d68d", "#b388ff", "#ffd23f", "#ff9f43", "#26c6da", "#ec6fbf", "#8bc34a", "#f06292"], hairs = ["short", "bob", "spiky", "bun", "long", "short", "sides"], hats = ["none", "none", "cap", "beanie", "none", "none"];
    for (let i = 0; i < 16; i++) C.crowd.push(new B.BlockChar(T, { skin: B.SKINS[(i * 3) % 5], shirt: shirts[i % shirts.length], pants: ["#2b3550", "#4a3f35", "#3a7d44", "#5a5a6a"][i % 4], hair: hairs[i % hairs.length], hairColor: ["#3b2a1a", "#6b3e1f", "#d9a441", "#1b1b1b", "#b0502a", "#9a9a9a"][(i * 5) % 6], hat: hats[i % hats.length], hatColor: shirts[(i + 3) % shirts.length], glasses: i % 5 === 2, scale: 0.92 + q() * 0.16 })); }
  // held props
  C.grandpa.hold("hammer", P.hammer(), 1); C.grandpa.hold("pliers", P.pliers(), -1); C.grandpa.hold("pen", P.pen(), 1); C.grandpa.hold("spoon", P.spoon(), -1);
  C.grandpa.hold("file", P.file(), 1); C.grandpa.hold("toolbox", P.toolbox(), -1); C.grandpa.hold("gear", P.gear(0.3, { teeth: 8, color: "#dfe5ec", depth: 0.14, spokes: 0 }), 1);
  C.grandpa.props.toolbox.position.set(0, -0.62, 0); C.grandpa.props.toolbox.rotation.y = Math.PI / 2;
  C.grandpa.props.gear.rotation.x = Math.PI / 2; C.grandpa.props.gear.position.y = -0.08;
  for (const k of ["hammer", "pliers", "pen", "spoon", "file"]) { C.grandpa.props[k].rotation.x = Math.PI / 2; C.grandpa.props[k].position.z = 0.02; }
  C.kid.hold("phone", (() => { const g = new THREE.Group(); box(g, 0.14, 0.26, 0.03, "#1b1b1b"); box(g, 0.12, 0.22, 0.01, "#5fc8ff", 0, 0, 0.02); return g; })(), 1);
  C.crowd.forEach((c, i) => c.hold("phone", (() => { const g = new THREE.Group(); box(g, 0.14, 0.26, 0.03, "#1b1b1b"); box(g, 0.12, 0.22, 0.01, "#5fc8ff", 0, 0, 0.02); return g; })(), 1));
  C.crowd.forEach((c, i) => c.hold("toaster", (() => { const t = P.toaster(); t.scale.setScalar(0.6); t.position.set(0, -0.1, 0.25); return t; })(), -1));

  H.place = (ch, name) => { if (ch.root.parent !== S[name]) S[name].add(ch.root); ch.root.visible = true; };
  H.hideAll = () => { for (const c of [C.grandpa, C.kid, C.mayor, C.robot, ...C.crowd]) c.root.visible = false; };
  H.tickWorld = (t) => {
    H.clouds(t);
    for (const [f, ph] of H.bunting) f.rotation.z = Math.sin(t * 2.4 + ph) * 0.18;
    const pa = H.dust.geometry.attributes.position; H.dustBase.forEach((p, i) => pa.setXYZ(i, p[0] + Math.sin(t * 0.3 + i) * 0.3, ((p[1] + t * 0.08 + 1) % 9) - 1, p[2] + Math.cos(t * 0.25 + i * 1.3) * 0.3)); pa.needsUpdate = true;
  };
  return { S, H, C, P };
}
