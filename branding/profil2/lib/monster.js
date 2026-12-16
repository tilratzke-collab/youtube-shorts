// monster.js – the shaggy horned cyclops as a rotting ZOMBIE, in a more realistic look (not blocky):
// rounded body, thousands of instanced fur strands that sway, textured skin with bump, wet milky eye,
// hanging jaw with crooked teeth, exposed ribs, bandages, broken horn, drool and flies.
// setZombie(false) heals it. Pose API is BlockChar-compatible plus extra joints for weird dancing:
//   {pos, rotY, lean, tilt, hop, head:[yaw,pitch], headTilt, l:[fwd,out], r:[fwd,out], ll, rl, face, t,
//    le, re (elbows), lk, rk (knees), lo, ro (leg out), hipY, squash, headX, jaw, eyeRoll, spin, energy, headPop}
import * as B from "./blockworld.js";
const { THREE, rng, clamp, lerp } = B;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const PAL = {
  zombie: ["#4a4232", "#5a5038", "#3a3428", "#6a6044", "#4f5a3a", "#55503e"],
  human: ["#5a3418", "#7a4a24", "#43260f", "#8a5a30", "#6b3e1c", "#61391a"],
};

// ------------------------------------------------------------------ procedural textures (seeded, no files)
function canvasTex(size, draw) {
  const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function skinTex(kind, seed) {
  const R = rng(seed);
  return canvasTex(512, (g, S) => {
    const zom = kind === "zombie";
    g.fillStyle = zom ? "#7b8862" : "#3e2c22"; g.fillRect(0, 0, S, S);
    const blot = (n, cols, rmin, rmax, a) => { for (let i = 0; i < n; i++) { const x = R() * S, y = R() * S, r = rmin + R() * (rmax - rmin); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cols[(R() * cols.length) | 0]); gr.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.globalAlpha = 1; };
    blot(160, zom ? ["#5f6c48", "#929a6e", "#6d7a52", "#8a8a5c"] : ["#2e2018", "#4c382a", "#352519"], 10, 60, 0.55);
    if (zom) { blot(14, ["#6a4a6e", "#5a3a52", "#7a5a40"], 20, 55, 0.6); blot(10, ["#3a4a22"], 8, 22, 0.8); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${0.08 + R() * 0.14})`; g.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2); }
    g.lineCap = "round";
    for (let i = 0; i < (zom ? 46 : 20); i++) {      // veins (zombie: dark purple-green) / wrinkles
      let x = R() * S, y = R() * S, a = R() * 6.28; g.strokeStyle = zom ? `rgba(60,40,70,${0.35 + R() * 0.3})` : "rgba(20,12,8,0.35)"; g.lineWidth = 0.8 + R() * 1.6; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke();
    }
  });
}
function eyeTex(kind) {
  return canvasTex(512, (g, S) => {
    const zom = kind === "zombie", R = rng(3);
    g.fillStyle = zom ? "#dcdcc4" : "#efe6d2"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < (zom ? 70 : 18); i++) {       // blood vessels
      let x = R() * S, y = R() < 0.5 ? 0 : S, a = y ? -1.57 : 1.57; g.strokeStyle = zom ? `rgba(170,30,30,${0.4 + R() * 0.5})` : "rgba(180,60,60,0.35)"; g.lineWidth = 0.6 + R() * 1.8; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 14; k++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); } g.stroke();
    }
  });
}
function irisTex(kind) {
  return canvasTex(256, (g, S) => {
    const zom = kind === "zombie", c = S / 2, R = rng(9);
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    if (zom) { gr.addColorStop(0, "#c9ccbd"); gr.addColorStop(0.18, "#b8c0b0"); gr.addColorStop(0.75, "#9aa69a"); gr.addColorStop(0.95, "#5e665c"); gr.addColorStop(1, "#dcdcc4"); }
    else { gr.addColorStop(0, "#000"); gr.addColorStop(0.2, "#000"); gr.addColorStop(0.24, "#b06a00"); gr.addColorStop(0.7, "#ffcc22"); gr.addColorStop(0.95, "#6a3a00"); gr.addColorStop(1, "#efe6d2"); }
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 140; i++) { const a = R() * 6.28, r0 = c * 0.25, r1 = c * (0.6 + R() * 0.3); g.strokeStyle = zom ? "rgba(90,100,90,0.25)" : "rgba(120,60,0,0.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    if (zom) { g.fillStyle = "rgba(240,240,225,0.45)"; g.beginPath(); g.ellipse(c * 0.9, c * 0.8, c * 0.55, c * 0.4, 0.4, 0, 6.28); g.fill(); g.fillStyle = "#3a3f3a"; g.beginPath(); g.arc(c + 10, c + 6, c * 0.1, 0, 6.28); g.fill(); }
  });
}
function clothTex() {
  return canvasTex(256, (g, S) => {
    const R = rng(4); g.fillStyle = "#cfc4a2"; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 4) { g.fillStyle = `rgba(90,70,40,${0.08 + R() * 0.1})`; g.fillRect(0, y, S, 1); }
    for (let i = 0; i < 18; i++) { const x = R() * S, y = R() * S, r = 6 + R() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, R() < 0.5 ? "rgba(110,20,15,0.75)" : "rgba(90,80,40,0.6)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
}

// ------------------------------------------------------------------ fur (instanced strands with GPU sway)
const FUR_U = { uTime: { value: 0 }, uAmp: { value: 0.15 } };
function strandGeo() {
  const g = new THREE.ConeGeometry(1, 1, 4, 5, true); g.translate(0, 0.5, 0); g.scale(1, 1, 0.55);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = 0.32 + 0.68 * Math.pow(p.getY(i), 0.7); col.set([c, c, c], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function furMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, FUR_U);
    sh.vertexShader = "uniform float uTime; uniform float uAmp;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float h = position.y;
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float sx = length(instanceMatrix[0].xyz); float sz = length(instanceMatrix[2].xyz);
      #else
        vec3 ip = vec3(0.0); float sx = 1.0; float sz = 1.0;
      #endif
      float ph = ip.x * 3.1 + ip.y * 1.7 + ip.z * 2.3;
      float w = uAmp * h * h;
      transformed.x += sin(uTime * 5.0 + ph) * w / sx;
      transformed.z += cos(uTime * 4.1 + ph * 1.3) * w * 0.7 / sz;`);
  };
  return m;
}
const SAMPLE = {
  /** ellipsoid surface: center c, radii s */
  ell: (c, s) => (r) => { const z = 2 * r() - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z), x = q * Math.cos(a), zz = q * Math.sin(a); return { p: V(c.x + x * s.x, c.y + z * s.y, c.z + zz * s.z), n: V(x / s.x, z / s.y, zz / s.z).normalize() }; },
  /** vertical capsule side from y0 to y1 */
  cap: (y0, y1, rad) => (r) => { const a = r() * 6.2832, y = lerp(y0, y1, r()); return { p: V(Math.cos(a) * rad, y, Math.sin(a) * rad), n: V(Math.cos(a), 0, Math.sin(a)) }; },
};
const HORN_PTS = (side) => [V(0, 0, 0), V(side * 0.9, 0.35, 0), V(side * 1.7, 1.0, 0.15), V(side * 2.0, 2.0, 0.45), V(side * 1.75, 2.9, 0.85)];

