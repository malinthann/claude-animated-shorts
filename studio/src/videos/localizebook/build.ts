// Modern 2026 Phnom Penh Commercial Street, Boutique Shophouse, Warehouse/Office Backroom,
// Golden-Hour Highway Analogy Road, and Clean 2026 LocalizeBook Showcase Plaza — 100% procedural Three.js.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { beam, rng, ctex, stoneHD } from "./paint";
import { twoTone } from "./shade";

export const D0 = 0.0;
export const SHOP_AT: [number, number, number] = [0, D0, 12];
export const BACKROOM_AT: [number, number, number] = [-30, D0, -26];
export const ROAD_AT: [number, number, number] = [62, D0, -52];
export const SHOWCASE_AT: [number, number, number] = [28, D0, -26];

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

// ---------------- modern 2026 textures ----------------
const asphaltTex = () => ctex("asphalt26", 1024, 1024, (g, r) => {
  g.fillStyle = "#5a6070"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 600; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(25,30,40,0.08)";
    g.fillRect(r() * 1024, r() * 1024, 4 + r() * 8, 4 + r() * 8);
  }
});

const sidewalkTex = () => ctex("sidewalk26", 512, 512, (g, r) => {
  g.fillStyle = "#ddd5c7"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(110,100,90,0.35)"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  for (let i = 0; i < 120; i++) {
    g.fillStyle = r() > 0.5 ? "rgba(255,252,245,0.22)" : "rgba(120,105,90,0.12)";
    g.fillRect(r() * 512, r() * 512, 6, 6);
  }
});

const modernFacadeTex = (key: string, wall: string, accent: string, floors: number, shop = false) =>
  ctex("modfac_" + key, 512, Math.max(512, floors * 180), (g) => {
    const W = 512, H = Math.max(512, floors * 180);
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    // crisp modern floor bands
    const fh = H / floors;
    for (let fl = 0; fl < floors; fl++) {
      const yTop = H - (fl + 1) * fh;
      g.fillStyle = accent; g.fillRect(0, yTop, W, 12);
      if (fl === 0 && shop) {
        // wide modern glass shopfront window + entrance door
        g.fillStyle = "#2b394d"; g.fillRect(28, yTop + 26, W - 56, fh - 34);
        const gl = g.createLinearGradient(0, yTop + 34, 0, H - 10);
        gl.addColorStop(0, "#8ad6f5"); gl.addColorStop(1, "#4e94cf");
        g.fillStyle = gl; g.fillRect(38, yTop + 36, W - 76, fh - 46);
        // diagonal glass shine
        g.fillStyle = "rgba(255,255,255,0.45)";
        g.beginPath(); g.moveTo(65, H - 20); g.lineTo(155, yTop + 40); g.lineTo(190, yTop + 40); g.lineTo(100, H - 20); g.fill();
        g.fillStyle = "#ffffff"; g.fillRect(W / 2 - 4, yTop + 36, 8, fh - 46);
      } else {
        // modern wide aluminum-framed windows
        for (const cx of [130, 382]) {
          g.fillStyle = "#f4f2ec"; g.fillRect(cx - 84, yTop + 34, 168, fh - 68);
          const gl = g.createLinearGradient(0, yTop + 42, 0, yTop + fh - 42);
          gl.addColorStop(0, "#82b6eb"); gl.addColorStop(1, "#4a6cb0");
          g.fillStyle = gl; g.fillRect(cx - 76, yTop + 42, 152, fh - 84);
          g.fillStyle = "rgba(255,255,255,0.4)";
          g.beginPath(); g.moveTo(cx - 60, yTop + fh - 46); g.lineTo(cx - 10, yTop + 46); g.lineTo(cx + 12, yTop + 46); g.lineTo(cx - 38, yTop + fh - 46); g.fill();
          g.fillStyle = "#f4f2ec"; g.fillRect(cx - 3, yTop + 42, 6, fh - 84);
        }
      }
    }
  });

const glassTowerTex = (tint: string) => ctex("glass_" + tint, 512, 1024, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, tint); gr.addColorStop(1, "#4b74a8");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 1024);
  for (let r = 0; r < 16; r++) {
    g.fillStyle = r % 3 === 0 ? "rgba(255,255,255,0.22)" : "rgba(30,50,80,0.18)";
    g.fillRect(0, r * 64 + 6, 512, 52);
    g.fillStyle = "#e4ebf5"; g.fillRect(0, r * 64, 512, 6);
  }
  for (let c = 0; c <= 4; c++) { g.fillStyle = "#dce4f0"; g.fillRect(c * 128 - 3, 0, 6, 1024); }
});

