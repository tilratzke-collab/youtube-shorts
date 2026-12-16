// props.js – reusable props and the robot character for the 3D block Shorts (own designs).
// Every builder returns a THREE.Group (origin at the prop's base or grip) so it can be placed or held.
import { THREE, TAU, V3, clamp, lerp, mesh, box, roundedBox, canvasTex, toon, INK, rng } from "./blockworld.js";

const metal = (c = "#c9d2dc") => toon(c);
const G = () => new THREE.Group();
const cyl = (parent, r0, r1, h, color, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), color, parent, x, y, z);
const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

// ------------------------------------------------------------------ tools
/** Claw hammer, grip at origin, head up (+y). */
export function hammer() {
  const g = G(); cyl(g, 0.045, 0.055, 0.62, "#b5773e", 0, 0.2, 0, 10);
  cyl(g, 0.05, 0.05, 0.12, "#2b2b2b", 0, -0.05, 0, 10);
  box(g, 0.36, 0.12, 0.12, "#59606b", 0.04, 0.54, 0); box(g, 0.1, 0.13, 0.13, "#3b4048", -0.12, 0.54, 0);
  return g;
}
/** Pliers with red grips. */
export function pliers() {
  const g = G();
  for (const s of [-1, 1]) { const a = box(g, 0.05, 0.42, 0.04, "#d8323a", s * 0.04, 0.05, 0); a.rotation.z = s * 0.12; const b = box(g, 0.035, 0.2, 0.035, "#8c949e", s * 0.012, 0.34, 0); b.rotation.z = -s * 0.06; }
  cyl(g, 0.03, 0.03, 0.06, "#59606b", 0, 0.25, 0, 10).rotation.x = Math.PI / 2;
  return g;
}
export function wrench(color = "#9aa3ad", { emissive = null } = {}) {
  const g = G(), m = emissive ? new THREE.MeshToonMaterial({ color, emissive, emissiveIntensity: 0.35 }) : toon(color);
  mesh(roundedBox(0.09, 0.62, 0.04, 0.015), m, g, 0, 0.25, 0);
  const head = mesh(new THREE.TorusGeometry(0.1, 0.04, 8, 18, TAU * 0.78), m, g, 0, 0.62, 0); head.rotation.z = Math.PI / 2 + 0.45;
  mesh(new THREE.TorusGeometry(0.07, 0.03, 8, 16), m, g, 0, -0.08, 0);
  return g;
}
/** The golden wrench trophy on a small pedestal (origin at pedestal base). */
export function goldenWrench() {
  const g = G(); cyl(g, 0.32, 0.38, 0.2, "#7a4a2a", 0, 0.1, 0, 20); cyl(g, 0.24, 0.28, 0.12, "#5a341c", 0, 0.26, 0, 20);
  const w = wrench("#ffcc33", { emissive: "#ffb000" }); w.scale.setScalar(1.25); w.position.y = 0.42; g.add(w); g.userData.wrench = w;
  return g;
}
export function pen() { const g = G(); cyl(g, 0.025, 0.025, 0.32, "#2a5bd7", 0, 0.12, 0, 8); mesh(new THREE.ConeGeometry(0.025, 0.06, 8), "#1b1b1b", g, 0, -0.07, 0).rotation.x = Math.PI; return g; }
/** Old dented toolbox. */
export function toolbox() {
  const g = G(); box(g, 0.9, 0.42, 0.42, "#b3362e", 0, 0.21, 0); box(g, 0.92, 0.06, 0.44, "#8e2a24", 0, 0.44, 0);
  for (const s of [-1, 1]) box(g, 0.05, 0.22, 0.05, "#55585e", s * 0.22, 0.57, 0); box(g, 0.5, 0.05, 0.06, "#55585e", 0, 0.68, 0);
  box(g, 0.2, 0.08, 0.02, "#d9b44a", 0, 0.3, 0.215); box(g, 0.25, 0.1, 0.02, "#7d2520", -0.25, 0.14, 0.212); // rust patch
  return g;
}
export function spoon() {
  const g = G(); const b = mesh(new THREE.SphereGeometry(0.07, 14, 10), metal("#dfe5ec"), g, 0, 0.36, 0); b.scale.set(1, 1.5, 0.35);
  box(g, 0.035, 0.36, 0.015, "#dfe5ec", 0, 0.12, 0); return g;
}
/** Flat file (metalwork). */
export function file() { const g = G(); box(g, 0.05, 0.42, 0.015, "#7b838d", 0, 0.32, 0); cyl(g, 0.035, 0.03, 0.16, "#7a4a2a", 0, 0.04, 0, 8); return g; }

