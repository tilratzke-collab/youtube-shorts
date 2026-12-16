// fx.js – fast-cut render loop with real motion blur, whip pans, freeze frames and a screen-space HUD
// (flash, speed lines, tint, vignette) for the 3D story Shorts. Pure function of t.
//
//   import { run2, sh } from "./lib/fx.js";
//   const SH = [ sh(0, "town", tgt, yaw, d, h, { whip: 1, fov: 34, dd: -1 }), ... ];
//   run2({ renderer, cam, S, SH, DUR, pose, look: (t) => ({ flash, lines, tint, tintA, vig, blur, shake, warp }) });
//
// look(t) fields (all optional): flash 0..1 (+ flashColor), lines 0..1 (speed lines), tint "#rrggbb" + tintA 0..1,
// vig 0..1 (vignette), blur {n, span} (motion-blur sub-frames over the last `span` s), shake (metres),
// warp (pose time instead of t: freeze frames / slow motion; the camera keeps moving).
import * as B from "./blockworld.js";
import { shot } from "./shots.js";
const { THREE, W, H, clamp, seg, eout, ein, rng } = B;

/** Orbit shot (see shots.shot) plus options: whip (±1: swing in from the side with blur), punch (0..0.3). */
export const sh = (t0, sc, tgt, yaw, d, h, o = {}) => { const s = shot(t0, sc, tgt, yaw, d, h, o); s[7] = o; return s; };
/** Explicit camera: from/to/look/lookTo as V3 or fn(t). */
export const rw = (t0, sc, from, to, look, lookTo, o = {}) => {
  const f = (v) => (typeof v === "function" ? v : () => v);
  return [t0, o.fov ?? 38, f(from), to ? f(to) : null, f(look), lookTo ? f(lookTo) : null, sc, o];
};

function linesTex(seed) {
  return B.canvasTex(540, 960, (g) => {
    const r = rng(seed); g.translate(270, 480);
    for (let k = 0; k < 120; k++) {
      const a = r() * Math.PI * 2, r0 = 330 + r() * 260, r1 = 1100, w = 0.004 + r() * 0.012;
      g.fillStyle = `rgba(255,255,255,${0.55 + r() * 0.45})`;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.0); g.lineTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); g.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); g.fill();
    }
  });
}
function vigTex() {
  return B.canvasTex(540, 960, (g) => {
    const gr = g.createRadialGradient(270, 480, 200, 270, 480, 640);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.95)"); g.fillStyle = gr; g.fillRect(0, 0, 540, 960);
  });
}

export function createHUD() {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 10);
  const plane = (mat, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.position.z = -1 - z; m.renderOrder = 10 - z; scene.add(m); return m; };
  const mk = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const tint = plane(mk({ color: "#000000", opacity: 0 }), 4);
  const vig = plane(mk({ map: vigTex(), opacity: 0 }), 3);
  const LT = [linesTex(1), linesTex(2), linesTex(3)];
  const lines = plane(mk({ map: LT[0], opacity: 0 }), 2);
  const flash = plane(mk({ color: "#ffffff", opacity: 0 }), 1);
  return {
    scene, cam,
    set(t, L) {
      tint.material.color.set(L.tint || "#000000"); tint.material.opacity = L.tint ? L.tintA ?? 0.25 : 0;
      vig.material.opacity = L.vig ?? 0.35;
      lines.material.opacity = L.lines || 0; lines.material.map = LT[Math.floor(t * 24) % 3];
      flash.material.color.set(L.flashColor || "#ffffff"); flash.material.opacity = L.flash || 0;
      return (L.lines || 0) > 0 || (L.flash || 0) > 0 || !!L.tint || (L.vig ?? 0.35) > 0;
    },
  };
}