const awningTex = (col: string) => ctex("awn26_" + col, 256, 256, (g) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 === 0 ? col : "#faf7f0"; g.fillRect(i * 32, 0, 32, 256); }
});

// ---------------- cartoon trees ----------------
const LEAF = ["#54a842", "#47993c", "#66b54b"];
const leafMat = (i: number) => lam("lbLeaf" + i, () => ({ color: LEAF[i % LEAF.length] }));
const barkMat = () => lam("lbBark", () => ({ color: "#8c5c3c" }));
const lobeGeo = new THREE.SphereGeometry(1, 16, 12);
const trunkGeo = new THREE.CylinderGeometry(0.55, 1, 1, 10, 1, true).translate(0, 0.5, 0);

const addTree = (b: Batch, x: number, y: number, z: number, h: number, seed: number, cull = true) => {
  const rad = 0.42 * h;
  if (cull && inTheWay(x - rad, x + rad, y, y + h, z - rad, z + rad, true)) return;
  const r = rng(Math.abs(Math.floor(seed)) % 100000 + 11);
  const lf = leafMat(Math.floor(r() * 3));
  b.add(trunkGeo, barkMat(), new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(0.055 * h, 0.46 * h, 0.055 * h)));
  const cy = 0.64 * h;
  b.add(lobeGeo, lf, new THREE.Matrix4().compose(V(x, y + cy, z), new THREE.Quaternion(), V(0.28 * h, 0.25 * h, 0.28 * h)));
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + r() * 0.5;
    b.add(lobeGeo, lf, new THREE.Matrix4().compose(V(x + Math.cos(a) * 0.19 * h, y + cy - 0.05 * h, z + Math.sin(a) * 0.19 * h), new THREE.Quaternion(), V(0.2 * h, 0.18 * h, 0.2 * h)));
  }
};

export const makeFgProp = (kind: "plant" | "box" | "cone", s = 1): THREE.Object3D => {
  const grp = new THREE.Group();
  const b = new Batch();
  if (kind === "plant") {
    b.add(new THREE.CylinderGeometry(0.28 * s, 0.22 * s, 0.42 * s, 14).translate(0, 0.21 * s, 0), lam("fgPot", () => ({ color: "#e0dcd2" })));
    b.add(lobeGeo, leafMat(0), new THREE.Matrix4().compose(V(0, 0.65 * s, 0), new THREE.Quaternion(), V(0.36 * s, 0.34 * s, 0.36 * s)));
  } else if (kind === "box") {
    b.add(boxGeo(V(-0.38 * s, 0, -0.38 * s), V(0.38 * s, 0.65 * s, 0.38 * s)), lam("fgBox", () => ({ color: "#cf985c" })));
  } else {
    b.add(new THREE.ConeGeometry(0.24 * s, 0.72 * s, 12).translate(0, 0.36 * s, 0), lam("fgCone", () => ({ color: "#f26422" })));
    b.add(boxGeo(V(-0.28 * s, 0, -0.28 * s), V(0.28 * s, 0.08 * s, 0.28 * s)), lam("fgConeBase", () => ({ color: "#2d323e" })));
  }
  b.build(grp, false);
  grp.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = true; } });
  return grp;
};

// ---------------- modern shophouse & skyline tower ----------------
const SHOPS = [
  { wall: "#f2e7d0", accent: "#1c7c7d", awn: "#1c7c7d" },
  { wall: "#e8cfa6", accent: "#c46244", awn: "#c83b3b" },
  { wall: "#e2e9f2", accent: "#2b6cb0", awn: "#2b6cb0" },
  { wall: "#f0dcc0", accent: "#d9822b", awn: "#d9822b" },
  { wall: "#dce8df", accent: "#2f855a", awn: "#2f855a" },
];