// ------------------------------------------------------------------ gears
/** Gear facing +z, centred at origin. broken = number of missing teeth (0 = whole). */
export function gear(R = 1, { teeth = 16, depth = 0.18, color = "#c58a3a", hole = 0.22, broken = 0, spokes = 4 } = {}) {
  const s = new THREE.Shape(), n = teeth, tr = R * 0.16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 0.5) / n) * TAU, a2 = ((i + 1) / n) * TAU, miss = i >= n - broken;
    const pts = miss ? [[R - tr, a0], [R - tr * 1.6, a1], [R - tr, a2]] : [[R - tr, a0], [R + tr * 0.9, a0 + 0.1 / n * TAU], [R + tr * 0.9, a1 - 0.1 / n * TAU], [R - tr, a1], [R - tr, a2]];
    pts.forEach(([r, a], k) => (i === 0 && k === 0 ? s.moveTo(Math.cos(a) * r, Math.sin(a) * r) : s.lineTo(Math.cos(a) * r, Math.sin(a) * r)));
  }
  s.closePath();
  if (spokes > 0) for (let k = 0; k < spokes; k++) {
    const h = new THREE.Path(), a = (k / spokes) * TAU + 0.35, ra = R * 0.62, rb = hole + 0.12 * R, w = TAU / spokes * 0.32;
    h.moveTo(Math.cos(a - w) * rb, Math.sin(a - w) * rb); h.lineTo(Math.cos(a - w) * ra, Math.sin(a - w) * ra);
    h.absarc(0, 0, ra, a - w, a + w, false); h.lineTo(Math.cos(a + w) * rb, Math.sin(a + w) * rb); h.absarc(0, 0, rb, a + w, a - w, true); s.holes.push(h);
  }
  const hp = new THREE.Path(); hp.absarc(0, 0, hole * R * 0.6 + 0.02, 0, TAU, true); s.holes.push(hp);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 6 });
  geo.translate(0, 0, -depth / 2);
  const g = G(); mesh(geo, color, g); return g;
}

