// looks.js – "Looksmaxx Town": bright town + plaza + mog-off stage, square-jawed block people, the mewing gesture
// (finger to the lips, then tracing the jawline, chin up in profile) for single BlockChars and an instanced crowd.
// All own designs; pure functions of t.
import * as B from "./blockworld.js";
const { THREE, V3, TAU, clamp, lerp, seg, eout, eio, rng, mesh, box, roundedBox, toon } = B;
const P = Math.PI;

// ---------------------------------------------------------------- the mewing gesture (body-frame IK for the right arm)
const SHOULDER = V3(0.5, 0.74, 0), HEADP = V3(0, 0.88, 0), REST = [0.05, 0.08];
const LIPS = V3(0.0, 0.17, 0.47), CHIN = V3(0.02, -0.05, 0.43), JAW = V3(0.3, 0.0, 0.2);
const _e = new THREE.Euler(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = V3(0, 1, 0);
/** arm [fwd, out] + length scale so the right hand centre lands on `tb` (body frame) */
function reach(tb) {
  const d = _v.copy(tb).sub(SHOULDER), L = d.length(); d.divideScalar(L);
  return { r: [Math.atan2(d.z, -d.y), Math.asin(clamp(d.x, -1, 1))], sc: clamp(L / 0.68, 0.5, 1.15) };
}
const headToBody = (local, head) => { _e.set(head[1], head[0], 0); return local.clone().applyEuler(_e).add(HEADP); };
/**
 * Mewing at u seconds after its start (u < 0: not mewing). Returns pose fields {r, head, face, lean} plus
 * extras {armScale, finger: body-frame direction or null, glint 0..1}.
 */
export function mew(u, ph = 0) {
  if (u < 0) return null;
  if (u > 2.0) u = (u - 2.0) % 1.9;                      // keep mewing in long beats
  let head, face, tgt, fdir, w = 1;
  if (u < 0.72) { head = [0, 0.06]; face = "mew"; tgt = LIPS; fdir = V3(0, 1, 0.05); w = eout(seg(u, 0, 0.2)); }
  else if (u < 1.3) {
    const a = seg(u, 0.72, 0.86), b = eio(seg(u, 0.86, 1.3));
    head = [lerp(0, -0.48, eio(seg(u, 0.8, 1.3))), lerp(0.06, -0.24, eio(seg(u, 0.8, 1.3)))]; face = "mew";
    tgt = a < 1 ? LIPS.clone().lerp(CHIN, eio(a)) : CHIN.clone().lerp(JAW, b);
    fdir = a < 1 ? V3(0, 1, 0).lerp(V3(-0.4, -0.2, 0.9), a).normalize() : V3(-0.5, -0.25, 0.85).normalize();
  } else {
    const k = Math.sin((u - 1.3) * 3 + ph) * 0.05;
    head = [-0.48 + k, -0.24]; face = "mog"; tgt = JAW; fdir = V3(-0.5, -0.25, 0.85).normalize(); w = 1 - eio(seg(u, 1.3, 1.6));
  }
  const s = reach(headToBody(tgt, head));
  const r = [lerp(REST[0], s.r[0], w), lerp(REST[1], s.r[1], w)];
  return { r, head, face, lean: u > 1.3 ? -0.05 : 0, armScale: lerp(1, s.sc, w), finger: w > 0.3 ? fdir : null, glint: seg(u, 1.25, 1.4) * (1 - seg(u, 1.6, 2.0)) };
}
/** Finger quaternion in the arm frame for a body-frame direction, given the arm angles. */
function fingerQuat(r, dir) {
  _e.set(-r[0], 0, r[1]); _q.setFromEuler(_e).invert();
  return new THREE.Quaternion().setFromUnitVectors(_up, dir.clone().applyQuaternion(_q).normalize());
}

// ---------------------------------------------------------------- characters with a jaw
export class Looker {
  /** BlockChar with an optional square chin (jaw = 0 none .. 1 chiseled) and an index finger for mewing. */
  constructor(scene, o = {}) {
    const ch = (this.ch = new B.BlockChar(scene, { avatar: true, ...o }));
    this.root = ch.root; this.head = ch.head; this.body = ch.body; this.o = ch.o;
    ch.face.material = toon("#ffffff", { map: ch.face.material.map });          // face shades with the head under the warm light
    this.jaw = mesh(roundedBox(0.5, 0.2, 0.44, 0.07), toon(o.skin || B.SKINS[0], {}), ch.head, 0, 0.0, 0.07); ch.skinMats.push(this.jaw.material);
    this.setJaw(o.jaw ?? 0);
    if (o.hoodie) {   // hood behind the neck, drawstrings, front pocket
      const hc = o.shirt; mesh(roundedBox(0.66, 0.3, 0.26, 0.1), hc, ch.body, 0, 0.82, -0.2);
      for (const sx of [-1, 1]) box(ch.body, 0.03, 0.3, 0.02, "#f4f4f4", sx * 0.09, 0.62, 0.215);
      mesh(roundedBox(0.46, 0.2, 0.03, 0.02), hc, ch.body, 0, 0.2, 0.21).material.color.multiplyScalar(0.85);
    }
    const hand = ch.arms[1].userData.hand;
    this.finger = mesh(roundedBox(0.08, 0.24, 0.08, 0.035), toon(o.skin || B.SKINS[0], {}), hand, 0, 0.06, 0); ch.skinMats.push(this.finger.material);
    this.finger.geometry.translate(0, 0.12, 0); this.finger.visible = false;
    this.glint = B.marker(scene, "✦", { color: "#ffffff", size: 0.32 }); this.glint.visible = false;
    this.props = ch.props;
  }
  setJaw(j) { this.jawAmt = j; this.jaw.visible = j > 0.02; this.jaw.scale.set(1 + 0.15 * j, 0.7 + 0.5 * j, 0.8 + 0.3 * j); this.jaw.position.set(0, 0.05 - 0.05 * j, 0.1 + 0.05 * j); }
  hold(n, obj, s) { return this.ch.hold(n, obj, s); }
  handWorld(s, tg) { return this.ch.handWorld(s, tg); }
  headWorld(tg) { return this.ch.headWorld(tg); }
  chinWorld() { this.root.updateMatrixWorld(true); return this.jaw.getWorldPosition(V3(0, 0, 0)); }
  /** p: BlockChar pose + mew (seconds since the gesture started, omit = not mewing) */
  set(p = {}) {
    const m = p.mew !== undefined ? mew(p.mew, p.ph || 0) : null;
    const q = m ? { ...p, r: m.r, head: m.head, face: p.face && p.keepFace ? p.face : m.face, lean: (p.lean || 0) + m.lean } : p;
    this.ch.set(q);
    const arm = this.ch.arms[1];
    arm.scale.y = m ? m.armScale : 1;
    this.finger.visible = !!(m && m.finger);
    if (m && m.finger) { this.finger.quaternion.copy(fingerQuat(m.r, m.finger)); this.finger.scale.y = 1 / arm.scale.y; }
    const g = m ? m.glint : 0;
    this.glint.visible = g > 0.01 && this.jaw.visible && this.root.visible;
    if (this.glint.visible) { this.root.updateMatrixWorld(true); const c = this.head.localToWorld(V3(-0.3, 0.02, 0.32)); this.glint.position.copy(c); this.glint.scale.setScalar(0.3 * this.o.scale * Math.sin(g * P) + 0.01); this.glint.material.rotation = g * 3; }
  }
}

// ---------------------------------------------------------------- props
export function sandwich() {
  const g = new THREE.Group();
  box(g, 0.42, 0.07, 0.3, "#e9b86a", 0, 0, 0); box(g, 0.44, 0.04, 0.32, "#58d68d", 0, 0.05, 0); box(g, 0.4, 0.05, 0.28, "#ff6b5a", 0, 0.09, 0); box(g, 0.42, 0.03, 0.3, "#ffd23f", 0, 0.13, 0); box(g, 0.42, 0.07, 0.3, "#e9b86a", 0, 0.18, 0);
  g.rotation.set(0.3, 0, P / 2); g.position.set(0, -0.05, 0.12);
  return g;
}
export function whistle() { const g = new THREE.Group(); box(g, 0.02, 0.5, 0.02, "#e8505b", 0, 0.25, 0); box(g, 0.12, 0.07, 0.07, "#d8dde3", 0, 0, 0.03); return g; }
export function mailbag(color = "#a8743a") { const g = new THREE.Group(); box(g, 0.5, 0.42, 0.2, color, 0, 0, 0); box(g, 0.52, 0.16, 0.22, "#8a5a2a", 0, 0.16, 0.01); return g; }

// ---------------------------------------------------------------- set
export function buildSet() {
  const scene = new THREE.Scene();
  // golden hour: warm low sun with real shadows (the shadow box follows the action: H.aim(x, z))
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: V3(-0.55, 0.22, 0.8).normalize() } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `uniform vec3 sun; varying vec3 p; void main(){ float h = p.y;
      vec3 top = vec3(0.24,0.47,0.84), mid = vec3(0.62,0.74,0.92), hor = vec3(1.0,0.80,0.58);
      vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(hor, mid, smoothstep(-0.02, 0.12, h));
      float d = max(dot(p, sun), 0.0); c += vec3(1.0,0.72,0.4) * (pow(d, 8.0) * 0.35 + pow(d, 60.0) * 0.6);
      gl_FragColor = vec4(pow(c, vec3(2.2)), 1.0); }`,
  })));
  scene.fog = new THREE.Fog("#f0d2b0", 80, 360);
  scene.add(new THREE.HemisphereLight("#ffe9d0", "#6f7d55", 1.05));
  const sun = new THREE.DirectionalLight("#ffc98a", 3.1); scene.add(sun); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 160 }); sun.shadow.camera.updateProjectionMatrix();
  const fill = new THREE.DirectionalLight("#9cc4ff", 0.55); fill.position.set(40, 30, -50); scene.add(fill);
  const SUN_DIR = V3(-0.55, 0.42, 0.72).normalize().multiplyScalar(70);
  const cl = B.clouds(scene, { n: 22, seed: 4 });
  B.ground(scene, "#7ccc5c", 1400);
  const T = B.town(scene, { length: 110, z0: 40, halfWidth: 8, seed: 33 });
  const H = { town: T, clouds: cl, sun, aim(x, z) { sun.target.position.set(x, 0, z); sun.position.set(x + SUN_DIR.x, SUN_DIR.y, z + SUN_DIR.z); } };
  // plaza
  const cob = B.TEX.cobble(); cob.repeat.set(16, 12);
  B.flat(scene, new THREE.PlaneGeometry(96, 70), new THREE.MeshToonMaterial({ map: cob }), 0, 0.012, -100);
  for (let k = 0; k < 10; k++) { const hg = B.house(scene, { w: 7 + (k % 3), h: 8 + (k % 4) * 2, d: 6, color: ["#ffb3c7", "#ffd166", "#9ad1ff", "#b8f2a8", "#ffa07a", "#d7b8ff"][k % 6], roof: ["#e8505b", "#4b6cb7", "#7a4a2a"][k % 3], floors: 3, seed: 70 + k }); hg.position.set(-45 + k * 10, 0, -138); }
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const hg = B.house(scene, { w: 8, h: 9 + (k % 2) * 3, d: 6, color: ["#ffd166", "#9ad1ff", "#ffb3c7", "#b8f2a8"][(k + (sx > 0 ? 1 : 0)) % 4], roof: "#e8505b", floors: 3, seed: 120 + k + sx * 9 }); hg.position.set(sx * 50, 0, -76 - k * 15); hg.rotation.y = -sx * P / 2; }
  // stage for the mog-off
  const st = (H.stage = new THREE.Group()); scene.add(st); st.position.set(0, 0, -122);
  box(st, 16, 1.2, 7, "#3b2f4a", 0, 0.6, 0); box(st, 16.2, 0.12, 7.2, "#ffd23f", 0, 1.24, 0);
  box(st, 16, 9, 0.4, "#2a2238", 0, 5.4, -3.4);
  for (const sx of [-1, 1]) { box(st, 0.5, 10, 0.5, "#ffd23f", sx * 8, 5, -3.2); for (let k = 0; k < 6; k++) mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff3b0" }), st, sx * 8, 1.6 + k * 1.5, -2.85); }
  const ban = B.sign(st, "MOG-OFF", { w: 11, h: 2.6, bg: "#ff3d6e", fg: "#ffffff", border: "#ffd23f", size: 0.7 }); ban.position.set(0, 7.6, -3.1);
  const ban2 = B.sign(st, "JAWLINE COACH", { w: 9, h: 1.3, bg: "#ffd23f", fg: "#151515", border: "#151515" }); ban2.position.set(0, 4.6, -3.1);
  H.STAGE = V3(0, 1.3, -122);
  // the hero's house door (street, left) + mom's porch
  // school chalkboard (street, right)
  const sch = (H.school = new THREE.Group()); scene.add(sch); sch.position.set(10.75, 0, -23.5); sch.rotation.y = -P / 2;
  box(sch, 4.6, 2.8, 0.15, "#7a4a2a", 0, 2.2, 0); box(sch, 4.3, 2.5, 0.1, "#28443a", 0, 2.2, 0.06);
  const c1 = B.sign(sch, "JAWLINE 101", { w: 3.6, h: 0.9, bg: "#28443a", fg: "#f4f4e8", border: "#28443a" }); c1.position.set(0, 2.75, 0.12);
  const c2 = B.sign(sch, "TONGUE = UP", { w: 3, h: 0.7, bg: "#28443a", fg: "#f4f4e8", border: "#28443a" }); c2.position.set(0, 1.8, 0.12);
  // breakfast patio (street, left): table, bowls, juice
  const bf = (H.breakfast = new THREE.Group()); scene.add(bf); bf.position.set(-9.6, 0, -11);
  box(bf, 2.4, 0.1, 1.4, "#ffffff", 0, 0.95, 0); for (const [x, z] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]]) box(bf, 0.08, 0.95, 0.08, "#c9c9c9", x, 0.47, z);
  for (const x of [-0.6, 0.6]) { mesh(new THREE.CylinderGeometry(0.2, 0.13, 0.14, 14), "#3fa7ff", bf, x, 1.07, 0); mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 14), "#fff3c2", bf, x, 1.13, 0); }
  mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), "#ff9f43", bf, 0, 1.15, -0.3);
  // bedroom far away (x = 200): bed + lamp + wall
  const bed = (H.bed = new THREE.Group()); scene.add(bed); bed.position.set(200, 0, 0);
  B.flat(bed, new THREE.PlaneGeometry(12, 10), "#c9a27a", 0, 0.01, 0); box(bed, 12, 5, 0.3, "#b8d4fb", 0, 2.5, -2.5);
  box(bed, 2.2, 0.55, 3.2, "#7a5236", 0, 0.28, 0); box(bed, 2.1, 0.25, 3.1, "#ffffff", 0, 0.68, 0); box(bed, 2.12, 0.18, 1.9, "#ff7aa8", 0, 0.82, 0.6); box(bed, 2.2, 1.3, 0.2, "#7a5236", 0, 0.9, -1.55); box(bed, 0.9, 0.18, 0.5, "#fff3c2", 0, 0.88, -1.15);
  const lamp = new THREE.PointLight("#ffd59a", 8, 10, 1.5); lamp.position.set(-2, 2.5, 0.5); bed.add(lamp);
  const zz = B.marker(scene, "Z", { color: "#ffffff", size: 0.5 }); H.zz = zz;
  // alley with bins at the far end of the street
  H.bins = new THREE.Group(); scene.add(H.bins); H.bins.position.set(-9.4, 0, 30.4);
  for (const [x, z] of [[0, 0], [0.9, 0.4]]) { mesh(new THREE.CylinderGeometry(0.38, 0.32, 1.0, 14), "#7b8a95", H.bins, x, 0.5, z); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), "#5c6a74", H.bins, x, 1.05, z); }
  // mailbox
  const mb = new THREE.Group(); scene.add(mb); mb.position.set(9.3, 0, -42.5); box(mb, 0.1, 1.1, 0.1, "#555", 0, 0.55, 0); box(mb, 0.5, 0.4, 0.7, "#3f6bd6", 0, 1.25, 0);
  // plaza bunting
  const cols = ["#ff5f6d", "#ffd23f", "#3fa7ff", "#58d68d", "#ffffff", "#ff9f43"]; H.flags = [];
  for (let s = 0; s < 6; s++) {
    const z = -80 - s * 8, span = 70, n = 30;
    for (let k = 0; k <= n; k++) { const u = k / n, f = mesh(new THREE.ConeGeometry(0.4, 0.8, 3), cols[(k + s) % cols.length], scene, -span / 2 + span * u, 11 - Math.sin(u * P) * 2.2, z); f.rotation.x = P; H.flags.push([f, k + s]); }
  }
  scene.traverse((o) => { if (o.isMesh && !(o.material && o.material.isShaderMaterial) && !(o.material && o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
  H.aim(0, -100);
  return { scene, H };
}
/** cast/receive shadows on everything added later (characters, crowd) */
export function shadows(scene) { scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && !(o.material && (o.material.isShaderMaterial || o.material.isMeshBasicMaterial || o.material.isSpriteMaterial))) { o.castShadow = true; o.receiveShadow = true; } }); }

