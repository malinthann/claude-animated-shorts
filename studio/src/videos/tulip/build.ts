// Procedural 1637 Haarlem Dutch Canal Town: stepped-gable canal houses, grand canal mansion, arched brick bridge,
// windmill tower, market stalls, wooden chairs, auction podium, magistrate bench, winter bulb planter, boats,
// lanterns, rounded cartoon trees/hedges, and camera sight-line culling. Zero external GLB files needed!
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { D0, PARK, AUCTION_AT, COURT_AT } from "./story";
import { brick, beam, rng, ctex, rep, facadeHD, roofHD, stoneHD, planksHD } from "./paint";
import { twoTone } from "./shade";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- sight-line culler ----------------
export type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number; core: boolean };
let sight: Ray[] = [];
const inTheWay = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, coreOnly = false) => {
  for (const { o, d, len, core } of sight) {
    if (coreOnly && !core) continue;
    let t0 = 0, t1 = len;
    for (const [oo, dd, a, b] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) t0 = Infinity; continue; }
      const ta = (a - oo) / dd, tb = (b - oo) / dd;
      t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb));
    }
    if (t0 <= t1) return true;
  }
  return false;
};

// ---------------- cartoon vegetation ----------------
type VegKind = "round" | "fat" | "tall" | "bush" | "hedge";
const LEAF = ["#5aa83c", "#4c9a37", "#69b545", "#55a243", "#3f8f3c"];
const leafTex = (i: number) => ctex("leafHD" + i, 256, 128, (g, r) => {
  const base = new THREE.Color(LEAF[i]), top = base.clone().offsetHSL(0.012, 0.03, 0.08), bot = base.clone().offsetHSL(-0.015, 0.0, -0.08);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#" + top.getHexString()); gr.addColorStop(0.42, "#" + base.getHexString()); gr.addColorStop(1, "#" + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 46; k++) {
    const x = r() * 256, y = 10 + r() * 108, rad = 5 + r() * 9, light = y < 64 ? r() < 0.7 : r() < 0.25;
    for (const ox of [-256, 0, 256]) {
      g.strokeStyle = light ? "rgba(225,255,170,0.22)" : "rgba(20,70,30,0.2)"; g.lineWidth = 2.5; g.lineCap = "round";
      g.beginPath(); g.arc(x + ox, y + rad * 0.6, rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    }
  }
});
const leafMat = (i: number) => lam("leafHD" + i, () => ({ map: leafTex(i) }));
const barkMat = () => lam("barkHD", () => ({ color: "#8f5d3b" }));
const vegGeo = new Map<string, THREE.BufferGeometry>();
const lobeGeo = (q: number) => {
  const k = "lobe" + q;
  let g = vegGeo.get(k);
  if (!g) { g = new THREE.SphereGeometry(1, [20, 14, 10][q], [14, 10, 7][q]); vegGeo.set(k, g); }
  return g;
};
const trunkGeo = () => {
  let g = vegGeo.get("trunk");
  if (!g) { g = new THREE.CylinderGeometry(0.6, 1, 1, 10, 1, true).translate(0, 0.5, 0); vegGeo.set("trunk", g); }
  return g;
};
const hedgeGeo = () => {
  let g = vegGeo.get("hedge");
  if (!g) {
    g = new THREE.BoxGeometry(1, 1, 1, 16, 8, 8);
    const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
    const R = [0.11, 0.29, 0.38], v = new THREE.Vector3(), e = new THREE.Vector3(), q = [0, 0, 0];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (let a = 0; a < 3; a++) {
        const c = v.getComponent(a), lim = a === 1 && c < 0 ? 0.5 : 0.5 - R[a];
        q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, (c - q[a]) / R[a]);
      }
      const L = e.length(); if (L < 1e-6) continue;
      e.divideScalar(L);
      p.setXYZ(i, q[0] + e.x * R[0], q[1] + e.y * R[1], q[2] + e.z * R[2]);
      const nn = new THREE.Vector3(e.x / R[0], e.y / R[1], e.z / R[2]).normalize();
      n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    g.translate(0, 0.5, 0);
    vegGeo.set("hedge", g);
  }
  return g;
};
const yawQ = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
export const addVeg = (b: Batch, k: VegKind, x: number, y: number, z: number, h: number, seed: number, q = 0, cull = true) => {
  const rad = k === "hedge" ? 1.7 : k === "bush" ? 0.85 * h : k === "fat" ? 0.44 * h : 0.38 * h;
  if (cull && inTheWay(x - rad, x + rad, y, y + h, z - rad, z + rad, true)) return;
  const r = rng(Math.abs(Math.floor(seed)) % 200000 + 7), U = (a: number, c: number) => a + (c - a) * r();
  const leaf = leafMat(k === "hedge" ? 1 : Math.floor(r() * 4)), lobe = lobeGeo(q), yaw = r() * 6.28;
  const put = (px: number, py: number, pz: number, r0: number, sy = 0.9) =>
    b.add(lobe, leaf, new THREE.Matrix4().compose(V(x + px, y + py, z + pz), yawQ(r() * 6.28), V(r0, r0 * sy, r0)));
  const trunk = (th: number, tr: number) =>
    b.add(trunkGeo(), barkMat(), new THREE.Matrix4().compose(V(x, y - 0.15, z), yawQ(yaw), V(tr, th + 0.15, tr)));
  const ring = (n: number, dist: number, r0: number, r1: number, cy: number, dy: number) => {
    const a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * 6.28) / n + U(-0.35, 0.35), dd = dist * U(0.85, 1.12);
      put(Math.cos(a) * dd, cy + U(-dy, dy), Math.sin(a) * dd, U(r0, r1));
    }
  };
  if (k === "round" || k === "fat") {
    const f = k === "fat";
    trunk((f ? 0.4 : 0.48) * h, 0.055 * h);
    const cy = (f ? 0.58 : 0.64) * h;
    put(0, cy, 0, (f ? 0.29 : 0.26) * h);
    ring(f ? 5 : 4, (f ? 0.22 : 0.18) * h, (f ? 0.19 : 0.17) * h, (f ? 0.23 : 0.21) * h, cy - 0.05 * h, 0.04 * h);
    put(U(-0.05, 0.05) * h, cy + (f ? 0.15 : 0.17) * h, U(-0.05, 0.05) * h, (f ? 0.19 : 0.17) * h);
  } else if (k === "tall") {
    trunk(0.34 * h, 0.045 * h);
    put(0, 0.47 * h, 0, 0.17 * h, 1.3);
    put(U(-0.03, 0.03) * h, 0.65 * h, U(-0.03, 0.03) * h, 0.15 * h, 1.3);
    put(0, 0.82 * h, 0, 0.11 * h, 1.25);
    ring(3, 0.1 * h, 0.1 * h, 0.12 * h, 0.55 * h, 0.06 * h);
  } else if (k === "bush") {
    put(0, 0.46 * h, 0, 0.5 * h);
    ring(3, 0.42 * h, 0.32 * h, 0.38 * h, 0.32 * h, 0.04 * h);
  } else {
    b.add(hedgeGeo(), leaf, new THREE.Matrix4().compose(V(x, y - 0.06, z), new THREE.Quaternion(), V(3.3, h + 0.06, Math.max(0.9, h * 0.78))));
  }
};