// ------------------------------------------------------------------ broken things
export function toaster() {
  const g = G(); mesh(roundedBox(0.62, 0.42, 0.36, 0.08), metal("#d7dde4"), g, 0, 0.23, 0);
  for (const x of [-0.12, 0.12]) box(g, 0.08, 0.02, 0.26, "#2b2b2b", x, 0.445, 0);
  box(g, 0.04, 0.1, 0.06, "#2b2b2b", 0.33, 0.3, 0); box(g, 0.64, 0.04, 0.38, "#3a3f46", 0, 0.02, 0);
  const toast = G(); g.add(toast); g.userData.toast = toast;
  for (const x of [-0.12, 0.12]) { mesh(roundedBox(0.06, 0.3, 0.24, 0.03), "#e0a45a", toast, x, 0.42, 0); }
  toast.position.y = -0.12;
  const smoke = G(); g.add(smoke); g.userData.smoke = smoke;
  for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry(0.08 + k * 0.03, 1), new THREE.MeshToonMaterial({ color: "#6b6b6b", transparent: true, opacity: 0.7 }), smoke, (k % 2) * 0.08 - 0.04, 0.55 + k * 0.14, 0);
  return g;
}
/** Bicycle facing +x (side view along z). userData.front / rear wheel groups (rotate .rotation.z). */
export function bike({ color = "#2fa86b" } = {}) {
  const g = G(), wheel = (x) => { const w = G(); w.position.set(x, 0.42, 0); g.add(w); mesh(new THREE.TorusGeometry(0.38, 0.045, 8, 28), "#222", w); for (let k = 0; k < 6; k++) { const s = box(w, 0.012, 0.74, 0.012, "#bfc6ce"); s.rotation.z = (k / 6) * Math.PI; } cyl(w, 0.05, 0.05, 0.08, "#888", 0, 0, 0, 8).rotation.x = Math.PI / 2; return w; };
  g.userData.rear = wheel(-0.6); g.userData.front = wheel(0.62);
  const bar = (a, b) => { const d = b.clone().sub(a), m = cyl(g, 0.035, 0.035, d.length(), color); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m; };
  const P = { rear: V3(-0.6, 0.42, 0), crank: V3(0, 0.42, 0), seat: V3(-0.18, 1.0, 0), head: V3(0.45, 1.0, 0), front: V3(0.62, 0.42, 0) };
  bar(P.rear, P.crank); bar(P.crank, P.seat); bar(P.seat, P.rear); bar(P.seat, P.head); bar(P.crank, P.head); bar(P.head, P.front); bar(P.head, V3(0.43, 1.18, 0));
  box(g, 0.3, 0.06, 0.14, "#222", -0.2, 1.07, 0); box(g, 0.05, 0.05, 0.5, "#222", 0.42, 1.2, 0);
  cyl(g, 0.09, 0.09, 0.04, "#555", 0, 0.42, 0.05).rotation.x = Math.PI / 2;
  return g;
}
export function radio() {
  const g = G(); mesh(roundedBox(0.8, 0.5, 0.3, 0.06), "#a0642e", g, 0, 0.27, 0);
  const grille = canvasTex(128, 128, (c) => { c.fillStyle = "#e9d8b4"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#8b6a3e"; for (let y = 8; y < 128; y += 14) for (let x = 8; x < 128; x += 14) { c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); } });
  mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshToonMaterial({ map: grille }), g, -0.18, 0.27, 0.152);
  box(g, 0.3, 0.1, 0.02, "#f3e7c9", 0.18, 0.36, 0.152); box(g, 0.01, 0.08, 0.025, "#d8323a", 0.14, 0.36, 0.16);
  for (const x of [0.1, 0.26]) cyl(g, 0.045, 0.045, 0.04, "#3a2a1a", x, 0.18, 0.16, 12).rotation.x = Math.PI / 2;
  const ant = cyl(g, 0.012, 0.012, 0.6, "#bfc6ce", 0.3, 0.75, -0.05, 6); ant.rotation.z = -0.4;
  return g;
}
/** Cuckoo clock (wall-mounted, back at z=0). userData.bird pops out (.position.z), hands rotate. */
export function cuckooClock() {
  const g = G(); box(g, 0.7, 0.8, 0.3, "#7a4a2a", 0, 0, 0.15);
  for (const s of [-1, 1]) { const r = box(g, 0.56, 0.08, 0.4, "#4f2e17", s * 0.22, 0.52, 0.17); r.rotation.z = -s * 0.62; }
  const face = canvasTex(128, 128, (c) => { c.fillStyle = "#f3e7c9"; c.beginPath(); c.arc(64, 64, 60, 0, TAU); c.fill(); c.fillStyle = "#2b1a0e"; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; c.fillRect(64 + Math.cos(a) * 48 - 3, 64 + Math.sin(a) * 48 - 3, 6, 6); } });
  mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ map: face }), g, 0, -0.08, 0.31);
  box(g, 0.02, 0.15, 0.01, "#111", 0, -0.02, 0.32); const mh = box(g, 0.02, 0.1, 0.01, "#111", 0.03, -0.1, 0.32); mh.rotation.z = 1;
  box(g, 0.18, 0.16, 0.02, "#2b1a0e", 0, 0.28, 0.31);
  const bird = G(); g.add(bird); bird.position.set(0, 0.28, 0.25); g.userData.bird = bird;
  mesh(new THREE.SphereGeometry(0.07, 10, 8), "#ffd23f", bird); mesh(new THREE.ConeGeometry(0.03, 0.07, 6), "#ff8c42", bird, 0, 0, 0.08).rotation.x = Math.PI / 2;
  for (const x of [-0.12, 0.12]) { box(g, 0.01, 0.5, 0.01, "#333", x, -0.65, 0.2); const p = mesh(new THREE.ConeGeometry(0.06, 0.2, 8), "#5a3a1a", g, x, -0.98, 0.2); p.rotation.x = Math.PI; }
  return g;
}