const addShophouse = (b: Batch, x: number, z: number, yaw: number, w: number, d: number, floors: number, si: number, force = false) => {
  const h = floors * 3.2;
  const across = Math.abs(Math.sin(yaw)) > 0.5, hx = (across ? d : w) / 2 + 0.5, hz = (across ? w : d) / 2 + 0.5;
  if (!force && inTheWay(x - hx, x + hx, D0, h + 1.0, z - hz, z + hz)) return;
  const st = SHOPS[si % SHOPS.length];
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, D0, z);
  const fMat = lam(`shf_${si}_${floors}`, () => ({ map: modernFacadeTex(`shf_${si}_${floors}`, st.wall, st.accent, floors, true) }));
  const sMat = lam(`shs_${si}`, () => ({ color: st.wall }));
  const tMat = lam(`sht_${si}`, () => ({ color: st.accent }));
  const hw = w / 2, hd = d / 2;
  b.add(quad(V(-hw, 0, hd), V(hw, 0, hd), V(hw, h, hd), V(-hw, h, hd)), fMat, m);
  b.add(quad(V(hw, 0, -hd), V(-hw, 0, -hd), V(-hw, h, -hd), V(hw, h, -hd)), sMat, m);
  b.add(quad(V(-hw, 0, -hd), V(-hw, 0, hd), V(-hw, h, hd), V(-hw, h, -hd)), sMat, m);
  b.add(quad(V(hw, 0, hd), V(hw, 0, -hd), V(hw, h, -hd), V(hw, h, hd)), sMat, m);
  b.add(quad(V(-hw, h, hd), V(hw, h, hd), V(hw, h, -hd), V(-hw, h, -hd)), sMat, m);
  // modern rooftop parapet + balcony ledge + striped shopfront awning
  b.add(boxGeo(V(-hw - 0.15, h - 0.1, -hd - 0.15), V(hw + 0.15, h + 0.55, hd + 0.15)), tMat, m);
  b.add(boxGeo(V(-hw - 0.12, 3.1, hd), V(hw + 0.12, 3.32, hd + 0.45)), lam("ledgeW", () => ({ color: "#f6f2e8" })), m);
  b.add(quad(V(-hw + 0.25, 2.55, hd + 1.15), V(hw - 0.25, 2.55, hd + 1.15), V(hw - 0.25, 3.1, hd + 0.02), V(-hw + 0.25, 3.1, hd + 0.02), 2, 1),
    lam("awn_" + st.awn, () => ({ map: awningTex(st.awn), side: THREE.DoubleSide })), m);
};

const addSkyscraper = (b: Batch, x: number, z: number, w: number, d: number, h: number, tint: string) => {
  if (inTheWay(x - w / 2, x + w / 2, D0, h, z - d / 2, z + d / 2)) return;
  const gMat = lam("tower_" + tint, () => ({ map: glassTowerTex(tint) }));
  const cap = lam("towerCap", () => ({ color: "#e2e8f0" }));
  b.add(boxGeo(V(x - w / 2, D0, z - d / 2), V(x + w / 2, h, z + d / 2), 0), gMat);
  b.add(boxGeo(V(x - w / 2 - 0.2, h, z - d / 2 - 0.2), V(x + w / 2 + 0.2, h + 0.8, z + d / 2 + 0.2)), cap);
};

const addScooter = (b: Batch, x: number, z: number, yaw: number, col: string) => {
  if (inTheWay(x - 0.8, x + 0.8, D0, 1.3, z - 0.8, z + 0.8, true)) return;
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, D0, z);
  const body = lam("scoot_" + col, () => ({ color: col }));
  const wheel = lam("scootWheel", () => ({ color: "#2d323e" }));
  const seat = lam("scootSeat", () => ({ color: "#4a382c" }));
  b.add(boxGeo(V(-0.24, 0.28, -0.68), V(0.24, 0.72, 0.62)), body, m);
  b.add(boxGeo(V(-0.2, 0.72, -0.58), V(0.2, 0.88, 0.05)), seat, m);
  b.add(boxGeo(V(-0.22, 0.72, 0.42), V(0.22, 1.15, 0.62)), body, m);
  for (const wz of [-0.52, 0.52]) {
    const w = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12).rotateZ(Math.PI / 2).translate(0, 0.24, wz);
    b.add(w, wheel, m);
  }
};