/** Render loop with pose-before-camera, punch-ins, whip pans, motion blur and the HUD. */
export function run2({ renderer, cam, S, SH: SH0, DUR, pose, look = () => ({}), punch = 0.12, insert = null, post = null }) {
  // insert = {at, len, SH}: an extra stretch of `len` s at story time `at` (e.g. a music-only dance break) with its own shots;
  // story time after it is shifted back by `len`, and window.__brk is true while it plays.
  let SH = SH0;
  const hud = createHUD();
  const opt = { type: THREE.HalfFloatType, samples: 4 };
  const rtA = new THREE.WebGLRenderTarget(W, H, opt), rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 10);
  const qm = new THREE.MeshBasicMaterial({ map: rtA.texture, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), qm); quad.position.z = -1; qs.add(quad);
  const outM = new THREE.MeshBasicMaterial({ map: rtAcc.texture, depthTest: false, depthWrite: false, toneMapped: true });
  const os = new THREE.Scene(); const oq = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), outM); oq.position.z = -1; os.add(oq);
  const shotAt = (t) => { let i = 0; while (i + 1 < SH.length && SH[i + 1][0] <= t) i++; return i; };

  function frame(t, L) {
    const si = shotAt(t), s = SH[si], o = s[7] || {}, sc = s[6] || "town";
    const t1 = si + 1 < SH.length ? SH[si + 1][0] : (SH === SH0 ? DUR : insert.at + insert.len), nx = SH[si + 1] && SH[si + 1][7];
    pose(L.warp !== undefined ? L.warp : t, sc, t);
    // camera (same easing as B.director)
    const u = B.eio((t - s[0]) / Math.max(0.01, t1 - s[0]));
    const f0 = s[2](t), f1 = s[3] ? s[3](t) : f0, l0 = s[4](t), l1 = s[5] ? s[5](t) : l0;
    cam.position.copy(f0).lerp(f1, u); const lk = l0.clone().lerp(l1, u); cam.lookAt(lk); cam.userData.focus = cam.position.distanceTo(lk);
    const pu = seg(t, s[0], s[0] + 0.3), pk = o.punch ?? punch;
    cam.fov = s[1] * (1 - pk + pk * eout(pu)); cam.updateProjectionMatrix();
    if (o.whip) { const w = seg(t, s[0], s[0] + 0.22); if (w < 1) cam.rotateY(o.whip * 0.5 * (1 - eout(w))); }
    if (nx && nx.whip) { const w = seg(t, t1 - 0.12, t1); if (w > 0) cam.rotateY(-nx.whip * 0.4 * ein(w)); }
    if (o.roll) cam.rotateZ(o.roll * (1 - 0.5 * u));
    const a = L.shake || 0; if (a) { cam.position.x += Math.sin(t * 71) * a; cam.position.y += Math.cos(t * 63) * a; cam.rotateZ(Math.sin(t * 47) * a * 0.04); }
    return sc;
  }
  function render(t) {
    t = clamp(t, 0, DUR + (insert ? insert.len : 0) - 0.001);
    const brk = !!insert && t >= insert.at && t < insert.at + insert.len;
    if (insert && t >= insert.at + insert.len) t -= insert.len;
    SH = brk ? insert.SH : SH0; window.__brk = brk;
    const L = look(t) || {};
    // automatic blur around whip cuts
    const si = shotAt(t), o = SH[si][7] || {}, t1 = si + 1 < SH.length ? SH[si + 1][0] : (SH === SH0 ? DUR : insert.at + insert.len), nx = SH[si + 1] && SH[si + 1][7];
    let blur = L.blur;
    if (!blur && ((o.whip && t - SH[si][0] < 0.2) || (nx && nx.whip && t1 - t < 0.12))) blur = { n: 7, span: 0.07 };
    let sc; const n = blur && blur.n > 1 ? blur.n : 1;
    // always through the float target so sky shaders, tone mapping and colour space match with and without blur
    renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear();
    for (let i = 0; i < n; i++) {
      const ti = n > 1 ? Math.max(SH[si][0], t - (blur.span * i) / (n - 1)) : t;   // never blend across a cut
      const Li = i === 0 ? L : { ...look(ti), shake: L.shake };
      sc = frame(ti, Li);
      if (post) post(S[sc], cam, rtA, Li); else { renderer.setRenderTarget(rtA); renderer.render(S[sc], cam); }
      renderer.setRenderTarget(rtAcc); renderer.autoClear = false; qm.opacity = 1 / (i + 1); renderer.render(qs, qc); renderer.autoClear = true;
    }
    renderer.setRenderTarget(null); renderer.render(os, qc);
    if (hud.set(t, L)) { renderer.autoClear = false; renderer.render(hud.scene, hud.cam); renderer.autoClear = true; }
    window.__dbg = { t, scene: sc, shot: si, cam: cam.position.toArray().map((v) => +v.toFixed(2)), ...(window.__probe ? window.__probe() : {}) };
  }
  B.bindRender(render);
}

