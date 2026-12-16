// Soft-shaded cartoon people for the "pretty" look: rounded capsule limbs, a soft block head with a
// drawn face, fabric clothes. build: "thin" (very tall, noodle limbs) or "fat" (round belly, short thick limbs).
// Pure function of the pose passed to set(); no clocks.
import * as B from "./blockworld.js";
import { fabric } from "./pretty.js";
const { THREE, V3 } = B;
const FAB = fabric(5);
const cloth = (c) => new THREE.MeshStandardMaterial({ color: c, map: FAB, roughness: 0.9 });
const skinM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 });
const plain = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const cap = (r, len, mat, parent, y) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat); m.position.y = y; parent.add(m); return m; };

const BUILDS = {
  //       leg r, leg len, hip w, torso r, torso len, arm r, arm len, shoulder w, neck, head scale
  thin: { lr: 0.05, ll: 1.15, hw: 0.08, tr: 0.13, tl: 0.85, ar: 0.042, al: 0.95, sw: 0.2, neck: 0.16, hs: 0.92 },
  fat:  { lr: 0.17, ll: 0.42, hw: 0.24, tr: 0.62, tl: 0.1, ar: 0.14, al: 0.48, sw: 0.66, neck: 0.0, hs: 1.05 },
  norm: { lr: 0.11, ll: 0.75, hw: 0.14, tr: 0.3, tl: 0.42, ar: 0.09, al: 0.62, sw: 0.4, neck: 0.06, hs: 1.0 },
};
export class Bod {
  constructor(scene, o = {}) {
    const O = (this.o = { build: "thin", skin: "#f2c09a", shirt: "#3f7bff", pants: "#2b3550", shoes: "#f4f4f4", hair: "short", hairColor: "#5a3418", scale: 1, ...o });
    const b = (this.b = BUILDS[O.build]);
    const root = (this.root = new THREE.Group()); scene.add(root); root.scale.setScalar(O.scale);
    const body = (this.body = new THREE.Group()); root.add(body); body.position.y = b.ll + b.lr * 2;
    this.skinMat = skinM(O.skin);
    const shirt = cloth(O.shirt), pants = cloth(O.pants), shoe = plain(O.shoes, 0.5);
    // legs (pivot at hip)
    this.legs = [-1, 1].map((sx) => {
      const g = new THREE.Group(); g.position.set(sx * b.hw, 0, 0); body.add(g);
      cap(b.lr, b.ll, pants, g, -(b.ll / 2 + b.lr * 0.6));
      const s = new THREE.Mesh(B.roundedBox(b.lr * 2.4 + 0.08, 0.13, b.lr * 2.6 + 0.2, 0.06), shoe); s.position.set(0, -(b.ll + b.lr * 1.6) + 0.07, 0.06); g.add(s);
      return g;
    });
    // torso
    const tor = (this.torso = new THREE.Group()); body.add(tor);
    if (O.build === "fat") {
      const belly = (this.belly = new THREE.Mesh(new THREE.SphereGeometry(b.tr, 32, 24), shirt)); belly.scale.set(1.0, 1.0, 0.92); belly.position.y = b.tr * 0.78; tor.add(belly);
      const bb = new THREE.Mesh(new THREE.SphereGeometry(b.tr * 0.2, 16, 12), skinM(O.skin)); bb.position.set(0, b.tr * 0.55, b.tr * 0.9); bb.scale.set(1, 0.35, 0.2); tor.add(bb);   // tummy peeking
      this.topY = b.tr * 1.62;
    } else {
      const t = cap(b.tr, b.tl, shirt, tor, b.tr + b.tl / 2); t.scale.z = 0.8;
      this.topY = b.tr * 2 + b.tl;
    }
    if (O.hoodie) { const h = new THREE.Mesh(new THREE.TorusGeometry(b.sw * 0.55, 0.07, 10, 20), shirt); h.rotation.x = Math.PI / 2 - 0.3; h.position.set(0, this.topY - 0.05, -0.05); tor.add(h); }
    // arms (pivot at shoulder)
    const shY = this.topY - (O.build === "fat" ? 0.22 : 0.1);
    this.arms = [-1, 1].map((sx) => {
      const g = new THREE.Group(); g.position.set(sx * (b.sw + (O.build === "fat" ? -0.04 : b.ar)), shY, 0); tor.add(g);
      cap(b.ar, b.al, shirt, g, -b.al / 2);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(b.ar * 1.35 + 0.025, 16, 12), this.skinMat); hand.position.y = -b.al - b.ar; g.add(hand);
      g.userData.hand = hand; return g;
    });
    // head (pivot at neck)
    const head = (this.head = new THREE.Group()); head.position.y = this.topY + b.neck; tor.add(head); head.scale.setScalar(b.hs);
    if (b.neck > 0) cap(b.ar * 0.9, b.neck, this.skinMat, tor, this.topY + b.neck / 2 - 0.02);
    this.headBox = new THREE.Mesh(B.roundedBox(0.62, 0.62, 0.56, 0.2, 6), this.skinMat); this.headBox.position.y = 0.33; head.add(this.headBox);
    if (O.build === "fat") { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 14), this.skinMat); ch.scale.set(1.05, 0.5, 0.85); ch.position.set(0, 0.06, 0.02); head.add(ch); }  // double chin
    this.faceMat = new THREE.MeshStandardMaterial({ map: B.faceTex("neutral", "none"), transparent: true, alphaTest: 0.35, roughness: 0.7 });
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), this.faceMat); this.face.position.set(0, 0.33, 0.283); head.add(this.face); this.faceKind = "neutral";
    const hm = plain(O.hairColor, 0.8), hair = (w, h, d, x, y, z) => { const m = new THREE.Mesh(B.roundedBox(w, h, d, Math.min(w, h, d) * 0.45, 5), hm); m.position.set(x, y, z); head.add(m); return m; };
    if (O.hair === "short" || O.hair === "spiky" || O.hair === "curly") { hair(0.68, 0.2, 0.62, 0, 0.66, -0.02); hair(0.68, 0.4, 0.18, 0, 0.5, -0.24); }
    if (O.hair === "spiky") for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 5), hm); s.position.set(-0.24 + k * 0.12, 0.8, -0.04 + (k % 2) * 0.07); s.rotation.set(-0.3 + (k % 2) * 0.3, 0, (k - 2) * 0.22); head.add(s); }
    if (O.hair === "curly") for (let k = 0; k < 9; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), hm); s.position.set(-0.26 + (k % 5) * 0.13, 0.72 + ((k / 5) | 0) * 0.03, -0.1 + ((k / 5) | 0) * 0.18); head.add(s); }
    if (O.hair === "bob" || O.hair === "long") { hair(0.72, 0.2, 0.66, 0, 0.66, 0); const L = O.hair === "long" ? 0.85 : 0.5; hair(0.14, L, 0.6, -0.35, 0.62 - L / 2, -0.03); hair(0.14, L, 0.6, 0.35, 0.62 - L / 2, -0.03); hair(0.72, L, 0.16, 0, 0.62 - L / 2, -0.28); }
    if (O.hair === "bun") { hair(0.7, 0.2, 0.64, 0, 0.66, 0); hair(0.7, 0.42, 0.16, 0, 0.47, -0.27); const s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), hm); s.position.set(0, 0.84, -0.18); head.add(s); }
    if (O.glasses) for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 20), plain("#151515")); r.position.set(sx * 0.11, 0.38, 0.29); head.add(r); }
    if (O.cap) { const c = plain(O.cap, 0.7); const m = new THREE.Mesh(B.roundedBox(0.7, 0.2, 0.66, 0.09), c); m.position.y = 0.72; head.add(m); const v = new THREE.Mesh(B.roundedBox(0.58, 0.05, 0.3, 0.02), c); v.position.set(0, 0.64, 0.42); head.add(v); }
    // sweat drops (fat hero), off by default
    this.sweat = []; for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({ color: "#9fd8ff", roughness: 0.1, transparent: true, opacity: 0.9 })); d.scale.set(1, 1.5, 1); d.visible = false; head.add(d); this.sweat.push(d); }
    this.props = {};
    root.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.face.castShadow = false;
  }
  hold(name, obj, side = 1) { this.arms[side > 0 ? 1 : 0].userData.hand.add(obj); this.props[name] = obj; obj.visible = false; obj.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return obj; }
  handWorld(side = 1, tg = V3()) { this.root.updateMatrixWorld(true); return this.arms[side > 0 ? 1 : 0].userData.hand.getWorldPosition(tg); }
  headWorld(tg = V3()) { this.root.updateMatrixWorld(true); return this.head.localToWorld(tg.set(0, 0.33, 0)); }
  /** p: pos, rotY, face, l/r [forward, out], ll/rl (leg swing), lean, tilt, head [yaw, pitch], headTilt, bob, hop, jiggle, sweat (0..1, time), fly ({rx, rz}) */
  set(p = {}) {
    const r = this.root, b = this.b;
    if (p.visible !== undefined) r.visible = p.visible;
    if (p.pos) r.position.copy(p.pos);
    r.rotation.set(p.rx ?? 0, p.rotY ?? 0, p.rz ?? 0);
    this.body.position.y = b.ll + b.lr * 2 + (p.bob ?? 0) * 0.03 + (p.hop ?? 0);
    this.body.rotation.set(p.lean ?? 0, 0, p.tilt ?? 0);
    const [hy, hp] = p.head || [0, 0]; this.head.rotation.set(hp, hy, p.headTilt ?? 0);
    const arm = (g, a, sx) => { const [fwd, out] = a || [0.05, 0.1]; g.rotation.set(-fwd, 0, sx * out); };
    arm(this.arms[0], p.l, -1); arm(this.arms[1], p.r, 1);
    this.legs[0].rotation.set(-(p.ll ?? 0), 0, -(p.lo ?? 0)); this.legs[1].rotation.set(-(p.rl ?? 0), 0, p.ro ?? 0);
    if (this.belly) { const j = p.jiggle ?? 0; this.belly.scale.set(1 + j * 0.05, 1 - j * 0.06, 0.92 + j * 0.04); }
    const f = p.face || "neutral"; if (f !== this.faceKind) { this.faceMat.map = B.faceTex(f, "none"); this.faceMat.needsUpdate = true; this.faceKind = f; }
    const sw = p.sweat;
    this.sweat.forEach((d, k) => { const u = sw === undefined ? -1 : (sw * 1.3 + k * 0.37) % 1; d.visible = u >= 0; if (u >= 0) d.position.set([-0.36, 0.36, -0.3][k], 0.62 - u * 0.5, 0.12); });
    for (const k in this.props) this.props[k].visible = !!(p.show && p.show[k]);
  }
}
export const walk = (t, speed = 1, amp = 0.6) => { const s = Math.sin(t * 7.5 * speed); return { l: [-s * amp * 0.8, 0.12], r: [s * amp * 0.8, 0.12], ll: s * amp, rl: -s * amp, bob: Math.abs(s), hop: Math.abs(s) * 0.05 }; };
export const jog = (t, ph = 0, amp = 0.9) => { const s = Math.sin(t * 11 + ph); return { l: [-s * amp + 0.6, 0.12], r: [s * amp + 0.6, 0.12], ll: s * amp, rl: -s * amp, hop: Math.abs(s) * 0.12, lean: 0.12 }; };