const addStreetLamp = (b: Batch, x: number, z: number) => {
  if (inTheWay(x - 0.3, x + 0.3, D0, 4.5, z - 0.3, z + 0.3, true)) return;
  const pole = lam("lampPole26", () => ({ color: "#3d4656" }));
  const bulb = lam("lampHead26", () => ({ color: "#fff3c4" }));
  b.add(new THREE.CylinderGeometry(0.06, 0.09, 4.1, 8).translate(x, 2.05, z), pole);
  b.add(boxGeo(V(x - 0.16, 4.05, z - 0.16), V(x + 0.16, 4.22, z + 0.52)), pole);
  b.add(boxGeo(V(x - 0.12, 3.96, z + 0.2), V(x + 0.12, 4.06, z + 0.48)), bulb);
};

export const buildModernCity = (root: THREE.Object3D, rays: Ray[] = []) => {
  const b = new Batch();
  const r = rng(2026);
  sight = rays;

  // Ground: green parklands + wide modern city avenue + sidewalks + crosswalks
  const asphalt = lam("asphalt26", () => ({ map: asphaltTex() }));
  const walk = lam("sidewalk26", () => ({ map: sidewalkTex() }));
  const stripeW = lam("stripeW", () => ({ color: "#f6f2e8" }));
  const stripeY = lam("stripeY", () => ({ color: "#f4c438" }));
  const grass = lam("cityGrass", () => ({ color: "#6db34a" }));
  const tileFloor = lam("officeFloor", () => ({ map: stoneHD("copeHD") }));

  b.add(quad(V(-500, -0.02, 500), V(500, -0.02, 500), V(500, -0.02, -500), V(-500, -0.02, -500), 120, 120), grass);
  // Main commercial boulevard (z = -12..10)
  b.add(quad(V(-140, 0.0, 10), V(140, 0.0, 10), V(140, 0.0, -12), V(-140, 0.0, -12), 28, 3), asphalt);
  // Sidewalks on North (z = 10..20) and South (z = -38..-12)
  b.add(quad(V(-140, 0.06, 20), V(140, 0.06, 20), V(140, 0.06, 10), V(-140, 0.06, 10), 40, 3), walk);
  b.add(quad(V(-140, 0.06, -12), V(140, 0.06, -12), V(140, 0.06, -40), V(-140, 0.06, -40), 40, 8), walk);
  // Painted crosswalk in front of the Hero Shop
  for (let k = -4; k <= 4; k++) {
    b.add(quad(V(k * 1.1 - 0.35, 0.02, 8.2), V(k * 1.1 + 0.35, 0.02, 8.2), V(k * 1.1 + 0.35, 0.02, -10.2), V(k * 1.1 - 0.35, 0.02, -10.2)), stripeW);
  }
  // Dashed yellow centerline along avenue
  for (let x = -110; x <= 110; x += 8) {
    if (Math.abs(x) < 6) continue;
    b.add(quad(V(x - 2, 0.02, -0.8), V(x + 2, 0.02, -0.8), V(x + 2, 0.02, -1.2), V(x - 2, 0.02, -1.2)), stripeY);
  }

  // Hero Modern Shop on North sidewalk (x = 0, z = 15, facing -z toward boulevard!)
  addShophouse(b, 0, 15.5, Math.PI, 8.2, 8.5, 3, 0, true);
  // Neighboring shophouses along North avenue
  for (const [cx, si, fl] of [[-9.2, 1, 3], [-18.2, 2, 4], [-27.5, 3, 3], [9.2, 4, 3], [18.2, 1, 4], [27.5, 2, 3], [37, 3, 3], [-37, 4, 3]] as const) {
    addShophouse(b, cx, 15.5, Math.PI, 8.0, 8.5, fl, si);
  }
  // Modern 2026 Phnom Penh glass skyscrapers rising behind the shophouses!
  for (const [tx, tz, tw, td, th, tint] of [
    [-26, 36, 13, 12, 36, "#7ab6e8"], [-6, 40, 15, 13, 46, "#6aa4de"], [16, 38, 14, 12, 40, "#84c0eb"],
    [38, 42, 16, 14, 52, "#6d9ed8"], [-48, 42, 14, 13, 34, "#7fb2e3"], [56, 36, 12, 12, 32, "#7aaae0"],
  ] as const) {
    addSkyscraper(b, tx, tz, tw, td, th, tint);
  }

  // Hero Shop Checkout Counter & Display Boxes outside/front (x = 0, z = 10.6)
  const wood = lam("shopWood", () => ({ map: beam() }));
  const boxM = lam("stockBox", () => ({ color: "#cf985c" }));
  b.add(boxGeo(V(-2.2, 0.06, 10.1), V(2.2, 1.05, 11.1), 2), wood);
  // Parked modern scooters along the street
  addScooter(b, -6.2, 9.2, 0.25, "#e05a4e");
  addScooter(b, 6.4, 9.2, -0.3, "#3b82c4");
  addScooter(b, -12.5, 9.2, 0.1, "#f2b838");
  for (let x = -48; x <= 48; x += 14) {
    if (Math.abs(x) > 5) addStreetLamp(b, x, 10.3);
  }

  // ---- Set 2: Backroom Warehouse & Midnight Desk (BACKROOM_AT = -30, 0, -26) ----
  const bx = BACKROOM_AT[0], bz = BACKROOM_AT[2];
  b.add(quad(V(bx - 8, 0.08, bz + 6), V(bx + 8, 0.08, bz + 6), V(bx + 8, 0.08, bz - 6), V(bx - 8, 0.08, bz - 6), 8, 6), tileFloor);
  // Warehouse back wall & shelving racks
  const wallB = lam("backWall", () => ({ color: "#e6dfd2" }));
  b.add(boxGeo(V(bx - 7.5, 0, bz + 4.8), V(bx + 7.5, 4.4, bz + 5.2)), wallB);
  const rackIron = lam("rackIron", () => ({ color: "#4a5366" }));
  for (const rx of [bx - 4.4, bx + 4.4]) {
    for (const px of [-1.4, 1.4]) for (const pz of [-0.45, 0.45])
      b.add(boxGeo(V(rx + px - 0.06, 0.08, bz + 3.6 + pz - 0.06), V(rx + px + 0.06, 3.2, bz + 3.6 + pz + 0.06)), rackIron);
    for (const sy of [0.85, 1.75, 2.65])
      b.add(boxGeo(V(rx - 1.45, sy, bz + 3.12), V(rx + 1.45, sy + 0.08, bz + 4.08)), wood);
  }
  // Scattered stock boxes on shelves (with visible gaps for missing stock!)
  for (const [ox, oy, oz] of [[-5.1, 0.93, 3.5], [-3.8, 0.93, 3.5], [-4.8, 1.83, 3.5], [3.7, 0.93, 3.5], [4.9, 1.83, 3.5], [3.9, 2.73, 3.5]] as const) {
    b.add(boxGeo(V(bx + ox - 0.42, oy, bz + oz - 0.36), V(bx + ox + 0.42, oy + 0.65, bz + oz + 0.36)), boxM);
  }
  // Messy office desk + glowing monitor (offset right so Owner stands clearly visible!) + 3D paper stacks!
  b.add(boxGeo(V(bx - 2.1, 0.08, bz - 0.6), V(bx + 2.1, 0.92, bz + 0.6), 2), wood);
  const monitorFrame = lam("monFrame", () => ({ color: "#262c38" }));
  const monitorScreen = lam("monScreen", () => ({ color: "#c2f0d2" }));
  b.add(boxGeo(V(bx + 0.45, 1.08, bz + 0.05), V(bx + 1.38, 1.72, bz + 0.18)), monitorFrame);
  b.add(boxGeo(V(bx + 0.52, 1.14, bz + 0.03), V(bx + 1.31, 1.66, bz + 0.07)), monitorScreen);
  b.add(boxGeo(V(bx + 0.82, 0.92, bz + 0.08), V(bx + 1.02, 1.12, bz + 0.18)), monitorFrame);
  // Literal mountains of paper receipts & red notebooks piled on desk edges and floor!
  const paperM = lam("paperStack", () => ({ color: "#faf5e6" }));
  const ledgerM = lam("ledgerRed", () => ({ color: "#c83b3b" }));
  for (const [px, py, pz, pw, ph] of [
    [-1.65, 0.92, -0.1, 0.56, 0.78], [-1.35, 0.92, 0.25, 0.5, 0.95], [1.72, 0.92, -0.08, 0.56, 0.85],
    [-2.55, 0.08, 0.2, 0.85, 1.35], [2.55, 0.08, 0.1, 0.9, 1.2],
  ] as const) {
    b.add(boxGeo(V(bx + px - pw / 2, py, bz + pz - pw / 2), V(bx + px + pw / 2, py + ph, bz + pz + pw / 2)), paperM);
  }
  b.add(boxGeo(V(bx - 0.55, 0.92, -0.42), V(bx + 0.15, 1.08, -0.05)), ledgerM);

  // ---- Set 3: Golden-Hour Highway Analogy Road (ROAD_AT = 62, 0, -52) ----
  const rx = ROAD_AT[0], rz = ROAD_AT[2];
  b.add(quad(V(rx - 14, 0.02, rz + 30), V(rx + 60, 0.02, rz + 30), V(rx + 60, 0.02, rz - 30), V(rx - 14, 0.02, rz - 30), 12, 10), grass);
  // Straight highway running along +x through ROAD_AT
  b.add(quad(V(rx - 22, 0.06, rz + 4.8), V(rx + 56, 0.06, rz + 4.8), V(rx + 56, 0.06, rz - 4.8), V(rx - 22, 0.06, rz - 4.8), 16, 2), asphalt);
  for (let x = rx - 18; x <= rx + 52; x += 6.5) {
    b.add(quad(V(x - 1.6, 0.08, rz + 0.16), V(x + 1.6, 0.08, rz + 0.16), V(x + 1.6, 0.08, rz - 0.16), V(x - 1.6, 0.08, rz - 0.16)), stripeY);
  }
  // Guardrails & hazard cones ahead of the car!
  const railM = lam("guardRail", () => ({ color: "#cfd6e0" }));
  for (const sz of [-5.2, 5.2]) {
    b.add(boxGeo(V(rx - 20, 0.55, rz + sz - 0.08), V(rx + 52, 0.85, rz + sz + 0.08)), railM);
  }
  const coneM = lam("roadCone", () => ({ color: "#f26422" }));
  for (const [cx, cz] of [[rx + 12, rz - 1.8], [rx + 13.4, rz + 0.4], [rx + 14.8, rz + 2.2]] as const) {
    b.add(new THREE.ConeGeometry(0.32, 0.92, 12).translate(cx, 0.48, cz), coneM);
  }
  for (const tx of [rx - 8, rx + 8, rx + 24, rx + 40]) {
    addTree(b, tx, 0, rz + 9.5, 6.8, tx * 13);
    addTree(b, tx + 4, 0, rz - 10.5, 7.2, tx * 19 + 5);
  }

  // ---- Set 4: Clean 2026 LocalizeBook Showcase Terrace (SHOWCASE_AT = 28, 0, -26) ----
  const sx = SHOWCASE_AT[0], sz = SHOWCASE_AT[2];
  b.add(quad(V(sx - 7.5, 0.08, sz + 5.5), V(sx + 7.5, 0.08, sz + 5.5), V(sx + 7.5, 0.08, sz - 5.5), V(sx - 7.5, 0.08, sz - 5.5), 8, 6), tileFloor);
  // Crisp minimalist white desk + sleek laptop + tidy color-coded teal/emerald inventory boxes
  b.add(boxGeo(V(sx - 1.8, 0.08, sz - 0.5), V(sx + 1.8, 0.92, sz + 0.5)), lam("cleanDesk", () => ({ color: "#f7f5f0" })));
  const tidyBox = lam("tidyBox", () => ({ color: "#10b981" }));
  const tidyBox2 = lam("tidyBox2", () => ({ color: "#2b7cd3" }));
  for (let i = 0; i < 3; i++) {
    b.add(boxGeo(V(sx - 4.2, 0.08 + i * 0.64, sz + 1.2), V(sx - 3.3, 0.68 + i * 0.64, sz + 2.1)), i % 2 ? tidyBox2 : tidyBox);
    b.add(boxGeo(V(sx + 3.3, 0.08 + i * 0.64, sz + 1.2), V(sx + 4.2, 0.68 + i * 0.64, sz + 2.1)), i % 2 ? tidyBox : tidyBox2);
  }

  // Street trees along the boulevard
  for (let x = -46; x <= 46; x += 18) {
    if (Math.abs(x) > 8) addTree(b, x, 0.06, 11.4, 5.8 + r() * 1.4, x * 23);
  }

  b.build(root);
  sight = [];
};