// ---------------- procedural foreground props ----------------
export const makeFgProp = (kind: "crate" | "flowerpot" | "bush", s = 1): THREE.Object3D => {
  const grp = new THREE.Group();
  const b = new Batch();
  if (kind === "bush") {
    addVeg(b, "bush", 0, 0, 0, s, 913, 0, false);
  } else if (kind === "crate") {
    const wood = lam("crateWood", () => ({ map: beam() }));
    const dark = lam("crateTrim", () => ({ color: "#6e4628" }));
    b.add(boxGeo(V(-0.45 * s, 0, -0.45 * s), V(0.45 * s, 0.85 * s, 0.45 * s), 1), wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      b.add(boxGeo(V((sx * 0.43 - 0.05) * s, 0, (sz * 0.43 - 0.05) * s), V((sx * 0.43 + 0.05) * s, 0.88 * s, (sz * 0.43 + 0.05) * s)), dark);
  } else {
    // terracotta pot with a blooming red-and-white tulip (for Shot 7 foreground!)
    const pot = lam("terracotta", () => ({ color: "#c4653f" }));
    const rim = lam("terracottaRim", () => ({ color: "#d4754e" }));
    const stem = lam("tulipStem", () => ({ color: "#348a42" }));
    const petal = lam("tulipPetal", () => ({ color: "#e63c48" }));
    const white = lam("tulipWhite", () => ({ color: "#faf5eb" }));
    b.add(new THREE.CylinderGeometry(0.28 * s, 0.2 * s, 0.42 * s, 14).translate(0, 0.21 * s, 0), pot);
    b.add(new THREE.CylinderGeometry(0.32 * s, 0.3 * s, 0.09 * s, 14).translate(0, 0.42 * s, 0), rim);
    b.add(new THREE.CylinderGeometry(0.025 * s, 0.03 * s, 0.48 * s, 8).translate(0, 0.66 * s, 0), stem);
    b.add(new THREE.SphereGeometry(0.14 * s, 14, 12).scale(0.85, 1.25, 0.85).translate(0, 0.94 * s, 0), petal);
    b.add(new THREE.SphereGeometry(0.11 * s, 12, 10).scale(0.95, 1.1, 0.95).translate(0, 0.97 * s, 0), white);
  }
  b.build(grp, false);
  grp.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = true; } });
  return grp;
};