/** Instanced flying blocks (debris / confetti-like chunks). fx(t, t0, centre, {power, colors}) */
export function debris(scene, { n = 60, seed = 4, size = 0.35, colors = ["#8a5a34", "#c9573f", "#e9e3d8", "#6b6b6b"] } = {}) {
  const r = rng(seed), inst = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), B.toon("#ffffff", {}), n); scene.add(inst); inst.count = 0;
  const D = []; for (let i = 0; i < n; i++) { D.push([r() * 2 - 1, r(), r() * 2 - 1, r(), r()]); inst.setColorAt(i, new THREE.Color(colors[i % colors.length])); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  return (t, t0, c, power = 1, dur = 1.6) => {
    const u = t - t0; if (u < 0 || u > dur) { inst.count = 0; return; }
    for (let i = 0; i < n; i++) {
      const d = D[i], v = power * (4 + d[3] * 8), y = Math.max(0, c.y + (2 + d[1] * 6) * power * u - 9.8 * u * u * 0.5);
      p.set(c.x + d[0] * v * u * 0.6, y, c.z + d[2] * v * u * 0.6); e.set(u * 8 * d[3], u * 6 * d[4], u * 5); q.setFromEuler(e);
      s.setScalar(0.4 + d[4]); M.compose(p, q, s); inst.setMatrixAt(i, M);
    }
    inst.count = n; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  };
}
/** Coloured gas / dust puff (soft balls) – fx(t, t0, at, size). */
export function gas(scene, { n = 14, color = "#8dff5a", seed = 2, dur = 0.9 } = {}) {
  const r = rng(seed), balls = [];
  for (let i = 0; i < n; i++) balls.push([B.mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), scene), r(), r(), r()]);
  return (t, t0, at, size = 1) => {
    const u = (t - t0) / dur;
    for (const [b, a, c, d] of balls) {
      b.visible = u >= 0 && u < 1; if (!b.visible) continue;
      const ang = a * Math.PI * 2, rr = size * (0.2 + eout(u) * (0.8 + c));
      b.position.set(at.x + Math.cos(ang) * rr, at.y + (d - 0.3) * size + u * size * 0.8, at.z + Math.sin(ang) * rr);
      b.scale.setScalar(size * (0.6 + c) * (0.5 + u * 1.5)); b.material.opacity = 0.85 * (1 - u);
    }
  };
}
/** Expanding ground shockwave ring + light column – fx(t, t0, at, maxR). */
export function shockwave(scene, { color = "#ffd84a" } = {}) {
  const ring = B.mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), scene); ring.rotation.x = -Math.PI / 2;
  const ring2 = B.mesh(new THREE.RingGeometry(0.6, 1, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), scene); ring2.rotation.x = -Math.PI / 2;
  const col = B.mesh(new THREE.CylinderGeometry(1, 1, 40, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), scene);
  return (t, t0, at, R = 60, dur = 2.2) => {
    const u = (t - t0) / dur, on = u >= 0 && u < 1;
    ring.visible = ring2.visible = col.visible = on; if (!on) return;
    const r = R * eout(u);
    ring.position.set(at.x, at.y + 0.15, at.z); ring.scale.setScalar(r + 0.5); ring.material.opacity = 1 - u;
    ring2.position.set(at.x, at.y + 0.12, at.z); ring2.scale.setScalar(r * 0.82 + 0.3); ring2.material.opacity = 0.6 * (1 - u);
    const cu = clamp(u * 3); col.position.set(at.x, at.y + 20, at.z); col.scale.set(0.6 + cu * 3, 1, 0.6 + cu * 3); col.material.opacity = 0.8 * (1 - cu);
  };
}