// ------------------------------------------------------------------ paper
/** Poster with a drawn layout; `lines` [[text, size, color], …] top to bottom. Faces +z. */
export function poster(lines, { w = 1.6, h = 2.2, bg = "#fff4d6", border = "#d8323a" } = {}) {
  const tex = canvasTex(512, Math.round(512 * h / w), (c, cw, ch) => {
    c.fillStyle = border; c.fillRect(0, 0, cw, ch); c.fillStyle = bg; c.fillRect(14, 14, cw - 28, ch - 28);
    let y = 40; c.textAlign = "center"; c.textBaseline = "top";
    for (const [t, s, col] of lines) { if (t === "---") { c.fillStyle = "#c9b48a"; c.fillRect(60, y + s / 2, cw - 120, 4); y += s; continue; } c.fillStyle = col || "#1b1b1b"; c.font = `900 ${s}px Inter, Arial, sans-serif`; c.fillText(t, cw / 2, y); y += s * 1.18; }
  });
  const g = G(); mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: tex }), g); return g;
}
/** Handwritten text strip that can be "written" from left to right: returns {group, set(u)}. */
export function writing(text, { w = 1.1, h = 0.22, color = "#1d3fa8", font = "italic 800" } = {}) {
  const tex = canvasTex(512, Math.round(512 * h / w), (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = color; c.font = `${font} ${Math.round(ch * 0.78)}px "Comic Sans MS", Inter, Arial`; c.textBaseline = "middle"; c.fillText(text, 10, ch / 2 + 2); });
  const geo = new THREE.PlaneGeometry(w, h); geo.translate(w / 2, 0, 0);
  const m = mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true }), null);
  const g = G(); g.add(m);
  return { group: g, set(u) { u = clamp(u); m.visible = u > 0.01; m.scale.x = Math.max(0.001, u); tex.repeat.x = Math.max(0.001, u); } };
}

// ------------------------------------------------------------------ clock dial (tower)
/** Big clock face facing +z with hour/minute hands. returns {group, set(hours)} (hours float, e.g. 11.97). */
export function clockFace(R = 1.6, { rim = "#2b2f3a", face = "#fff8e6", back = false } = {}) {
  const g = G();
  const tex = canvasTex(512, 512, (c) => {
    c.fillStyle = face; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); c.strokeStyle = "#1b1b1b"; c.lineWidth = 10; c.stroke();
    c.fillStyle = "#1b1b1b"; c.font = "900 64px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const N = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU - Math.PI / 2; c.save(); c.translate(256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190); c.rotate(a + Math.PI / 2); c.font = `900 ${k % 3 ? 44 : 56}px Georgia, serif`; c.fillText(N[k], 0, 0); c.restore(); }
    for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU; c.fillRect(256 + Math.cos(a) * 232 - 3, 256 + Math.sin(a) * 232 - 3, 6, 6); }
  });
  if (back) tex.wrapS = THREE.RepeatWrapping, tex.repeat.x = -1;
  mesh(new THREE.CircleGeometry(R, 48), back ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, color: "#ffe9b0" }) : new THREE.MeshToonMaterial({ map: tex }), g);
  const ring = mesh(new THREE.TorusGeometry(R, R * 0.07, 10, 48), rim, g);
  const hand = (len, wd, col) => { const p = G(); g.add(p); p.position.z = 0.04; const geo = new THREE.BoxGeometry(wd, len, 0.04); geo.translate(0, len * 0.42, 0); mesh(geo, col, p); return p; };
  const hh = hand(R * 0.55, R * 0.09, "#1b1b1b"), mh = hand(R * 0.82, R * 0.055, "#1b1b1b");
  mesh(new THREE.CylinderGeometry(R * 0.07, R * 0.07, 0.06, 16), "#d4a634", g, 0, 0, 0.08).rotation.x = Math.PI / 2;
  const dir = back ? 1 : -1;
  return { group: g, set(hours) { hh.rotation.z = dir * (hours / 12) * TAU; mh.rotation.z = dir * (hours % 1) * TAU; } };
}
/** Church/tower bell (origin at the hanging point). */
export function bigBell(R = 0.9, color = "#d4a634") {
  const g = G(); const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(new THREE.Vector2(R * (0.35 + 0.65 * Math.pow(u, 1.8)) + (u > 0.9 ? (u - 0.9) * R * 1.2 : 0), -u * R * 1.3)); }
  mesh(new THREE.LatheGeometry(pts, 28), toon(color, { side: THREE.DoubleSide, emissive: "#3a2400", emissiveIntensity: 0.4 }), g);
  cyl(g, R * 0.36, R * 0.36, 0.08, color, 0, 0, 0, 20); mesh(new THREE.SphereGeometry(R * 0.14, 12, 8), "#5a4a2a", g, 0, -R * 1.2, 0);
  return g;
}