// ---------------- Dutch stepped-gable canal houses ----------------
type Style = { wall: string; shutter: string; roof: string; timber?: boolean; brick?: boolean };
const STYLES: Style[] = [
  { wall: "#c46b4c", shutter: "#2b5e43", roof: "#b8644f", brick: true },  // Dutch red brick
  { wall: "#d8a95f", shutter: "#2f5f6a", roof: "#8f97a8" },               // warm ochre plaster
  { wall: "#ecdab2", shutter: "#3f6fb5", roof: "#c9775a" },               // Haarlem cream
  { wall: "#b85c42", shutter: "#2f6a43", roof: "#7e8799", brick: true },  // deep brick
  { wall: "#e2c49a", shutter: "#8c3b4a", roof: "#d27a62", timber: true }, // sandstone timber
  { wall: "#cc9a6c", shutter: "#2f5f6a", roof: "#8f97a8" },               // terracotta sand
  { wall: "#c67858", shutter: "#2f6a43", roof: "#b8644f", brick: true },  // muted brick
  { wall: "#e3d2b8", shutter: "#3f6fb5", roof: "#c9775a" },               // cream sandstone
];
const roofMat = (col: string) => lam("roof" + col, () => ({ map: roofHD(col, col === "#8f97a8" || col === "#7e8799"), side: THREE.DoubleSide }));
const trimM = () => lam("trimStone", () => ({ color: "#f2e7d0" }));
const plinthM = () => lam("plinthHD", () => ({ map: stoneHD("copeHD") }));
const UB = new THREE.BoxGeometry(1, 1, 1);
const ub = (b: Batch, mat: THREE.Material, m: THREE.Matrix4, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  b.add(UB, mat, m.clone().multiply(new THREE.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new THREE.Quaternion(), V(x1 - x0, y1 - y0, z1 - z0))));