export class ZombieMonster {
  /** o: {scale=1, seed=7, zombie=true, fur=1 (strand density)} – native height ≈ 13 units (horn tips) at scale 1. */
  constructor(scene, o = {}) {
    this.o = { scale: 1, seed: 7, zombie: true, fur: 1, ...o };
    const R = rng(this.o.seed), r = () => R();
    this.tex = { zombie: skinTex("zombie", 11), human: skinTex("human", 12), eyeZ: eyeTex("zombie"), eyeH: eyeTex("human"), irisZ: irisTex("zombie"), irisH: irisTex("human") };
    const std = (c, ex = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, metalness: 0, ...ex });
    const m = this.mat = {
      skin: std("#ffffff", { map: this.tex.zombie, bumpMap: this.tex.zombie, bumpScale: 2.5, roughness: 0.62 }),
      furBase: std("#3a3428", { roughness: 0.95 }),
      horn: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0 }),
      eye: new THREE.MeshPhysicalMaterial({ map: this.tex.eyeZ, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 }),
      iris: new THREE.MeshPhysicalMaterial({ map: this.tex.irisZ, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 }),
      mouth: std("#2a0c0c", { roughness: 0.5 }), gum: new THREE.MeshPhysicalMaterial({ color: "#6a3a3a", roughness: 0.35, clearcoat: 0.6 }),
      tongue: new THREE.MeshPhysicalMaterial({ color: "#6a3440", roughness: 0.3, clearcoat: 0.8 }),
      tooth: std("#d9cfa6", { roughness: 0.38 }), toothDirty: std("#a8925e", { roughness: 0.5 }),
      bone: std("#e2d6b0", { roughness: 0.5 }), flesh: new THREE.MeshPhysicalMaterial({ color: "#5a1612", roughness: 0.3, clearcoat: 0.8 }), wound: new THREE.MeshPhysicalMaterial({ color: "#2a0806", roughness: 0.35, clearcoat: 0.7 }),
      stitch: std("#161410", { roughness: 0.9 }), cloth: std("#ffffff", { map: clothTex(), roughness: 0.95, side: THREE.DoubleSide }),
      drool: new THREE.MeshPhysicalMaterial({ color: "#c8e07a", roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.75, emissive: "#2a3a08" }),
      fly: std("#0b0b0b", { roughness: 0.3 }), claw: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
    };
    this.furMat = furMaterial();
    this.zparts = []; this.hparts = []; this.furs = [];
    const Z = (o3) => (this.zparts.push(o3), o3), Hh = (o3) => (this.hparts.push(o3), o3);
    const mk = (geo, mat, parent, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); parent.add(q); return q; };
    const ell = (parent, mat, x, y, z, sx, sy, sz, seg = 32) => { const q = mk(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), mat, parent, x, y, z); q.scale.set(sx, sy, sz); return q; };
    const capsule = (parent, mat, rad, len, x = 0, y = 0, z = 0) => mk(new THREE.CapsuleGeometry(rad, len, 4, 8), mat, parent, x, y, z);
    const SG = strandGeo();
    /** fur patch on `parent` (local space): n strands, sampler, {len:[a,b], w:[a,b], out, droop, skip(s)} */
    const fur = (parent, n, sampler, op = {}) => {
      n = Math.round(n * this.o.fur);
      const im = new THREE.InstancedMesh(SG, this.furMat, n), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0);
      const colZ = new Float32Array(n * 3), colH = new Float32Array(n * 3), cz = new THREE.Color(), ch = new THREE.Color(), grime = new THREE.Color("#6a7a3a");
      let k = 0, tries = 0;
      while (k < n && tries++ < n * 4) {
        const s = sampler(r); if (op.skip && op.skip(s)) continue;
        const dir = s.n.clone().multiplyScalar(op.out ?? 0.55).add(V(0, -(op.droop ?? 0.9), 0)).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(op.jit ?? 0.45)).normalize();
        Q.setFromUnitVectors(UP, dir);
        const [l0, l1] = op.len ?? [0.8, 1.8], [w0, w1] = op.w ?? [0.05, 0.1];
        const len = lerp(l0, l1, Math.pow(r(), 0.8)) * (r() < 0.18 ? 0.5 : 1), w = lerp(w0, w1, r());
        M4.compose(s.p.clone().add(s.n.clone().multiplyScalar(-0.05)), Q, V(w, len, w)); im.setMatrixAt(k, M4);
        const pi = (r() * 6) | 0, j = 0.82 + r() * 0.36;
        cz.set(PAL.zombie[pi]).multiplyScalar(j); ch.set(PAL.human[pi]).multiplyScalar(j);
        if (r() < 0.07) cz.lerp(grime, 0.5);                                  // greenish grime clumps
        cz.toArray(colZ, k * 3); ch.toArray(colH, k * 3); k++;
      }
      im.count = k; im.instanceColor = new THREE.InstancedBufferAttribute(colZ.slice(), 3); im.userData = { colZ, colH };
      im.frustumCulled = false; parent.add(im); this.furs.push(im); return im;
    };

    // ---------------------------------------------------------------- rig (native units, feet at y=0)
    const root = this.root = new THREE.Group(); root.scale.setScalar(this.o.scale); scene.add(root);
    const body = this.body = new THREE.Group(); body.position.y = 4.6; root.add(body);       // hip pivot
    const torso = this.torso = new THREE.Group(); torso.position.y = 0.2; body.add(torso);
    const chest = this.chest = new THREE.Group(); torso.add(chest);                            // squash/stretch target

    ell(body, m.furBase, 0, 0.1, 0, 1.9, 1.3, 1.5);
    ell(chest, m.furBase, 0, 2.3, 0, 2.25, 2.6, 1.85);
    ell(chest, m.furBase, 0, 3.9, -0.1, 2.5, 1.3, 1.6);                                           // shoulder hump
    const woundSkip = (s) => this.o.zombie && s.p.z > 0.9 && s.p.x > -0.1 && s.p.x < 1.9 && s.p.y > 1.6 && s.p.y < 3.4;   // rib hole (front-left)
    const gashSkip = (s) => this.o.zombie && s.p.z > 1.1 && s.p.x < -0.2 && s.p.x > -1.7 && s.p.y > 0.6 && s.p.y < 1.4;
    fur(chest, 2600, SAMPLE.ell(V(0, 2.3, 0), V(2.25, 2.6, 1.85)), { len: [1.0, 2.3], skip: (s) => woundSkip(s) || gashSkip(s) });
    fur(chest, 1100, SAMPLE.ell(V(0, 3.9, -0.1), V(2.5, 1.3, 1.6)), { len: [1.3, 2.6], droop: 1.1 });
    fur(body, 900, SAMPLE.ell(V(0, 0.1, 0), V(1.9, 1.3, 1.5)), { len: [1.0, 2.0] });
    // zombie chest: torn skin hole, wet flesh, ribs, stitched gash
    const zc = Z(new THREE.Group()); chest.add(zc);
    { ell(zc, m.skin, 0.9, 2.5, 1.62, 1.05, 1.05, 0.35).rotation.y = 0.35;
      ell(zc, m.wound, 0.92, 2.5, 1.8, 0.8, 0.85, 0.1).rotation.y = 0.35;
      for (let k = 0; k < 4; k++) { const rib = mk(new THREE.CapsuleGeometry(0.09, 1.25 - Math.abs(k - 1.5) * 0.18, 4, 8), m.bone, zc, 0.95, 3.0 - k * 0.36, 1.92 + 0.03 * k); rib.rotation.set(0, 0.35, Math.PI / 2 - 0.22); }
      ell(zc, m.bone, 0.3, 2.5, 1.98, 0.11, 0.8, 0.09).rotation.z = 0.08;
      ell(zc, m.skin, -0.95, 1.0, 1.66, 0.85, 0.45, 0.3).rotation.y = -0.45;
      ell(zc, m.flesh, -0.95, 1.0, 1.9, 0.62, 0.05, 0.08).rotation.set(0, -0.45, 0.3);
      for (let k = 0; k < 6; k++) capsule(zc, m.stitch, 0.025, 0.24, -1.42 + k * 0.19, 0.86 + k * 0.055, 1.97 - k * 0.04).rotation.set(0, -0.45, -0.6);
    }

    // ---------------------------------------------------------------- head (neck pivot)
    const head = this.head = new THREE.Group(); head.position.set(0, 4.6, 0.6); chest.add(head); this.headY = 4.6;
    ell(head, m.furBase, 0, 0.9, -0.2, 1.55, 1.4, 1.45);
    ell(head, m.skin, 0, 0.75, 0.75, 1.1, 0.95, 0.85);                                            // face
    ell(head, m.skin, 0, 1.45, 1.1, 1.15, 0.32, 0.5).rotation.x = 0.2;                            // brow
    ell(head, m.skin, 0, 0.05, 1.05, 1.2, 0.55, 0.85);                                            // muzzle / upper jaw
    fur(head, 1300, SAMPLE.ell(V(0, 0.9, -0.2), V(1.55, 1.4, 1.45)), { len: [0.9, 2.0], droop: 0.8, skip: (s) => s.p.z > 0.3 && Math.abs(s.p.x) < 1.15 && s.p.y < 1.75 });
    fur(head, 500, SAMPLE.ell(V(0, -0.35, 0.5), V(1.35, 0.6, 1.0)), { len: [1.4, 2.6], droop: 1.4, out: 0.3, skip: (s) => s.p.z > 1.0 });   // shaggy cheeks
    // eye: wet sclera + cloudy iris + droopy upper lid
    const eye = this.eye = new THREE.Group(); eye.position.set(0, 0.95, 1.35); head.add(eye);
    ell(eye, m.eye, 0, 0, 0, 0.5, 0.5, 0.45, 40);
    this.iris = mk(new THREE.CircleGeometry(0.28, 40), m.iris, eye, 0, 0, 0.455);
    this.lidMesh = mk(new THREE.SphereGeometry(0.56, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), m.skin, eye);
    ell(eye, m.skin, 0, -0.5, 0.1, 0.62, 0.18, 0.5);                                              // lower lid bag
    // forehead scar with stitches
    const zf = Z(new THREE.Group()); head.add(zf);
    { ell(zf, m.flesh, -0.55, 1.62, 1.5, 0.5, 0.04, 0.05).rotation.z = 0.25;
      for (let k = 0; k < 5; k++) capsule(zf, m.stitch, 0.022, 0.2, -0.95 + k * 0.2, 1.52 + k * 0.05, 1.55).rotation.z = 0.25 + Math.PI / 2 + 0.3; }
    // exposed cheek bone
    Z(ell(head, m.wound, 0.88, 0.2, 1.22, 0.3, 0.26, 0.12)).rotation.y = 0.6;
    for (let k = 0; k < 3; k++) Z(mk(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), m.bone, head, 0.78 + k * 0.1, 0.2, 1.33 - k * 0.05)).rotation.z = 1.4;
    // teeth (crooked, some missing/rotten)
    const toothGeo = new THREE.ConeGeometry(0.075, 0.42, 8); toothGeo.translate(0, -0.21, 0);
    const fang = new THREE.ConeGeometry(0.1, 0.75, 8); fang.translate(0, -0.37, 0);
    const teeth = (parent, y, z, n, down) => {
      for (let i = 0; i < n; i++) {
        const a = (i / (n - 1) - 0.5) * 2.2, x = Math.sin(a) * 0.9, zz = z + Math.cos(a) * 0.32 - 0.32;
        const t = mk(i === 2 || i === n - 3 ? fang : toothGeo, r() < 0.3 ? m.toothDirty : m.tooth, parent, x, y, zz);
        t.rotation.set((down ? 0 : Math.PI) + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.5); t.scale.setScalar(0.8 + r() * 0.45);
        if (r() < 0.2) Hh(t); else if (r() < 0.15) t.scale.y *= 0.45;           // missing / snapped
      }
    };
    ell(head, m.gum, 0, -0.18, 1.4, 0.95, 0.14, 0.45);
    teeth(head, -0.25, 1.7, 13, true);
    // jaw hangs open (pivot behind the cheeks)
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.15, 0.6); head.add(jaw);
    ell(jaw, m.mouth, 0, -0.35, 0.65, 0.95, 0.45, 0.75);
    ell(jaw, m.tongue, 0.1, -0.35, 0.85, 0.55, 0.16, 0.55).rotation.z = 0.2;
    ell(jaw, m.skin, 0, -0.75, 0.6, 1.15, 0.38, 0.95);                                            // chin
    fur(jaw, 450, SAMPLE.ell(V(0, -0.85, 0.4), V(1.1, 0.35, 0.85)), { len: [1.2, 2.4], droop: 1.6, out: 0.2, skip: (s) => s.p.y > -0.7 && s.p.z > 0.6 });
    ell(jaw, m.gum, 0, -0.5, 0.95, 0.9, 0.12, 0.42);
    teeth(jaw, -0.5, 1.3, 11, false);
    // drool strands
    this.drool = [];
    for (const [x, len] of [[0.45, 1.3], [-0.3, 0.8]]) {
      const d = Z(new THREE.Group()); d.position.set(x, -0.55, 1.35); jaw.add(d);
      mk(new THREE.CylinderGeometry(0.035, 0.015, len, 8), m.drool, d, 0, -len / 2, 0); ell(d, m.drool, 0, -len, 0, 0.08, 0.12, 0.08, 12); this.drool.push(d);
    }
    // horns: tapered tubes with growth rings + vertex-colour gradient; left one snapped and bandaged
    const hornGeo = (side, cut = 1) => {
      const curve = new THREE.CatmullRomCurve3(HORN_PTS(side)), nS = 40, rS = 14;
      const g = new THREE.TubeGeometry(curve, nS, 1, rS, false), p = g.attributes.position, col = new Float32Array(p.count * 3);
      for (let i = 0; i <= nS; i++) {
        const u = i / nS, uc = Math.min(u, cut), c = curve.getPointAt(uc), rad = lerp(0.42, 0.02, Math.pow(uc, 0.9)) * (1 + 0.06 * Math.sin(uc * 60));
        for (let j = 0; j <= rS; j++) {
          const k = i * (rS + 1) + j, cu = curve.getPointAt(u), v = V(p.getX(k), p.getY(k), p.getZ(k)).sub(cu).multiplyScalar(u > cut ? rad * 0.6 : rad).add(c);
          p.setXYZ(k, v.x, v.y, v.z);
          const sh = lerp(0.35, 1, Math.pow(uc, 0.6)); col.set([0.75 * sh + 0.05, 0.72 * sh + 0.05, 0.55 * sh], k * 3);
        }
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
    };
    for (const side of [1, -1]) {
      const hg = new THREE.Group(); hg.position.set(side * 1.05, 1.75, -0.1); hg.rotation.z = side * -0.1; head.add(hg);
      if (side < 0) {
        Hh(mk(hornGeo(side), m.horn, hg));
        Z(mk(hornGeo(side, 0.42), m.horn, hg));
        const tip = Z(new THREE.Group()); tip.position.copy(new THREE.CatmullRomCurve3(HORN_PTS(side)).getPointAt(0.42)); hg.add(tip);
        for (let k = 0; k < 5; k++) mk(new THREE.ConeGeometry(0.07, 0.22 + r() * 0.2, 5), m.bone, tip, (r() - 0.5) * 0.35, 0.05, (r() - 0.5) * 0.35).rotation.set((r() - 0.5) * 0.6, 0, side * 0.7 + (r() - 0.5) * 0.6);
        Z(mk(new THREE.CylinderGeometry(0.4, 0.44, 0.38, 16, 1, true), m.cloth, hg, side * 0.55, 0.22, 0)).rotation.z = side * 1.15;
      } else mk(hornGeo(side), m.horn, hg);
    }

    // ---------------------------------------------------------------- arms (shoulder → elbow → wrist), index 0 = −x side
    this.arms = []; this.elbows = []; this.hands = []; this.wrists = [];
    const clawGeo = (len) => { const g = new THREE.ConeGeometry(0.09, len, 8, 4); g.translate(0, -len / 2, 0); const p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / -len; p.setZ(i, p.getZ(i) + 0.25 * y * y * len); const c = lerp(0.35, 0.85, y); col.set([c, c * 0.95, c * 0.8], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
    for (const side of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(side * 2.35, 3.75, 0); chest.add(sh);
      ell(sh, m.furBase, 0, -1.2, 0, 0.82, 1.6, 0.82);
      fur(sh, 1000, SAMPLE.cap(-2.6, 0.4, 0.8), { len: [1.2, 2.6], droop: 1.3, out: 0.4 });
      const el = new THREE.Group(); el.position.y = -2.6; sh.add(el);
      ell(el, side < 0 ? m.furBase : m.skin, 0, -1.25, 0, 0.62, 1.45, 0.62);
      if (side < 0) fur(el, 650, SAMPLE.cap(-2.3, 0.2, 0.62), { len: [1.0, 2.2], droop: 1.3, out: 0.4 });
      else {   // forearm: bald rotting skin, bone showing, bandages; healthy version gets its fur back
        const hf = Hh(new THREE.Group()); el.add(hf); fur(hf, 650, SAMPLE.cap(-2.3, 0.2, 0.62), { len: [1.0, 2.2], droop: 1.3, out: 0.4 });
        fur(el, 200, SAMPLE.cap(-0.4, 0.2, 0.62), { len: [0.8, 1.6], droop: 1.3, out: 0.4 });
        const zb = Z(new THREE.Group()); el.add(zb);
        ell(zb, m.flesh, 0, -1.3, 0.5, 0.2, 0.6, 0.16);
        mk(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8), m.bone, zb, 0, -1.3, 0.6);
        for (let k = 0; k < 3; k++) mk(new THREE.CylinderGeometry(0.66, 0.64, 0.24, 20, 1, true), m.cloth, zb, 0, -0.55 - k * 0.27 - (k > 1 ? 0.95 : 0), 0).rotation.z = 0.1 * (k - 1);
        mk(new THREE.PlaneGeometry(0.16, 0.9), m.cloth, zb, 0.25, -1.0, 0.66).rotation.z = 0.25;
      }
      const wr = new THREE.Group(); wr.position.y = -2.65; el.add(wr);
      const hand = ell(wr, m.skin, 0, -0.25, 0.05, 0.5, 0.42, 0.42);
      for (let f = 0; f < 4; f++) {
        const fg = new THREE.Group(); fg.position.set((f - 1.5) * 0.24, -0.55, 0.15); fg.rotation.set(-0.35, 0, (f - 1.5) * 0.12); wr.add(fg);
        if (side < 0 && f === 2) Hh(fg);                                                         // one finger gone
        capsule(fg, m.skin, 0.1, 0.35, 0, -0.22, 0);
        mk(clawGeo(side > 0 && f === 0 ? 0.3 : 0.75), m.claw, fg, 0, -0.45, 0);
      }
      this.arms.push(sh); this.elbows.push(el); this.hands.push(hand); this.wrists.push(wr);
    }

    // ---------------------------------------------------------------- legs (hip → knee → foot)
    this.legs = []; this.knees = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group(); hip.position.set(side * 1.1, -0.2, 0); body.add(hip);
      ell(hip, m.furBase, 0, -1.1, 0, 0.95, 1.35, 0.95);
      fur(hip, 800, SAMPLE.cap(-2.2, 0.2, 0.92), { len: [1.0, 2.0], droop: 1.2 });
      const kn = new THREE.Group(); kn.position.y = -2.15; hip.add(kn);
      ell(kn, m.furBase, 0, -1.0, 0, 0.75, 1.2, 0.75);
      fur(kn, 500, SAMPLE.cap(-1.8, 0.1, 0.74), { len: [0.8, 1.6], droop: 1.2 });
      ell(kn, m.skin, 0, -2.05, 0.45, 0.75, 0.32, 1.05);
      for (let t = 0; t < 3; t++) { const tg = new THREE.Group(); tg.position.set((t - 1) * 0.36, -2.1, 1.35); tg.rotation.x = Math.PI / 2 - 0.25; kn.add(tg); mk(clawGeo(side > 0 && t === 2 ? 0.25 : 0.5), side > 0 && t === 2 ? m.bone : m.claw, tg); }
      if (side < 0) for (let k = 0; k < 2; k++) Z(mk(new THREE.CylinderGeometry(0.98, 0.96, 0.3, 20, 1, true), m.cloth, hip, 0, -1.3 - k * 0.4, 0)).rotation.z = 0.08 - 0.16 * k;
      this.legs.push(hip); this.knees.push(kn);
    }

    // flies
    this.flies = [];
    const flyGeo = new THREE.SphereGeometry(0.06, 6, 4), wingG = new THREE.PlaneGeometry(0.12, 0.06), wingM = new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
    for (let k = 0; k < 8; k++) { const f = Z(mk(flyGeo, m.fly, root)); mk(wingG, wingM, f, 0, 0.05, 0); f.userData = { a: r() * 6.28, sp: 2.5 + r() * 4, rad: 2.0 + r() * 1.3, h: 9.4 + r() * 2.2 }; this.flies.push(f); }

    this.setZombie(this.o.zombie);
    this.set({});
  }

  /** Swap between rotten zombie and the healed, healthy monster. */
  setZombie(on = true) {
    this.isZombie = !!on; this.o.zombie = !!on;
    const m = this.mat, T = this.tex;
    m.skin.map = m.skin.bumpMap = on ? T.zombie : T.human; m.skin.needsUpdate = true;
    m.eye.map = on ? T.eyeZ : T.eyeH; m.iris.map = on ? T.irisZ : T.irisH; m.eye.needsUpdate = m.iris.needsUpdate = true;
    m.furBase.color.set(on ? "#3a3428" : "#4a2a12");
    for (const f of this.furs) { f.instanceColor.array.set(on ? f.userData.colZ : f.userData.colH); f.instanceColor.needsUpdate = true; }
    for (const p of this.zparts) p.visible = on;
    for (const p of this.hparts) p.visible = !on;
  }

  /** BlockChar-compatible pose + zombie idle (pass p.t for jaw chatter, fur sway, drool, flies). */
  set(p = {}) {
    const r = this.root, t = p.t ?? 0, z = this.isZombie;
    if (p.visible !== undefined) r.visible = p.visible;
    if (p.pos) r.position.copy(p.pos);
    r.rotation.y = (p.rotY ?? 0) + (p.spin ?? 0);
    const lk = p.lk ?? 0, rk = p.rk ?? 0;
    const drop = 2.15 * (1 - Math.cos(Math.min(lk, rk))) * 0.9 + 0.4 * (1 - Math.cos(Math.max(lk, rk) - Math.min(lk, rk)));   // knees bend → hips drop
    this.body.position.y = 4.6 + ((p.hop ?? 0) + (p.bob ?? 0) * 0.02) * 6 - drop;
    this.body.rotation.set(0, p.hipY ?? 0, p.tilt ?? 0);
    this.torso.rotation.set((p.lean ?? 0) + (z ? 0.2 : 0), 0, 0);
    const sq = p.squash ?? 0; this.chest.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    const [hy, hp] = p.head || [0, 0];
    this.head.position.set(p.headX ?? 0, this.headY + (p.headPop ?? 0), 0.6);
    this.head.rotation.set(hp + (z ? 0.15 : 0), hy, (p.headTilt ?? 0) + (z ? 0.18 + 0.06 * Math.sin(t * 2.1) : 0));
    const arm = (k, a, sx, el) => {
      const [fwd, out] = a || (z ? [1.3 + 0.12 * Math.sin(t * 2 + k), 0.18] : [0.12, 0.2]);   // default: zombie reach
      this.arms[k].rotation.set(-fwd, 0, sx * out);
      this.elbows[k].rotation.x = el ?? (z ? -0.3 - 0.15 * Math.sin(t * 2.5 + k * 2) : -0.15);
      this.wrists[k].rotation.x = z ? 0.5 : 0.1;
    };
    arm(0, p.l, -1, p.le); arm(1, p.r, 1, p.re);
    // legs: thigh swings forward with ll/rl; knee bends back (thigh tilts forward by half the knee bend)
    this.legs[0].rotation.set(-(p.ll ?? 0) - lk * 0.5, 0, -(p.lo ?? 0)); this.legs[1].rotation.set(-(p.rl ?? 0) - rk * 0.5, 0, p.ro ?? 0);
    this.knees[0].rotation.x = lk; this.knees[1].rotation.x = rk;
    // face
    const f = p.face || (z ? "zombie" : "neutral");
    const open = p.jaw ?? ({ zombie: 0.38 + 0.1 * Math.sin(t * 9), zgroan: 0.7 + 0.08 * Math.sin(t * 20), zblink: 0.3, cheer: 0.5, laugh: 0.35 + 0.18 * Math.abs(Math.sin(t * 12)), roar: 0.85 }[f] ?? 0.08);
    this.jaw.rotation.set(open, 0, z ? 0.12 : 0);
    const lidOpen = f === "zblink" ? 0 : z ? 0.55 + 0.08 * Math.sin(t * 1.3) : 1;          // 0 = closed, 1 = wide open
    this.lidMesh.rotation.x = lerp(1.55, -1.0, lidOpen);
    const er = p.eyeRoll;
    if (er !== undefined) this.iris.position.set(Math.cos(er) * 0.14, Math.sin(er) * 0.14, 0.44);
    else this.iris.position.set(z ? 0.1 : 0, z ? -0.06 : 0, 0.455);
    // secondary motion
    FUR_U.uTime.value = t; FUR_U.uAmp.value = 0.12 + 0.35 * (p.energy ?? (z ? 0.3 : 0.2));
    this.drool.forEach((d, k) => { d.rotation.z = 0.25 * Math.sin(t * 3 + k) * (1 + (p.energy ?? 0)); d.rotation.x = -open * 0.8; d.scale.y = 1 + 0.25 * Math.sin(t * 1.7 + k); });
    for (const fl of this.flies) { const u = fl.userData, a = u.a + t * u.sp; fl.position.set(Math.cos(a) * u.rad, u.h + 0.5 * Math.sin(a * 2.3), Math.sin(a) * u.rad * 0.8 + 0.8); fl.children[0].rotation.x = Math.sin(t * 90 + u.a) * 0.8; }
  }
  headWorld(target = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(target).add(V(0, 1.0 * this.o.scale, 0)); }
  handWorld(s = 1, target = new THREE.Vector3()) { this.root.updateMatrixWorld(true); return this.hands[s > 0 ? 1 : 0].getWorldPosition(target); }
}