// ------------------------------------------------------------------ robot
const SCREENS = {};
function screenTex(kind) {
  if (SCREENS[kind]) return SCREENS[kind];
  return (SCREENS[kind] = canvasTex(512, 352, (c, w, h) => {
    const bg = kind === "error" || kind === "noblue" ? "#d81f26" : kind === "teach" ? "#1756c9" : "#0a1726";
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(255,255,255,0.06)"; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 3);
    const cy = "#3ff0ff"; c.fillStyle = c.strokeStyle = cy; c.lineCap = "round"; c.lineWidth = 26;
    const eyes = (dy = 0, hgt = 96, wd = 62) => { for (const x of [170, 342]) { c.beginPath(); c.roundRect(x - wd / 2, h / 2 - hgt / 2 - 18 + dy, wd, hgt, 26); c.fill(); } };
    const txt = (s, size, y, col = "#ffffff") => { c.fillStyle = col; c.font = `900 ${size}px Inter, Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, w / 2, y); };
    switch (kind) {
      case "eyes": eyes(); break;
      case "blink": c.fillRect(140, h / 2 - 30, 60, 18); c.fillRect(312, h / 2 - 30, 60, 18); break;
      case "smug": eyes(10, 50); c.fillRect(110, h / 2 - 60, 110, 16); c.fillRect(292, h / 2 - 60, 110, 16); break;
      case "happy": for (const x of [170, 342]) { c.beginPath(); c.arc(x, h / 2 + 10, 46, Math.PI + 0.35, TAU - 0.35); c.stroke(); } break;
      case "fast": eyes(0, 96, 62); txt("⚡ FAST ⚡", 52, h - 44, "#ffd84a"); break;
      case "scan": case "scan2": { c.fillStyle = "#0f3a2a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(80,255,170,0.35)"; c.lineWidth = 3; for (let x = 0; x < w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } const yy = kind === "scan" ? h * 0.35 : h * 0.65; c.fillStyle = "#5dffb0"; c.fillRect(0, yy - 8, w, 16); txt("SCANNING…", 48, h - 40, "#5dffb0"); break; }
      case "error": c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(w / 2, 40); c.lineTo(w / 2 + 70, 160); c.lineTo(w / 2 - 70, 160); c.closePath(); c.fill(); txt("!", 92, 112, "#d81f26"); txt("ERROR", 92, 250); break;
      case "noblue": txt("NO BLUEPRINT", 62, 130); txt("FOUND", 62, 210); txt("✕", 72, 290, "#ffd0d0"); break;
      case "dizzy": for (const x of [170, 342]) { c.lineWidth = 16; c.beginPath(); for (let a = 0; a < TAU * 2.2; a += 0.2) { const r = 6 + a * 7; c.lineTo(x + Math.cos(a) * r, h / 2 - 18 + Math.sin(a) * r); } c.stroke(); } break;
      case "sad": eyes(16, 60); c.lineWidth = 14; c.beginPath(); c.moveTo(120, h / 2 - 66); c.lineTo(214, h / 2 - 40); c.moveTo(392, h / 2 - 66); c.lineTo(298, h / 2 - 40); c.stroke(); break;
      case "teach": txt("TEACH", 96, 130); txt("ME", 96, 236); c.fillStyle = "#ff6b9a"; c.font = "900 46px Inter"; c.fillText("♥", w - 60, 60); break;
      case "wow": c.lineWidth = 18; for (const x of [170, 342]) { c.beginPath(); c.arc(x, h / 2 - 18, 52, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, h / 2 - 18, 16, 0, TAU); c.fill(); } break;
      case "done": txt("✓ DONE", 96, h / 2, "#5dffb0"); break;
      case "3s": txt("0:03", 120, h / 2 - 10, "#ffd84a"); txt("REPAIRED", 40, h - 50, "#3ff0ff"); break;
      case "9s": txt("0:09", 120, h / 2 - 10, "#ffd84a"); txt("REPAIRED", 40, h - 50, "#3ff0ff"); break;
    }
  }));
}
export const SCREEN_KINDS = ["eyes", "blink", "smug", "happy", "fast", "scan", "scan2", "error", "noblue", "dizzy", "sad", "teach", "wow", "done", "3s", "9s"];

/**
 * Own robot design: wheeled base, white egg-ish body, six jointed arms with different tool tips, screen face.
 * set({visible, pos, rotY, spin (body yaw on the base), screen, arms: "idle"|"work"|"flail"|"up"|"tuck"|"point",
 *      t (time for arm motion), roll (distance rolled, turns wheels), lean, bob, beam (0..1 scan beam), beamYaw})
 */
export class Robot {
  constructor(scene, { body = "#eef2f7", accent = "#25c6f0", scale = 1 } = {}) {
    const root = (this.root = G()); scene.add(root); root.scale.setScalar(scale);
    this.shadow = mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false }), root, 0, 0.02, 0); this.shadow.rotation.x = -Math.PI / 2;
    cyl(root, 0.58, 0.66, 0.32, "#3a4250", 0, 0.3, 0, 24);
    this.wheels = [0, 1, 2].map((k) => { const a = (k / 3) * TAU + Math.PI / 2, w = G(); w.position.set(Math.cos(a) * 0.45, 0.16, Math.sin(a) * 0.45); w.rotation.y = -a; root.add(w); const ww = cyl(w, 0.16, 0.16, 0.12, "#1e2229", 0, 0, 0, 16); ww.rotation.x = Math.PI / 2; box(w, 0.06, 0.3, 0.13, "#7b8794"); return w; });
    const top = (this.top = G()); top.position.y = 0.46; root.add(top);
    cyl(top, 0.22, 0.3, 0.2, "#7b8794", 0, 0.08, 0, 16);
    const torso = mesh(new THREE.SphereGeometry(0.58, 28, 18), body, top, 0, 0.72, 0); torso.scale.set(1, 1.08, 0.86);
    mesh(new THREE.TorusGeometry(0.565, 0.045, 8, 36), accent, top, 0, 0.66, 0).rotation.x = Math.PI / 2;
    this.chest = mesh(new THREE.CircleGeometry(0.11, 20), glow(accent), top, 0, 0.5, 0.5); this.chest.rotation.x = -0.25;
    mesh(new THREE.CircleGeometry(0.16, 22), "#3a4250", top, 0, 0.5, 0.495).rotation.x = -0.25;
    cyl(top, 0.12, 0.14, 0.18, "#7b8794", 0, 1.32, 0, 12);
    // screen head
    const head = (this.head = G()); head.position.y = 1.72; top.add(head);
    mesh(roundedBox(1.0, 0.72, 0.36, 0.1), body, head);
    mesh(roundedBox(0.9, 0.62, 0.06, 0.04), "#1a1f27", head, 0, 0, 0.16);
    this.screen = mesh(new THREE.PlaneGeometry(0.84, 0.56), new THREE.MeshBasicMaterial({ map: screenTex("eyes"), toneMapped: false }), head, 0, 0, 0.195); this.screenKind = "eyes";
    for (const s of [-1, 1]) cyl(head, 0.1, 0.1, 0.1, accent, s * 0.54, 0, 0, 14).rotation.z = Math.PI / 2;
    cyl(head, 0.015, 0.015, 0.36, "#7b8794", 0.28, 0.52, 0, 6); this.bulb = mesh(new THREE.SphereGeometry(0.07, 12, 8), glow("#ff4a4a"), head, 0.28, 0.72, 0);
    // six arms: three per side, each a shoulder group with upper arm + elbow group + tool
    const tools = ["claw", "screw", "wrench", "drill", "light", "claw"];
    this.arms = [];
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1, row = i % 3, sh = G();
      sh.position.set(side * 0.5, 1.02 - row * 0.24, 0.05 - row * 0.02); top.add(sh);
      mesh(new THREE.SphereGeometry(0.085, 10, 8), "#7b8794", sh);
      const up = cyl(sh, 0.045, 0.045, 0.46, "#c3ccd6", 0, -0.23, 0, 8);
      const el = G(); el.position.y = -0.46; sh.add(el); mesh(new THREE.SphereGeometry(0.065, 10, 8), accent, el);
      cyl(el, 0.038, 0.038, 0.4, "#c3ccd6", 0, -0.2, 0, 8);
      const tip = G(); tip.position.y = -0.42; el.add(tip); this._tool(tip, tools[i], accent);
      this.arms.push({ sh, el, side, row, i });
    }
    // scan beam (flat fan from the screen)
    const fan = new THREE.BufferGeometry(); fan.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.9, -2.6, 3.2, 0.9, -2.6, 3.2], 3));
    this.beam = mesh(fan, new THREE.MeshBasicMaterial({ color: "#5dffb0", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), head, 0, 0, 0.2);
    this.beam.visible = false;
  }
  _tool(g, kind, accent) {
    if (kind === "claw") for (const s of [-1, 1]) { const f = box(g, 0.04, 0.16, 0.05, "#59606b", s * 0.05, -0.06, 0); f.rotation.z = s * 0.3; }
    if (kind === "screw") { mesh(new THREE.ConeGeometry(0.04, 0.2, 8), "#59606b", g, 0, -0.08, 0).rotation.x = Math.PI; }
    if (kind === "wrench") { const w = mesh(new THREE.TorusGeometry(0.06, 0.025, 6, 12, TAU * 0.75), "#59606b", g, 0, -0.06, 0); w.rotation.z = -Math.PI / 4; }
    if (kind === "drill") { cyl(g, 0.06, 0.06, 0.1, accent, 0, -0.02, 0, 10); mesh(new THREE.ConeGeometry(0.025, 0.18, 6), "#59606b", g, 0, -0.16, 0).rotation.x = Math.PI; }
    if (kind === "light") mesh(new THREE.SphereGeometry(0.06, 10, 8), glow("#fff6c2"), g, 0, -0.04, 0);
  }
  headWorld(target = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(target); }
  set(p = {}) {
    const r = this.root;
    if (p.visible !== undefined) r.visible = p.visible;
    if (p.pos) r.position.copy(p.pos);
    r.rotation.y = p.rotY ?? 0;
    for (const w of this.wheels) w.children[0].rotation.y = (p.roll ?? 0) / 0.16;
    this.top.rotation.y = p.spin ?? 0; this.top.rotation.x = p.lean ?? 0; this.top.rotation.z = p.tilt ?? 0;
    this.top.position.y = 0.46 + Math.sin((p.t ?? 0) * 3) * 0.02 * (p.bob ?? 1);
    this.head.rotation.set(p.headPitch ?? 0, p.headYaw ?? 0, p.headTilt ?? 0);
    const k = p.screen || "eyes"; if (k !== this.screenKind) { this.screen.material.map = screenTex(k); this.screenKind = k; }
    this.bulb.material.color.set(k === "error" || k === "noblue" ? "#ff2a2a" : k === "teach" ? "#ffd84a" : "#3ff0ff");
    this.beam.visible = (p.beam ?? 0) > 0.01; this.beam.material.opacity = 0.32 * (p.beam ?? 0); this.beam.rotation.set(p.beamPitch ?? 0, p.beamYaw ?? 0, 0);
    const t = p.t ?? 0, mode = p.arms || "idle";
    for (const a of this.arms) {
      const s = a.side, ph = a.i * 1.7;
      let fx = 0.15, oz = 0.35 + a.row * 0.12, ex = 0.3;
      if (mode === "idle") { fx = 0.25 + Math.sin(t * 1.6 + ph) * 0.08; oz = 0.25 + a.row * 0.1; ex = 0.5; }
      if (mode === "work") { fx = 1.25 + Math.sin(t * 26 + ph) * 0.35; oz = 0.15 + a.row * 0.08 + Math.cos(t * 21 + ph) * 0.12; ex = 0.7 + Math.sin(t * 31 + ph) * 0.45; }
      if (mode === "flail") { fx = 1.2 + Math.sin(t * 14 + ph) * 1.3; oz = 0.9 + Math.cos(t * 11 + ph) * 0.5; ex = 0.4 + Math.sin(t * 17 + ph) * 0.6; }
      if (mode === "up") { fx = 2.6 + Math.sin(t * 8 + ph) * 0.2; oz = 0.55 + a.row * 0.15; ex = 0.2; }
      if (mode === "tuck") { fx = 0.05; oz = 0.12; ex = 1.4; }
      if (mode === "point") { if (a.i === 3) { fx = 1.5; oz = 0.1; ex = 0.05; } else { fx = 0.2; oz = 0.25 + a.row * 0.1; ex = 0.5; } }
      if (mode === "bow") { fx = 0.9; oz = 0.2 + a.row * 0.1; ex = 1.2; }
      a.sh.rotation.set(-fx, 0, s * oz); a.el.rotation.set(-ex, 0, 0);
    }
  }
}