// ---------------------------------------------------------------- instanced crowd
const SHIRTS = ["#ff5f6d", "#3fa7ff", "#ffd23f", "#58d68d", "#b388ff", "#ff9f43", "#ffffff", "#5a6b8a", "#ff7aa8", "#2b2b2b"];
const PANTS = ["#2b3550", "#3a3550", "#4b3a2a", "#262a40", "#3b3b3b", "#7a8a9a"];
const HAIRS = ["#2a1a10", "#7a3e1f", "#d9a441", "#141010", "#a0a0a0"];
const FACES = ["neutral", "mew", "mog", "happy", "cheer", "shock"];
/** n block people. update(t, fn): fn(i, t, base) -> {pos, rotY, l, r, ll, rl, hop, tilt, lean, head, face, mew (s since start), jaw, hide}. */
export class Crowd {
  constructor(scene, n, place, seed = 1) {
    this.n = n; const r = rng(seed); this.base = [];
    const geo = { torso: roundedBox(0.66, 0.84, 0.38, 0.03), arm: roundedBox(0.34, 0.56, 0.37, 0.03), hand: roundedBox(0.33, 0.2, 0.36, 0.03), leg: roundedBox(0.33, 0.9, 0.38, 0.03), head: roundedBox(0.66, 0.62, 0.6, 0.12, 3), hair: roundedBox(0.7, 0.16, 0.64, 0.05), jaw: roundedBox(0.5, 0.2, 0.44, 0.07), finger: roundedBox(0.08, 0.24, 0.08, 0.035).translate(0, 0.12, 0), face: new THREE.PlaneGeometry(0.56, 0.56) };
    const im = (g, mat) => { const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; scene.add(m); return m; };
    const white = () => toon("#ffffff", {});
    this.m = { torso: im(geo.torso, white()), armL: im(geo.arm, white()), armR: im(geo.arm, white()), handL: im(geo.hand, white()), handR: im(geo.hand, white()), legL: im(geo.leg, white()), legR: im(geo.leg, white()), head: im(geo.head, white()), hair: im(geo.hair, white()), jaw: im(geo.jaw, white()), finger: im(geo.finger, white()) };
    for (const f of FACES) this.m["f_" + f] = im(geo.face, new THREE.MeshBasicMaterial({ map: B.faceTex(f, "none"), transparent: true, alphaTest: 0.3 }));
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const p = place(i, r), b = { ...p, ph: r() * 6, sc: 0.9 + r() * 0.2, lag: r() * 0.18 };
      this.base.push(b);
      for (const k of ["torso", "armL", "armR"]) this.m[k].setColorAt(i, c.set(SHIRTS[(r() * SHIRTS.length) | 0]));
      const pc = PANTS[(r() * PANTS.length) | 0]; for (const k of ["legL", "legR"]) this.m[k].setColorAt(i, c.set(pc));
      this.m.hair.setColorAt(i, c.set(HAIRS[(r() * HAIRS.length) | 0]));
      const sk = B.SKINS[(r() * 5) | 0]; for (const k of ["head", "handL", "handR", "jaw", "finger"]) this.m[k].setColorAt(i, c.set(sk));
    }
    const O = () => new THREE.Object3D();
    const t = (this.t = { root: O(), body: O(), head: O(), armL: O(), armR: O(), legL: O(), legR: O(), jaw: O(), finger: O() });
    t.root.add(t.body); t.body.add(t.head, t.armL, t.armR, t.legL, t.legR); t.head.add(t.jaw); t.armR.add(t.finger);
    t.armL.position.set(-0.5, 0.74, 0); t.armR.position.set(0.5, 0.74, 0); t.legL.position.set(-0.165, 0, 0); t.legR.position.set(0.165, 0, 0); t.head.position.y = 0.88; t.finger.position.set(0, -0.68, 0.02);
    this.parts = { torso: [t.body, V3(0, 0.42, 0)], armL: [t.armL, V3(0, -0.22, 0)], armR: [t.armR, V3(0, -0.22, 0)], handL: [t.armL, V3(0, -0.6, 0)], handR: [t.armR, V3(0, -0.6, 0)], legL: [t.legL, V3(0, -0.45, 0)], legR: [t.legR, V3(0, -0.45, 0)], head: [t.head, V3(0, 0.3, 0)], hair: [t.head, V3(0, 0.66, -0.01)], jaw: [t.jaw, V3(0, 0, 0)], finger: [t.finger, V3(0, 0, 0)] };
    for (const f of FACES) this.parts["f_" + f] = [t.head, V3(0, 0.3, 0.302)];
    this._m = new THREE.Matrix4(); this._z = new THREE.Matrix4().makeScale(0, 0, 0);
  }
  update(t, fn) {
    const T = this.t;
    for (let i = 0; i < this.n; i++) {
      const b = this.base[i]; let p = fn(i, t, b) || {};
      if (p.hide) { for (const k in this.m) this.m[k].setMatrixAt(i, this._z); continue; }
      const m = p.mew !== undefined && p.mew >= 0 ? mew(p.mew - b.lag, b.ph) : null;
      if (m) p = { ...p, r: m.r, head: m.head, face: m.face, lean: (p.lean || 0) + m.lean };
      T.root.position.copy(p.pos || V3(b.x, 0, b.z)); T.root.rotation.set(0, p.rotY ?? b.rotY ?? 0, 0); T.root.scale.setScalar(b.sc);
      T.body.position.set(0, 0.9 + (p.hop ?? 0), 0); T.body.rotation.set(p.lean ?? 0, 0, p.tilt ?? 0);
      const [hy, hp] = p.head || [0, 0]; T.head.rotation.set(hp, hy, p.headTilt ?? 0);
      const arm = (g, a, sx) => { const [f, o] = a || [0.05, 0.08]; g.rotation.set(-f, 0, sx * o); };
      arm(T.armL, p.l, -1); arm(T.armR, p.r, 1); T.armR.scale.set(1, m ? m.armScale : 1, 1);
      T.legL.rotation.set(-(p.ll ?? 0), 0, 0); T.legR.rotation.set(-(p.rl ?? 0), 0, 0);
      const j = p.jaw ?? 1; T.jaw.scale.set(1 + 0.15 * j, 0.7 + 0.5 * j, 0.8 + 0.3 * j); T.jaw.position.set(0, 0.05 - 0.05 * j, 0.1 + 0.05 * j);
      if (m && m.finger) { T.finger.quaternion.copy(fingerQuat(m.r, m.finger)); T.finger.scale.set(1, 1 / T.armR.scale.y, 1); }
      T.root.updateMatrixWorld(true);
      const face = "f_" + (FACES.includes(p.face) ? p.face : "neutral");
      for (const k in this.parts) {
        if ((k.startsWith("f_") && k !== face) || (k === "finger" && !(m && m.finger)) || (k === "jaw" && j < 0.02)) { this.m[k].setMatrixAt(i, this._z); continue; }
        const [node, off] = this.parts[k];
        this._m.makeTranslation(off.x, off.y, off.z).premultiply(node.matrixWorld); this.m[k].setMatrixAt(i, this._m);
      }
    }
    for (const k in this.m) { this.m[k].instanceMatrix.needsUpdate = true; if (this.m[k].instanceColor) this.m[k].instanceColor.needsUpdate = true; }
  }
}