export const dutchHouse = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, h: number, si: number, y = D0, force = false) => {
  const across = Math.abs(Math.sin(yaw)) > 0.5, hx = (across ? d : w) / 2 + 0.6, hz = (across ? w : d) / 2 + 0.6;
  if (!force && inTheWay(x - hx, x + hx, y, y + h + w * 0.55 + 1.2, z - hz, z + hz)) return;
  const st = STYLES[si % STYLES.length];
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const front = lam(`hf${si}_${w}_${h}`, () => ({ map: facadeHD(`hf${si}_${w}_${h}`, w, h, { ...st, door: true }) }));
  const side = lam(`hs${si}_${h}`, () => ({ map: facadeHD(`hs${si}_${h}`, 8, h, st) }));
  const wall = st.brick ? lam("brickWall", () => ({ map: rep(brick(), 2, 2) })) : lam("wall" + st.wall, () => ({ color: st.wall }));
  const hw = w / 2, hd = d / 2, rh = w * 0.44;
  // main box faces
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), front, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), side, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), side, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), side, m);
  // pitched roof along z (so front facade has the iconic Dutch stepped gable!)
  const rm = roofMat(st.roof);
  const o = 0.25, ru = (d + 0.2) / 4, rv = Math.hypot(hw + o, rh) / 4;
  b.add(quad(V(-hw - o, h - 0.15, -hd), V(-hw - o, h - 0.15, hd), V(0, h + rh, hd), V(0, h + rh, -hd), ru, rv), rm, m);
  b.add(quad(V(hw + o, h - 0.15, hd), V(hw + o, h - 0.15, -hd), V(0, h + rh, -hd), V(0, h + rh, hd), ru, rv), rm, m);
  b.add(tri(V(-hw, h, hd), V(hw, h, hd), V(0, h + rh, hd)), wall, m);
  b.add(tri(V(hw, h, -hd), V(-hw, h, -hd), V(0, h + rh, -hd)), wall, m);
  // iconic 4-tier Dutch stepped gable parapet on front facade (+z)
  const tm = trimM();
  for (let s = 0; s < 4; s++) {
    const sw = hw * (1 - s * 0.23);
    const sy0 = h + s * (rh / 3.8);
    const sy1 = sy0 + rh / 3.4;
    ub(b, wall, m, -sw, sw, sy0, sy1, hd - 0.1, hd + 0.18);
    ub(b, tm, m, -sw - 0.08, sw + 0.08, sy1, sy1 + 0.14, hd - 0.12, hd + 0.24);
  }
  // stone plinth, cornice, front door step + hood, chimney
  b.add(boxGeo(V(-hw - 0.08, -0.05, -hd - 0.08), V(hw + 0.08, 0.5, hd + 0.08), 2), plinthM(), m);
  ub(b, tm, m, -hw - 0.14, hw + 0.14, h - 0.32, h - 0.08, hd, hd + 0.2);
  ub(b, plinthM(), m, -0.95, 0.95, 0, 0.26, hd, hd + 0.65);
  ub(b, tm, m, -0.9, 0.9, 2.35, 2.52, hd, hd + 0.36);
  const cx = hw * 0.45 * (si % 2 ? 1 : -1);
  b.add(boxGeo(V(cx - 0.38, h + rh * 0.35, -hd * 0.3 - 0.38), V(cx + 0.38, h + rh + 1.0, -hd * 0.3 + 0.38), 2), lam("chim", () => ({ map: rep(brick(), 1, 1) })), m);
  ub(b, tm, m, cx - 0.48, cx + 0.48, h + rh + 1.0, h + rh + 1.15, -hd * 0.3 - 0.48, -hd * 0.3 + 0.48);
};

// ---------------- props: market stall, chair, lantern, boat, podium, court bench, bridge ----------------
const stallAwning = (col: string) => ctex("awn_" + col, 256, 256, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? col : "#faf5e8";
    g.fillRect(i * 32, 0, 32, 256);
  }
});