// ------------------------------------------------------------------ weird monster dances (b = beat count, float)
const S = Math.sin, P = Math.PI, ab = Math.abs;
export const MDANCE = {
  /** rubber-noodle arms out of phase, knees knocking in and out, hips wiggling, chicken head */
  noodle: (b) => ({ face: "zombie", energy: 1, l: [1.4 + 0.9 * S(P * b), 0.7 + 0.6 * S(P * b + 1.2)], r: [1.4 + 0.9 * S(P * b + 2.2), 0.7 + 0.6 * S(P * b + 3.1)],
    le: -1.1 * ab(S(P * b + 0.6)), re: -1.1 * ab(S(P * b + 2.4)), lo: 0.28 * S(P * b), ro: 0.28 * S(P * b), lk: 0.35 + 0.3 * ab(S(P * b)), rk: 0.35 + 0.3 * ab(S(P * b)),
    hipY: 0.45 * S(P * b), tilt: 0.12 * S(P * b + 1), headX: 0.55 * S(2 * P * b), headTilt: -0.3 * S(P * b), jaw: 0.3 + 0.35 * ab(S(2 * P * b)), eyeRoll: P * b }),
  /** chicken wings + one-leg kicks, head pecking with jaw snaps */
  chicken: (b) => { const f = ab(S(2 * P * b)), k = Math.floor(b) % 2, h = ab(S(P * b)); return { face: "zgroan", energy: 1, l: [0.35, 1.0 + 0.7 * f], r: [0.35, 1.0 + 0.7 * f], le: -2.3, re: -2.3,
    ll: k ? 1.1 * h : 0, rl: k ? 0 : 1.1 * h, lk: k ? 0.9 * h : 0.2, rk: k ? 0.2 : 0.9 * h, lean: 0.35 + 0.2 * f, head: [0.3 * S(P * b), 0.6 * f - 0.2], jaw: 0.15 + 0.8 * f, hop: 0.08 * f }; },
  /** pogo on one leg, other leg flailing sideways, arms windmilling in opposite directions */
  pogo: (b) => { const h = ab(S(P * b)); return { face: "zgroan", energy: 1, hop: 0.32 * h, rk: 0.5 * (1 - h), lo: 0.9 + 0.4 * S(2 * P * b), ll: 0.4 * S(P * b), lk: 1.3,
    l: [P * b, 0.3], r: [-P * b + 1, 0.3], le: -0.4, re: -0.4, tilt: -0.22, headTilt: 0.5 * S(P * b), jaw: 0.6, eyeRoll: -2 * P * b }; },
  /** stiff robot hits while the head twists all the way round like an owl */
  owl: (b) => { const k = Math.floor(b * 2) % 4, A = [[[1.57, 0.1], [0.1, 1.5]], [[0.1, 1.5], [1.57, 0.1]], [[2.9, 0.3], [2.9, 0.3]], [[0.2, 1.4], [0.2, 1.4]]][k];
    const u = (((b % 4) + 4) % 4) / 4; return { face: "zombie", energy: 0.4, l: A[0], r: A[1], le: k === 2 ? -1.6 : 0, re: k === 2 ? -1.6 : 0, head: [S(u * P) * P * 1.5, 0], headTilt: 0.3 * S(P * b), jaw: k % 2 ? 0.9 : 0.1, lk: 0.25, rk: 0.25, squash: k % 2 ? -0.06 : 0.06 }; },
  /** full body wave: knees → hips → chest → head → arms, deep and floppy */
  wave: (b) => { const w = (d) => S(P * b - d); return { face: "zombie", energy: 0.9, lk: 0.6 + 0.5 * w(0), rk: 0.6 + 0.5 * w(0), lean: 0.35 * w(0.8), squash: 0.08 * w(1.2), head: [0, 0.45 * w(1.8)],
    l: [1.2 + 0.9 * w(2.4), 1.2], r: [1.2 + 0.9 * w(2.4), 1.2], le: -1.2 * ab(w(3)), re: -1.2 * ab(w(3)), hipY: 0.2 * w(0.4), jaw: 0.35 + 0.3 * ab(w(1.8)) }; },
  /** jelly collapse: knees buckle inward, body sinks, arms swing like dead weight, then springs back up */
  jelly: (b) => { const c = (((b % 2) + 2) % 2) / 2, d = c < 0.6 ? c / 0.6 : 1 - (c - 0.6) / 0.4, e = d * d * (3 - 2 * d); return { face: "zgroan", energy: 1, lk: 1.4 * e, rk: 1.4 * e, lo: -0.3 * e, ro: -0.3 * e,
    l: [0.3 * S(4 * P * b), 0.2 + 0.4 * e], r: [-0.3 * S(4 * P * b), 0.2 + 0.4 * e], le: -0.2, re: -0.2, tilt: 0.25 * S(P * b), headTilt: 0.6 * S(P * b), squash: -0.1 * e + 0.08 * (1 - e) * ab(S(4 * P * b)), jaw: 0.5 + 0.3 * e }; },
  /** happy healed bounce */
  party: (b) => { const x = S(P * b); return { face: Math.floor(b) % 2 ? "cheer" : "laugh", energy: 0.6, l: [2.6 + 0.4 * x, 0.6], r: [2.6 - 0.4 * x, 0.6], hop: 0.18 * ab(x), tilt: 0.1 * x, lk: 0.3 * ab(x), rk: 0.3 * ab(x), le: -0.3, re: -0.3 }; },
};
export const MORDER = ["noodle", "chicken", "pogo", "owl", "wave", "jelly"];
/** Weird dance routine: switches move every `bars` beats, with a quick 0.25-beat blend into the next one. */
export function monsterDance(b, bars = 4, order = MORDER) {
  const i = Math.floor(b / bars), u = b - i * bars, A = MDANCE[order[((i % order.length) + order.length) % order.length]](b), Bn = MDANCE[order[(((i + 1) % order.length) + order.length) % order.length]](b);
  const w = clamp((u - (bars - 0.25)) / 0.25);
  if (w <= 0) return A;
  const o = { ...A };
  for (const k of new Set([...Object.keys(A), ...Object.keys(Bn)])) {
    const a = A[k], c = Bn[k];
    if (Array.isArray(a) || Array.isArray(c)) { const aa = a || [0, 0], cc = c || [0, 0]; o[k] = [lerp(aa[0], cc[0], w), lerp(aa[1], cc[1], w)]; }
    else if (typeof a === "number" || typeof c === "number") o[k] = lerp(a ?? 0, c ?? 0, w);
    else o[k] = w < 0.5 ? a : c;
  }
  return o;
}
