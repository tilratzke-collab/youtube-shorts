// monster.js – the shaggy horned cyclops, turned into a zombie (rotten skin, mangy fur, exposed ribs,
// stitches, bandages, broken horn, milky eye, hanging jaw, flies). setZombie(false) heals it.
// Same pose API as BlockChar.set() so it can stand in for any character:
//   {pos, rotY, lean, tilt, hop, head:[yaw,pitch], headTilt, l:[fwd,out], r:[fwd,out], ll, rl, face, t}
import * as B from "./blockworld.js";
const { THREE, rng, toon, clamp } = B;

const LOOK = {
  zombie: { furDark: "#3b3a22", furMid: "#52502c", furLight: "#6b6638", skin: "#6f8a55", horn: "#c9bf8e", eye: "#dfe6cf", eyeGlow: "#2a3a10", pupil: "#9aa58a" },
  human:  { furDark: "#3a2010", furMid: "#543018", furLight: "#6e4123", skin: "#24150e", horn: "#e3dac9", eye: "#ffcc00", eyeGlow: "#aa7700", pupil: "#050505" },
};

export class ZombieMonster {
  /** o: {scale=1, seed=7, zombie=true} – native height ≈ 12 units at scale 1 (horn tips). */
  constructor(scene, o = {}) {
    this.o = { scale: 1, seed: 7, zombie: true, ...o };
    const R = rng(this.o.seed), r = () => R();
    const M = (c, ex = {}) => toon(c, ex);
    const m = this.mat = {
      furDark: M(LOOK.zombie.furDark), furMid: M(LOOK.zombie.furMid), furLight: M(LOOK.zombie.furLight),
      skin: M(LOOK.zombie.skin), horn: M(LOOK.zombie.horn),
      eye: M(LOOK.zombie.eye, { emissive: new THREE.Color(LOOK.zombie.eyeGlow) }), pupil: new THREE.MeshBasicMaterial({ color: LOOK.zombie.pupil }),
      tooth: M("#e6e0c6"), mouth: new THREE.MeshBasicMaterial({ color: 0x1a0505 }),
      bone: M("#e8e0c4"), wound: new THREE.MeshBasicMaterial({ color: 0x4a1010 }), flesh: M("#9b3b3b"),
      bruise: M("#55436a"), stitch: new THREE.MeshBasicMaterial({ color: 0x141414 }), bandage: M("#d9cfae"),
      vein: new THREE.MeshBasicMaterial({ color: 0xb03030 }), drool: M("#a8e05a", { emissive: new THREE.Color("#3a6010"), transparent: true, opacity: 0.85 }),
      fly: new THREE.MeshBasicMaterial({ color: 0x0c0c0c }),
    };
    const mk = (geo, mat, parent, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = true; parent.add(q); return q; };
    const Z = (o3) => (this.zparts.push(o3), o3);   // zombie-only part
    const Hh = (o3) => (this.hparts.push(o3), o3);  // healthy-only part
    this.zparts = []; this.hparts = [];
    const furMats = [m.furDark, m.furMid, m.furLight];

    // mangy fur: tufts hang lower and splay outward; `skip(theta,y)` leaves bald patches
    const tuftGeo = new Map();
    const tufts = (parent, count, rx, ry, rz, sf = 1, skip = () => false, y0 = 0) => {
      if (!tuftGeo.has(sf)) { const g = new THREE.ConeGeometry(0.25 * sf, 1.4 * sf, 5); g.translate(0, -0.5 * sf, 0); tuftGeo.set(sf, g); }
      for (let i = 0; i < count; i++) {
        const th = r() * Math.PI * 2, y = y0 + (r() - 0.5) * ry * 2, k = r();
        if (skip(th, y)) continue;
        const q = mk(tuftGeo.get(sf), furMats[i % 3], parent, Math.cos(th) * rx, y, Math.sin(th) * rz);
        const splay = 0.25 + 0.35 * r();                    // scruffier than the healthy version
        q.rotation.set(Math.sin(th) * splay, r() * 0.6, -Math.cos(th) * splay);
        q.scale.set(0.7 + r() * 0.6, 0.7 + r() * 1.0, 0.7 + r() * 0.6);
        q.userData.k = k;
      }
    };

    // ---------------------------------------------------------------- rig
    const root = this.root = new THREE.Group(); root.scale.setScalar(this.o.scale); scene.add(root);
    const body = this.body = new THREE.Group(); body.position.y = 3.2; root.add(body);   // hip pivot
    const torso = this.torso = new THREE.Group(); torso.position.y = 2.0; body.add(torso);

    // 1. TORSO (hunched) – bald rotten patch with ribs on the chest, stitched gash on the belly
    mk(new THREE.CylinderGeometry(2.1, 1.7, 4.5, 10), m.furDark, torso);
    const chestPatch = (th, y) => th > 0.9 && th < 1.9 && y > -0.2 && y < 1.8;   // front-left (θ≈π/2 is +z)
    const bellyPatch = (th, y) => th > 1.5 && th < 2.5 && y > -1.9 && y < -0.6;
    tufts(torso, 160, 2.0, 2.1, 1.6, 1.3, (th, y) => this.o.zombie && (chestPatch(th, y) || bellyPatch(th, y)));
    const zt = Z(new THREE.Group()); torso.add(zt);
    { // rib cage hole
      const cx = 0.55, cy = 0.8, cz = 1.95;
      mk(new THREE.BoxGeometry(1.5, 1.9, 0.3), m.skin, zt, cx, cy, cz - 0.08);
      mk(new THREE.BoxGeometry(1.15, 1.45, 0.08), m.wound, zt, cx, cy, cz + 0.1);
      for (let k = 0; k < 4; k++) { const b = mk(new THREE.BoxGeometry(1.2, 0.13, 0.16), m.bone, zt, cx, cy + 0.5 - k * 0.34, cz + 0.16); b.rotation.z = -0.12 + k * 0.03; }
      mk(new THREE.BoxGeometry(0.14, 1.45, 0.16), m.bone, zt, cx - 0.5, cy, cz + 0.17);
      // stitched gash on the belly (right side)
      const g = mk(new THREE.BoxGeometry(1.4, 0.1, 0.06), m.flesh, zt, -0.55, -1.25, 1.83); g.rotation.z = 0.35; g.rotation.y = -0.3;
      mk(new THREE.BoxGeometry(1.7, 1.0, 0.3), m.skin, zt, -0.55, -1.25, 1.62).rotation.y = -0.3;
      for (let k = 0; k < 5; k++) { const s = mk(new THREE.BoxGeometry(0.05, 0.38, 0.05), m.stitch, zt, -1.05 + k * 0.25, -1.43 + k * 0.088, 1.82 - k * 0.07); s.rotation.set(0, -0.3, 0.35 + 0.5); }
      // bruise blotches
      for (let k = 0; k < 3; k++) { const q = mk(new THREE.BoxGeometry(0.5 + r() * 0.3, 0.4, 0.1), m.bruise, zt, -1.2 + r() * 0.4, 1.1 - k * 0.55, 1.7); q.rotation.y = -0.55; }
    }

    // 2. HEAD (neck pivot) – lolling, milky droopy eye, dislocated jaw, missing teeth, broken horn
    const head = this.head = new THREE.Group(); head.position.set(0, 3.0, 0.3); torso.add(head);
    mk(new THREE.BoxGeometry(2.8, 2.6, 2.6), m.furDark, head);
    tufts(head, 80, 1.4, 1.2, 1.3, 1.1, (th, y) => this.o.zombie && th > 0.1 && th < 0.9 && y > 0.2);   // bald spot top-right
    Z(mk(new THREE.BoxGeometry(1.1, 0.25, 1.2), m.skin, head, 0.7, 1.3, 0.3));                    // scalp under the bald spot
    mk(new THREE.BoxGeometry(2.1, 1.1, 0.5), m.skin, head, 0, 0.55, 1.2);                          // face plate
    const brow = mk(new THREE.BoxGeometry(2.2, 0.3, 0.6), m.furMid, head, 0, 1.05, 1.25);
    const eye = this.eye = new THREE.Group(); eye.position.set(0, 0.55, 1.45); head.add(eye);
    mk(new THREE.CylinderGeometry(0.48, 0.48, 0.15, 24), m.eye, eye).rotation.x = Math.PI / 2;
    const pupil = this.pupil = mk(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 16), m.pupil, eye); pupil.rotation.x = Math.PI / 2;
    const zeye = Z(new THREE.Group()); eye.add(zeye);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, v = mk(new THREE.BoxGeometry(0.2, 0.025, 0.02), m.vein, zeye, Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.085); v.rotation.z = a + 0.4; }
    const lid = this.lid = new THREE.Group(); lid.position.set(0, 0.5, 0.12); eye.add(lid);        // droopy eyelid pivots at the top
    mk(new THREE.BoxGeometry(1.1, 1.0, 0.12), m.skin, lid, 0, -0.5, 0).rotation.x = -0.25;
    // forehead stitches (X-stitches across a scar)
    const zf = Z(new THREE.Group()); head.add(zf);
    mk(new THREE.BoxGeometry(1.0, 0.06, 0.04), m.flesh, zf, -0.45, 1.0, 1.56).rotation.z = 0.25;
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.04, 0.26, 0.04), m.stitch, zf, -0.85 + k * 0.27, 0.9 + k * 0.067, 1.58).rotation.z = s * 0.6;
    brow.position.z = 1.3;
    // upper teeth: some missing, one snapped
    const toothGeo = new THREE.ConeGeometry(0.12, 0.38, 4);
    for (let i = -3; i <= 3; i++) {
      const t = mk(toothGeo, m.tooth, head, i * 0.22, -0.05, 1.4); t.rotation.x = Math.PI;
      if (i === -2 || i === 1) Hh(t);                                        // gaps while zombie
      if (i === 2) { t.scale.y = 0.5; t.rotation.z = 0.3; }
    }
    // jaw hangs open and is knocked sideways
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.1, 0.95); head.add(jaw);
    mk(new THREE.BoxGeometry(1.7, 1.1, 0.5), m.mouth, jaw, 0, -0.35, 0.25);
    mk(new THREE.BoxGeometry(2.0, 0.35, 0.7), m.skin, jaw, 0, -0.95, 0.3);               // chin
    for (let i = -3; i <= 3; i++) { const t = mk(toothGeo, m.tooth, jaw, i * 0.22, -0.75, 0.45); if (i === 0 || i === 3) Hh(t); }
    const drool = this.drool = Z(mk(new THREE.CylinderGeometry(0.06, 0.03, 1.0, 6), m.drool, jaw, 0.35, -1.45, 0.55));
    const blob = Z(mk(new THREE.SphereGeometry(0.11, 8, 6), m.drool, drool, 0, -0.5, 0)); blob.scale.y = 1.4;

    // horns: right one whole, left one snapped off (healthy version has both)
    const horn = (side, broken) => {
      const g = new THREE.Group(); g.position.set(side * 1.4, 0.7, 0); g.rotation.z = side * -0.4; head.add(g);
      const s1 = mk(new THREE.CylinderGeometry(0.32, 0.45, 1.3, 10), m.horn, g, side * 0.5, 0.3, 0); s1.rotation.z = side * -1.1;
      const whole = new THREE.Group(); g.add(whole);
      const s2 = mk(new THREE.CylinderGeometry(0.18, 0.32, 1.2, 10), m.horn, whole, side * 1.15, 1.1, 0.1); s2.rotation.z = side * -0.3;
      const tip = mk(new THREE.ConeGeometry(0.18, 1.1, 10), m.horn, whole, side * 1.15, 2.1, 0.2); tip.rotation.z = side * 0.2;
      if (broken) {
        Hh(whole);
        const stump = Z(mk(new THREE.CylinderGeometry(0.26, 0.33, 0.5, 7), m.horn, g, side * 1.0, 0.75, 0.05)); stump.rotation.z = side * -0.6;
        for (let k = 0; k < 3; k++) { const sp = Z(mk(new THREE.ConeGeometry(0.08, 0.3, 4), m.horn, stump, (k - 1) * 0.13, 0.32, (k % 2) * 0.08)); sp.rotation.z = (k - 1) * 0.3; }
        Z(mk(new THREE.TorusGeometry(0.42, 0.11, 6, 12), m.bandage, g, side * 0.25, 0.05, 0)).rotation.set(0.2, 0, side * 0.5 + Math.PI / 2);
      } else {
        for (let k = 0; k < 3; k++) Z(mk(new THREE.BoxGeometry(0.04, 0.25, 0.04), m.stitch, whole, side * (1.12 + 0.04 * k), 0.8 + k * 0.35, 0.29)).rotation.z = 0.5 * side;  // cracks
      }
      return g;
    };
    horn(1, false); horn(-1, true);

    // 3. ARMS with elbows (index 0 = character's right side at −x, like BlockChar)
    this.arms = []; this.elbows = []; this.hands = [];
    for (const side of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(side * 2.5, 1.6, 0); torso.add(sh);
      mk(new THREE.CylinderGeometry(0.75, 0.68, 2.3, 8), m.furDark, sh, 0, -1.1, 0);
      tufts(sh, 30, 0.75, 1.0, 0.75, 1.0, () => false, -1.0);
      const el = new THREE.Group(); el.position.y = -2.2; sh.add(el);
      mk(new THREE.CylinderGeometry(0.66, 0.6, 2.2, 8), side < 0 ? m.furDark : m.skin, el, 0, -1.0, 0);
      if (side < 0) tufts(el, 25, 0.66, 0.9, 0.66, 0.9, () => false, -0.9);
      else {                                   // left forearm: bald, bone showing, bandaged
        const hf = Hh(new THREE.Group()); el.add(hf); tufts(hf, 25, 0.66, 0.9, 0.66, 0.9, () => false, -0.9);
        const zb = Z(new THREE.Group()); el.add(zb);
        mk(new THREE.BoxGeometry(0.25, 1.0, 0.2), m.wound, zb, 0, -0.9, 0.6);
        mk(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 6), m.bone, zb, 0, -0.9, 0.66);
        for (let k = 0; k < 3; k++) { const b = mk(new THREE.CylinderGeometry(0.7, 0.7, 0.18, 10), m.bandage, zb, 0, -0.15 - k * 0.32 - (k > 1 ? 1.1 : 0), 0); b.rotation.z = 0.12 * (k - 1); }
        const strip = mk(new THREE.BoxGeometry(0.16, 0.9, 0.04), m.bandage, zb, 0.3, -0.75, 0.66); strip.rotation.z = 0.3;
      }
      const hand = mk(new THREE.BoxGeometry(0.9, 0.8, 0.9), m.skin, el, 0, -2.3, 0);
      const clawGeo = new THREE.ConeGeometry(0.11, 1.1, 5); clawGeo.translate(0, -0.55, 0);
      for (let c = -1.5; c <= 1.5; c += 1) {
        const cl = mk(clawGeo, m.horn, el, c * 0.22, -2.6, 0.2); cl.rotation.x = -0.3 + 0.25 * r(); cl.rotation.z = (r() - 0.5) * 0.5;
        if (side < 0 && c === 0.5) Hh(cl);                                                      // one claw ripped out
        if (side > 0 && c === -1.5) cl.scale.y = 0.45;                                          // one snapped
      }
      this.arms.push(sh); this.elbows.push(el); this.hands.push(hand);
    }

    // 4. LEGS (+ bandage on one shin, bone toe on the other foot)
    this.legs = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(side * 1.15, 0, 0); body.add(hip);
      mk(new THREE.CylinderGeometry(0.85, 0.75, 3.0, 8), m.furDark, hip, 0, -1.5, 0);
      tufts(hip, 45, 0.85, 1.4, 0.85, 1.0, () => false, 0);
      mk(new THREE.BoxGeometry(1.3, 0.6, 1.7), m.skin, hip, 0, -2.9, 0.3);
      const toeGeo = new THREE.ConeGeometry(0.14, 0.6, 5); toeGeo.rotateX(Math.PI / 2);
      for (let t = -1; t <= 1; t++) mk(toeGeo, side > 0 && t === 1 ? m.bone : m.horn, hip, t * 0.38, -3.0, 1.3);
      if (side < 0) for (let k = 0; k < 2; k++) Z(mk(new THREE.CylinderGeometry(0.92, 0.92, 0.2, 10), m.bandage, hip, 0, -1.6 - k * 0.35, 0)).rotation.z = 0.1 - k * 0.2;
      this.legs.push(hip);
    }

    // flies buzzing around the head
    this.flies = [];
    const flyGeo = new THREE.SphereGeometry(0.07, 5, 4);
    for (let k = 0; k < 6; k++) { const f = Z(mk(flyGeo, m.fly, root)); f.userData = { a: r() * 6.28, sp: 3 + r() * 4, rad: 1.8 + r() * 1.0, h: 9.8 + r() * 1.4 }; this.flies.push(f); }

    this.setZombie(this.o.zombie);
    this.set({});
  }

  /** Swap between rotten zombie and the healed, healthy monster. */
  setZombie(on = true) {
    this.isZombie = !!on; this.o.zombie = !!on;
    const L = on ? LOOK.zombie : LOOK.human, m = this.mat;
    for (const k of ["furDark", "furMid", "furLight", "skin", "horn"]) m[k].color.set(L[k]);
    m.eye.color.set(L.eye); m.eye.emissive.set(L.eyeGlow); m.pupil.color.set(L.pupil);
    for (const p of this.zparts) p.visible = on;
    for (const p of this.hparts) p.visible = !on;
    this.pupil.scale.setScalar(on ? 0.6 : 1); this.pupil.position.set(on ? 0.12 : 0, on ? -0.08 : 0, 0.02);
  }

  /** BlockChar-compatible pose + zombie idle (pass p.t for jaw chatter, drool sway, flies). */
  set(p = {}) {
    const r = this.root, t = p.t ?? 0, z = this.isZombie;
    if (p.visible !== undefined) r.visible = p.visible;
    if (p.pos) r.position.copy(p.pos);
    r.rotation.y = p.rotY ?? 0;
    this.body.position.y = 3.2 + ((p.hop ?? 0) + (p.bob ?? 0) * 0.02) * 6;   // BlockChar units → monster units
    this.body.rotation.z = p.tilt ?? 0;
    this.torso.rotation.x = (p.lean ?? 0) + (z ? 0.18 : 0);                  // zombies hunch
    const [hy, hp] = p.head || [0, 0];
    this.head.rotation.set(hp + (z ? 0.12 : 0), hy, (p.headTilt ?? 0) + (z ? 0.22 + 0.06 * Math.sin(t * 2.1) : 0));
    const arm = (k, a, sx) => {
      const [fwd, out] = a || (z ? [1.35 + 0.1 * Math.sin(t * 2 + k), 0.12] : [0.15, 0.18]);   // default: zombie reach
      this.arms[k].rotation.set(-fwd, 0, sx * out);
      this.elbows[k].rotation.x = z ? -0.25 - 0.12 * Math.sin(t * 2.5 + k * 2) : -0.1;
    };
    arm(0, p.l, -1); arm(1, p.r, 1);
    this.legs[0].rotation.x = -(p.ll ?? 0); this.legs[1].rotation.x = -(p.rl ?? 0);
    // face: jaw, eyelid
    const f = p.face || (z ? "zombie" : "neutral");
    const open = { zombie: 0.32 + 0.08 * Math.sin(t * 9), zgroan: 0.65 + 0.06 * Math.sin(t * 20), zblink: 0.3, cheer: 0.45, laugh: 0.35 + 0.15 * Math.abs(Math.sin(t * 12)), roar: 0.8 }[f] ?? 0.05;
    this.jaw.rotation.set(open, 0, z ? 0.16 : 0);
    this.jaw.position.x = z ? 0.12 : 0;
    this.lid.scale.y = f === "zblink" ? 1 : 0.42 + 0.05 * Math.sin(t * 1.3);   // droopy half-closed lid; full blink
    this.lid.visible = z || f === "zblink";
    this.drool.rotation.z = 0.15 * Math.sin(t * 3); this.drool.scale.y = 1 + 0.25 * Math.sin(t * 1.7);
    for (const fl of this.flies) { const u = fl.userData, a = u.a + t * u.sp; fl.position.set(Math.cos(a) * u.rad, u.h + 0.4 * Math.sin(a * 2.3), Math.sin(a) * u.rad * 0.8 + 0.6); }
  }
  headWorld() { return this.head.getWorldPosition(new THREE.Vector3()); }
  handWorld(s = 1) { return this.hands[s > 0 ? 1 : 0].getWorldPosition(new THREE.Vector3()); }
}