const addMarketStall = (b: Batch, x: number, z: number, yaw: number, col: string) => {
  if (inTheWay(x - 1.9, x + 1.9, D0, D0 + 3.0, z - 1.3, z + 1.3, true)) return;
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, D0, z);
  const wood = lam("stallWood", () => ({ map: beam() }));
  const awn = lam("awn_" + col, () => ({ map: stallAwning(col), side: THREE.DoubleSide }));
  // counter + 4 posts + sloped striped canopy
  b.add(boxGeo(V(-1.7, 0, -0.7), V(1.7, 0.92, 0.7), 2), wood, m);
  for (const px of [-1.62, 1.62]) for (const pz of [-0.62, 0.62]) {
    b.add(boxGeo(V(px - 0.06, 0, pz - 0.06), V(px + 0.06, pz > 0 ? 2.5 : 2.15, pz + 0.06)), wood, m);
  }
  b.add(quad(V(-1.85, 2.1, -0.95), V(1.85, 2.1, -0.95), V(1.85, 2.6, 0.95), V(-1.85, 2.6, 0.95), 2, 1), awn, m);
  // colorful tulip crates on the counter
  const beds = ["#d62e3a", "#f2c438", "#e87a38", "#faf5eb"];
  for (let k = 0; k < 3; k++) {
    const cx = -1.0 + k * 1.0;
    b.add(boxGeo(V(cx - 0.36, 0.92, -0.32), V(cx + 0.36, 1.16, 0.32)), wood, m);
    b.add(boxGeo(V(cx - 0.32, 1.16, -0.28), V(cx + 0.32, 1.26, 0.28)), lam("tulipBed_" + k, () => ({ color: beds[k % beds.length] })), m);
  }
};

export const addChair = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  const wood = lam("chairWood", () => ({ map: beam() }));
  const seat = lam("chairSeat", () => ({ color: "#c47d44" }));
  // 4 legs
  for (const sx of [-0.24, 0.24]) for (const sz of [-0.24, 0.24]) {
    b.add(boxGeo(V(sx - 0.04, 0, sz - 0.04), V(sx + 0.04, 0.56, sz + 0.04)), wood, m);
  }
  // seat
  b.add(boxGeo(V(-0.3, 0.54, -0.3), V(0.3, 0.62, 0.3)), seat, m);
  // backrest posts + 2 slats (back at local -z, facing +z)
  for (const sx of [-0.24, 0.24]) b.add(boxGeo(V(sx - 0.04, 0.58, -0.28), V(sx + 0.04, 1.24, -0.2)), wood, m);
  b.add(boxGeo(V(-0.24, 0.84, -0.26), V(0.24, 0.98, -0.21)), seat, m);
  b.add(boxGeo(V(-0.26, 1.08, -0.27), V(0.26, 1.24, -0.2)), seat, m);
};

const addLantern = (b: Batch, x: number, z: number) => {
  if (inTheWay(x - 0.3, x + 0.3, D0, D0 + 3.2, z - 0.3, z + 0.3, true)) return;
  const iron = lam("lanternIron", () => ({ color: "#383d4a" }));
  const glass = lam("lanternGlass", () => ({ color: "#ffe9a8" }));
  b.add(new THREE.CylinderGeometry(0.055, 0.09, 2.75, 8).translate(x, D0 + 1.375, z), iron);
  b.add(boxGeo(V(x - 0.18, D0 + 2.75, z - 0.18), V(x + 0.18, D0 + 3.12, z + 0.18)), glass);
  b.add(new THREE.ConeGeometry(0.28, 0.24, 4).rotateY(Math.PI / 4).translate(x, D0 + 3.24, z), iron);
};

const addBoat = (b: Batch, x: number, z: number, yaw: number) => {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0.05, z);
  const hull = lam("boatHull", () => ({ color: "#6b4228" }));
  const deck = lam("boatDeck", () => ({ map: planksHD() }));
  const cargo = lam("boatTulips", () => ({ color: "#d6323e" }));
  b.add(boxGeo(V(-2.2, 0, -0.85), V(2.2, 0.55, 0.85), 2), hull, m);
  b.add(boxGeo(V(-2.0, 0.45, -0.75), V(2.0, 0.58, 0.75), 2), deck, m);
  b.add(boxGeo(V(-1.1, 0.58, -0.5), V(1.1, 0.85, 0.5)), cargo, m);
};

