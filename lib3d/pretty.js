// "Pretty" pass for the block world: physically shaded materials instead of cel bands,
// ground-contact ambient occlusion (GTAO), depth of field that follows the shot target, soft bloom.
// Use: softify(scene) after building; run2({..., post: pretty(renderer)}).
import * as B from "./blockworld.js";
import { EffectComposer } from "./EffectComposer.js";
import { RenderPass } from "./RenderPass.js";
import { GTAOPass } from "./GTAOPass.js";
import { BokehPass } from "./BokehPass.js";
import { UnrealBloomPass } from "./UnrealBloomPass.js";
const { THREE } = B;

/** Replace every cel (toon) material with a soft standard material of the same colour / map. */
export function softify(scene, { rough = 0.78 } = {}) {
  const cache = new Map();
  scene.traverse((o) => {
    if (!o.material) return;
    const swap = (m) => {
      if (!m || !m.isMeshToonMaterial) return m;
      if (cache.has(m)) return cache.get(m);
      const s = new THREE.MeshStandardMaterial({ color: m.color, map: m.map, roughness: rough, metalness: 0, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, emissive: m.emissive, emissiveMap: m.emissiveMap });
      cache.set(m, s); return s;
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
}
/** Fine fabric weave texture (multiply with a colour) for clothes. */
export function fabric(rep = 6) {
  return B.canvasTex(128, 128, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 4) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, y, 128, 2); }
    for (let x = 0; x < 128; x += 4) { g.fillStyle = "rgba(0,0,0,0.04)"; g.fillRect(x, 0, 2, 128); }
    const r = B.rng(9); for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(0,0,0,${0.03 * r()})`; g.fillRect(r() * 128, r() * 128, 2, 2); }
  }, { repeat: [rep, rep] });
}
/** Post chain renderer: (scene, cam, target) renders into target (linear HDR, tone mapping happens later). */
export function pretty(renderer, { ao = true, dof = true, bloom = 0.28, aperture = 0.0022, maxblur = 0.006 } = {}) {
  const W = B.W, H = B.H;
  let comp, rp, gtao = null, bok = null;
  const build = (scene, cam) => {   // passes need a real scene + camera at construction
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
    comp = new EffectComposer(renderer, rt); comp.renderToScreen = false;
    rp = new RenderPass(scene, cam); comp.addPass(rp);
    if (ao) { gtao = new GTAOPass(scene, cam, W, H); gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 12 }); gtao.blendIntensity = 0.85; comp.addPass(gtao); }
    if (dof) { bok = new BokehPass(scene, cam, { focus: 4, aperture, maxblur }); comp.addPass(bok); }
    if (bloom) comp.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), bloom, 0.5, 0.92));
  };
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 10);
  const qm = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), qm); q.position.z = -1; qs.add(q);
  const tm = renderer.toneMapping;
  return (scene, cam, target, opt = {}) => {
    if (!comp) build(scene, cam);
    rp.scene = scene; rp.camera = cam;
    if (gtao) { gtao.scene = scene; gtao.camera = cam; }
    if (bok) {
      bok.scene = scene; bok.camera = cam;
      const f = opt.focus ?? cam.userData.focus ?? 5;
      bok.uniforms.focus.value = f; bok.uniforms.aperture.value = (opt.aperture ?? aperture) * (opt.blur ?? 1); bok.uniforms.maxblur.value = maxblur * (opt.blur ?? 1);
    }
    renderer.toneMapping = THREE.NoToneMapping;   // passes stay linear; run2's output quad applies tone mapping
    comp.render();
    renderer.toneMapping = tm;
    qm.map = comp.readBuffer.texture; renderer.setRenderTarget(target); renderer.render(qs, qc);
  };
}
