// shots.js – camera shot helpers and the render loop shared by the 3D story episodes.
import * as B from "./blockworld.js";
const { V3, seg, eio, eout, clamp, lerp } = B;

export const face = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
export const at = (x, z, y = 0) => V3(x, y, z);
export const path = (t, t0, t1, a, b, ease = eio) => a.clone().lerp(b, ease(seg(t, t0, t1)));
const pol = (c, yaw, d, h) => V3(c.x + Math.sin(yaw) * d, c.y + h, c.z + Math.cos(yaw) * d);
const fnv = (v) => (typeof v === "function" ? v : () => v);
/** Orbit-style shot: camera at yaw/d/h around tgt (V3 or fn(t)), drifting by dyaw/dd/dh. yaw = the target's rotY sees its face. */
export function shot(t0, sc, tgt, yaw, d, h, o = {}) {
  const A = fnv(tgt), Bt = o.to ? fnv(o.to) : A;
  return [t0, o.fov ?? 38, (t) => pol(A(t), yaw, d, h), (t) => pol(Bt(t), yaw + (o.dyaw ?? 0.1), d + (o.dd ?? -0.4), h + (o.dh ?? 0)), A, Bt, sc];
}
/** Explicit camera positions (V3 or fn). */
export const raw = (t0, sc, from, to, look, lookTo, fov = 38) => [t0, fov, fnv(from), to ? fnv(to) : null, fnv(look), lookTo ? fnv(lookTo) : null, sc];

/** Render loop: pose first (characters move), then camera (targets follow them), punch-in at every cut, optional shake(t). */
export function run({ renderer, cam, S, SH, DUR, pose, shake = () => 0, punch = 0.1 }) {
  const dir = B.director(cam, SH, DUR);
  function render(t) {
    t = clamp(t, 0, DUR - 0.001);
    let si = 0; while (si + 1 < SH.length && SH[si + 1][0] <= t) si++;
    const sc = SH[si][6] || "town";
    pose(t, sc);
    dir(t);
    const u = seg(t, SH[si][0], SH[si][0] + 0.28);
    cam.fov = SH[si][1] * (1 - punch + punch * eout(u)); cam.updateProjectionMatrix();
    const a = shake(t); if (a) { cam.position.x += Math.sin(t * 71) * a; cam.position.y += Math.cos(t * 63) * a; }
    window.__dbg = { t, scene: sc, shot: si, cam: cam.position.toArray().map((v) => +v.toFixed(2)) };
    renderer.render(S[sc], cam);
  }
  B.bindRender(render);
}