/** arched Dutch brick canal bridge spanning z = -18..18 at x = 0 */
const addCanalBridge = (b: Batch) => {
  const wall = lam("bridgeBrick", () => ({ map: rep(brick(), 2, 1) }));
  const cope = lam("bridgeCope", () => ({ map: stoneHD("copeHD") }));
  const cob = lam("bridgeCob", () => ({ map: stoneHD("wallHD") }));
  const segs = 24;
  const archY = (z: number) => D0 + 1.75 * Math.cos((Math.PI * z) / 36) ** 1.4;
  for (let i = 0; i < segs; i++) {
    const z0 = -18 + (36 * i) / segs, z1 = -18 + (36 * (i + 1)) / segs;
    const y0 = archY(z0), y1 = archY(z1);
    // roadway top
    b.add(quad(V(-3.4, y0, z0), V(-3.4, y1, z1), V(3.4, y1, z1), V(3.4, y0, z0), 1, 2), cob);
    // side masonry down to arch opening
    const u0 = Math.max(0.2, y0 - 1.35 * Math.cos((Math.PI * z0) / 36));
    const u1 = Math.max(0.2, y1 - 1.35 * Math.cos((Math.PI * z1) / 36));
    b.add(quad(V(-3.4, u0, z0), V(-3.4, u1, z1), V(-3.4, y1, z1), V(-3.4, y0, z0), 1, 1), wall);
    b.add(quad(V(3.4, u1, z1), V(3.4, u0, z0), V(3.4, y0, z0), V(3.4, y1, z1), 1, 1), wall);
    // low brick parapets
    for (const sx of [-3.35, 3.35]) {
      const ym = (y0 + y1) / 2;
      b.add(boxGeo(V(sx - 0.22, ym - 0.05, z0), V(sx + 0.22, ym + 0.85, z1), 2), wall);
      b.add(boxGeo(V(sx - 0.27, ym + 0.85, z0), V(sx + 0.27, ym + 0.96, z1), 2), cope);
    }
  }
};

/** 17th-century Dutch flag (Prinsenvlag orange-white-blue) */
export const dutchFlagTex = () => ctex("dutchFlag", 256, 160, (g) => {
  g.fillStyle = "#e06a24"; g.fillRect(0, 0, 256, 54);
  g.fillStyle = "#f7f4ec"; g.fillRect(0, 54, 256, 52);
  g.fillStyle = "#2b5ea8"; g.fillRect(0, 106, 256, 54);
});

// ---------------- town assembly ----------------
const inCourtyard = (x: number, z: number) => x > 44 && x < 84 && z < -36 && z > -76;

export const buildTown = (root: THREE.Object3D, rays: Ray[] = []) => {
  const b = new Batch();
  const r = rng(1637);
  sight = rays;
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];

  addCanalBridge(b);

  // Grand Canal Mansion directly behind the balance scale (x = 0, z = 25, facing -z across the canal)
  dutchHouse(b, 0, 26, Math.PI, 10.5, 9.5, 11.4, 0, D0, true);

  // North bank canal houses (facing -z toward the canal)
  for (const sx of [-1, 1]) {
    let x = 6.2;
    while (x < 105) {
      const w = pick([6.2, 7.2, 8.2]), h = pick([8.4, 9.8, 11.2]);
      dutchHouse(b, sx * (x + w / 2), 26, Math.PI, w, 9, h, Math.floor(r() * 8));
      x += w + (r() < 0.2 ? 1.8 : 0.2);
    }
  }
  // North bank second row
  for (const zf of [44, 62]) for (const sx of [-1, 1]) {
    let x = 10;
    while (x < 100) {
      const w = pick([7, 8.5]), h = pick([8.4, 9.8, 11.2]);
      const cx = sx * (x + w / 2);
      if (!(cx < -26 && cx > -48 && zf < 52)) dutchHouse(b, cx, zf, Math.PI, w, 8.5, h, Math.floor(r() * 8));
      x += w + 1.2 + r() * 2.5;
    }
  }

  // South bank backdrop houses behind Market Square (z = -56..-90, facing +z toward the square & canal)
  for (const zf of [-58, -78]) {
    let x = -90;
    while (x < 95) {
      const w = pick([6.8, 8.0]), h = pick([8.4, 9.8, 11.2]);
      const cx = x + w / 2;
      if (!inCourtyard(cx, zf)) dutchHouse(b, cx, zf, 0, w, 8.5, h, Math.floor(r() * 8));
      x += w + (r() < 0.25 ? 2.2 : 0.3);
    }
  }
  // Flanking houses framing the Musical Chairs Courtyard (around PARK = 64, D0, -56)
  for (const [cx, cz, yaw, si] of [
    [64, -36, Math.PI, 2], [54, -37, Math.PI, 0], [74, -37, Math.PI, 1],
    [45, -56, Math.PI / 2, 4], [83, -56, -Math.PI / 2, 5],
  ] as const) {
    dutchHouse(b, cx, cz, yaw, 7.6, 8, 9.2, si);
  }

  // Dutch Windmill tower on North bank at (-36, D0, 44) (sails animated in world.ts)
  const wmTower = lam("wmTower", () => ({ map: rep(brick(), 3, 4) }));
  const wmCap = lam("wmCap", () => ({ color: "#4e5768" }));
  const wmWood = lam("wmWood", () => ({ map: beam() }));
  b.add(new THREE.CylinderGeometry(2.6, 4.1, 14.5, 10).translate(-36, D0 + 7.25, 44), wmTower);
  b.add(new THREE.ConeGeometry(3.1, 3.2, 10).translate(-36, D0 + 16.0, 44), wmCap);
  b.add(new THREE.CylinderGeometry(4.5, 4.5, 0.35, 12).translate(-36, D0 + 5.2, 44), wmWood);

  // Market stalls on the South Quay
  addMarketStall(b, -12, -22.5, 0, "#d43b3b");
  addMarketStall(b, -17.5, -22.5, 0.08, "#2f7a48");
  addMarketStall(b, 11.5, -22.5, -0.05, "#3b6eb5");
  addMarketStall(b, 17.5, -22.5, 0.05, "#d43b3b");

  // Winter Bulb Planter Box (Shot 5a: cutaway front showing buried bulbs!)
  const pWood = lam("planterWood", () => ({ map: beam() }));
  const dirt = lam("planterDirt", () => ({ color: "#5c422c" }));
  const bulbM = lam("buriedBulb", () => ({ color: "#d49854" }));
  const sproutM = lam("buriedSprout", () => ({ color: "#5cb83c" }));
  const px = -4.2, pz = -34.2;
  b.add(boxGeo(V(px - 1.5, D0, pz - 0.55), V(px + 1.5, D0 + 0.85, pz + 0.55), 2), pWood);
  b.add(boxGeo(V(px - 1.38, D0 + 0.1, pz - 0.58), V(px + 1.38, D0 + 0.78, pz - 0.48)), dirt);
  for (const dx of [-0.85, -0.28, 0.28, 0.85]) {
    b.add(new THREE.SphereGeometry(0.14, 12, 10).scale(1, 1.15, 0.6).translate(px + dx, D0 + 0.38, pz - 0.57), bulbM);
    b.add(new THREE.ConeGeometry(0.05, 0.14, 8).translate(px + dx, D0 + 0.56, pz - 0.57), sproutM);
  }

  // Haarlem Auction Podium (AUCTION_AT = -26, D0, -31)
  const podWood = lam("podWood", () => ({ map: beam() }));
  const podTrim = lam("podTrim", () => ({ color: "#d9b04a" }));
  b.add(boxGeo(V(AUCTION_AT[0] - 2.2, D0, AUCTION_AT[2] - 1.3), V(AUCTION_AT[0] + 2.2, D0 + 0.55, AUCTION_AT[2] + 1.3), 2), podWood);
  b.add(boxGeo(V(AUCTION_AT[0] - 0.75, D0 + 0.55, AUCTION_AT[2] - 0.95), V(AUCTION_AT[0] + 0.75, D0 + 1.62, AUCTION_AT[2] - 0.25), 2), podWood);
  b.add(boxGeo(V(AUCTION_AT[0] - 0.85, D0 + 1.62, AUCTION_AT[2] - 1.05), V(AUCTION_AT[0] + 0.85, D0 + 1.72, AUCTION_AT[2] - 0.2)), podTrim);

  // Magistrate Court Bench (COURT_AT = 26, D0, -33)
  const courtStone = lam("courtStone", () => ({ map: stoneHD("copeHD") }));
  const redCloth = lam("courtCloth", () => ({ color: "#a82c34" }));
  b.add(boxGeo(V(COURT_AT[0] - 2.8, D0, COURT_AT[2] - 1.4), V(COURT_AT[0] + 2.8, D0 + 0.45, COURT_AT[2] + 1.4), 2), courtStone);
  b.add(boxGeo(V(COURT_AT[0] - 1.6, D0 + 0.45, COURT_AT[2] - 1.0), V(COURT_AT[0] + 1.6, D0 + 1.45, COURT_AT[2] - 0.2), 2), podWood);
  b.add(boxGeo(V(COURT_AT[0] - 1.4, D0 + 0.65, COURT_AT[2] - 1.04), V(COURT_AT[0] + 1.4, D0 + 1.42, COURT_AT[2] - 0.98)), redCloth);

  // 3 Wooden Musical Chairs in a circle at PARK (64, D0, -56), facing outward!
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const cr = 1.45;
    addChair(b, PARK[0] + Math.sin(a) * cr, D0, PARK[2] + Math.cos(a) * cr, a);
  }

  // Canal boats & street lanterns
  addBoat(b, -18, 6, 0.08);
  addBoat(b, 22, -7, -0.1);
  addBoat(b, -42, -5, 0.04);
  for (const bank of [-1, 1]) {
    for (let x = -72; x <= 72; x += 14) {
      if (Math.abs(x) > 5) addLantern(b, x, bank * 19.2);
    }
  }

  // Rolling green hills on the distant horizon
  const hill = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];
  ([[-320, 220, 180, 42, 110], [160, 320, 220, 48, 120], [420, 120, 170, 38, 110],
    [-400, -140, 190, 40, 130], [-60, -340, 240, 46, 130], [320, -290, 200, 44, 120]] as const)
    .forEach(([x, z, sx, sy, sz], i) => b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, D0 - 2, z), new THREE.Quaternion(), V(sx, sy, sz))));

  // Canal-side trees, courtyard trees, and hedges
  for (const bank of [-1, 1]) {
    for (let x = -92; x <= 92; x += 19) {
      if (Math.abs(x) > 9 && !(bank < 0 && Math.abs(x + 26) < 9) && !(bank < 0 && Math.abs(x - 26) < 9)) {
        addVeg(b, pick(["round", "fat", "tall"]), x + r() * 3, D0, bank * 20.6, 6.2 + r() * 2.2, x * 17 + bank * 31, 0);
      }
    }
  }
  // Courtyard trees & hedges around PARK
  for (const [k, tx, tz, th] of [
    ["round", 52, -45, 7.5], ["fat", 76, -45, 7.2], ["round", 51, -67, 8.0],
    ["tall", 77, -67, 8.5], ["fat", 64, -71, 8.2],
  ] as const) {
    addVeg(b, k, tx, D0, tz, th, tx * 13 + tz * 7, 0);
  }
  for (let x = 50; x <= 78; x += 3.4) addVeg(b, "hedge", x, D0, -42, 1.35, x * 29, 0);
  // Distant valley trees
  for (let i = 0; i < 65; i++) {
    const a = r() * Math.PI * 2, dist = 115 + r() * 140;
    addVeg(b, pick(["round", "fat", "tall"]), Math.cos(a) * dist * 1.2, D0, Math.sin(a) * dist, 9 + r() * 5, i * 97 + 13, 1);
  }

  b.build(root);
  sight = [];
};
