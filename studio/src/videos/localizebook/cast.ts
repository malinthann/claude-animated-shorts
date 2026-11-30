// Cast & 2D FX choreography for LocalizeBook Khmer 2026 Short.
import * as THREE from "three";
import {
  Pen, bodyFront, OWNER, OWNER_PRO, SUPPLIER, ADVISOR, CUSTOMER,
  Outfit, Expr, FrontOpts,
  fxBurst, fxStars, fxReceipt, fxCoin, fxEmptyBank, fxMessyExcel, fxQuestion, fxHazard, fxDashboard, fxShadow, fxContact,
} from "./toon";
import {
  FPS, D0, SHOP_AT, BACKROOM_AT, ROAD_AT, SHOWCASE_AT, SHOTS, clamp01, smooth,
  T_ZERO_HOOK, T_STOCK_MISS, T_SNAP_ZERO, T_UNLUCKILY, T_CAR_BRAKE, T_LB_SWITCH, T_FEAT_1, T_FEAT_2, carX,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw }; this.reqs.push(r); return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex; if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

export type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; scale?: number; size?: [number, number, number] };
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 60) => Math.round(v * n) / n;
const CUSTS = [0, 1, 2, 3, 4, 5, 6].map((v) => CUSTOMER(v));
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.4 ? [1500, 2500, 2.5] : d < 7.0 ? [900, 1500, 1.5] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo) => {
  const sx = SUN.dot(cam.right), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

const person = (cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const f2: FrontOpts = { ...fo, light: light2D(cam), seed: seedOf(i) };
  return { key: `F|${okey}|${fkey(f2)}`, x, y, z, scale, draw: (p) => bodyFront(p, o, f2), size: [w, h, k] };
};

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.2, Math.max(0.5, 1.5 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, 1);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.08, z: z + oz * c, w: 0.7 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.085, z: z + oz * 0.03 * sc, w: 0.5 * sc, h: 0.4 * sc, flat: true, rot });
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  if (cam.sun) SUN.copy(cam.sun).normalize();

  // Shot 1: Hook — busy shop sells out, then Owner checks phone -> "$0" empty bank!
  if (s.mode === "hook_zero") {
    const shock = t >= T_ZERO_HOOK - LEAD;
    out.places.push(person(cam, 1, OWNER, "owner", 0, 0.06, 11.2, {
      mode: shock ? "panic" : "stand", expr: shock ? "shock" : "grin", blink: lidAt(t, 1, [T_ZERO_HOOK]),
      prop: shock ? "phone_red" : "phone_green",
    }, 1.05));
    // happy customers walking past with shopping bags
    for (const [i, x0, dir] of [[2, -1.7, -1], [3, 1.8, 1]] as const) {
      const x = x0 + dir * Math.min(2.0, t * 0.45);
      out.places.push(person(cam, i, CUSTS[i], `c${i}`, x, 0.06, 8.6, {
        mode: "walk", phase: q((t * 1.4 + i * 0.3) % 1, 40), expr: "grin", blink: lidAt(t, i), prop: "bag",
      }));
      blob(out, x, 0.06, 8.6);
    }
    if (shock) {
      const pop = smooth((t - T_ZERO_HOOK) / 0.25);
      out.fx.push({ key: "zeroBank", cw: 440, ch: 340, draw: fxEmptyBank, x: 0, y: 2.62 + 0.1 * Math.sin(t * 7), z: 9.2, w: 1.35 * pop, h: 1.04 * pop });
      if (t < T_ZERO_HOOK + 0.35) {
        const u = (t - T_ZERO_HOOK) / 0.35;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#ff9e80"), x: 0, y: 2.5, z: 9.0, w: 1.6, h: 1.6 });
      }
    }
  }

  // Shot 2: Bustling 2026 Phnom Penh street with packed customers outside the boutique
  if (s.mode === "street_wide") {
    out.places.push(person(cam, 1, OWNER, "owner", 0, 0.06, 11.2, { mode: "stand", expr: "laugh", blink: lidAt(t, 1) }));
    const spots: [number, number][] = [
      [-2.2, 8.5], [-0.9, 8.1], [0.8, 8.3], [2.2, 8.6], [-3.8, 9.0], [3.8, 9.0],
      [-5.5, 10.6], [5.2, 10.8], [-1.8, 6.2], [1.9, 6.4],
    ];
    spots.forEach(([x, z], i) => {
      out.places.push(person(cam, 10 + i, CUSTS[i % CUSTS.length], `c${i % CUSTS.length}`, x, 0.06, z, {
        mode: i % 3 === 0 ? "walk" : "stand", phase: q((t * 1.2 + i * 0.2) % 1, 40),
        expr: i % 2 ? "grin" : "smile", blink: lidAt(t, 10 + i), prop: i % 2 === 0 ? "bag" : "coffee",
      }));
      blob(out, x, 0.06, z);
    });
  }

  // Shot 3 & 4: Backroom warehouse chaos & Midnight Excel nightmare
  if (s.mode === "backroom_chaos" || s.mode === "midnight_excel") {
    const bx = BACKROOM_AT[0], bz = BACKROOM_AT[2];
    const midnight = s.mode === "midnight_excel";
    // Position Owner clearly to the left of the monitor so face & arms are 100% unobstructed!
    out.places.push(person(cam, 1, OWNER, "owner", bx - 0.38, 0.08, bz + 0.72, {
      mode: midnight ? "stand" : "panic", expr: midnight ? "tired" : "nervous",
      blink: lidAt(t, 1, [T_STOCK_MISS]), prop: midnight ? "bill_red" : "receipts",
    }, 1.06));
    // Swirling mountain of floating receipts
    for (let k = 0; k < 8; k++) {
      const a = t * 1.1 + k * 0.8;
      const rx = bx - 2.1 + (k % 4) * 1.4 + Math.sin(a) * 0.32;
      const ry = 1.65 + 0.55 * Math.sin(a * 1.3 + k);
      out.fx.push({
        key: midnight && k % 2 === 0 ? "recRed" : "recW", cw: 260, ch: 300,
        draw: (p) => fxReceipt(p, midnight && k % 2 === 0),
        x: rx, y: ry, z: bz - 0.5 + (k % 2) * 0.8, w: 0.38, h: 0.44, rot: 0.45 * Math.sin(a + k),
      });
    }
    if (!midnight && t >= T_STOCK_MISS) {
      const pop = smooth((t - T_STOCK_MISS) / 0.25);
      for (const [ox, oy] of [[-4.2, 2.3], [4.2, 1.9]] as const) {
        out.fx.push({ key: "qmark", cw: 260, ch: 260, draw: fxQuestion, x: bx + ox, y: oy, z: bz + 2.8, w: 0.78 * pop, h: 0.78 * pop });
      }
    }
    if (midnight) {
      out.fx.push({ key: "messyExcel", cw: 460, ch: 340, draw: fxMessyExcel, x: bx, y: 2.88, z: bz - 0.35, w: 1.55, h: 1.15 });
      const su = (t * 0.9) % 1;
      out.fx.push({ key: `stars${q(su, 30)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q(su, 30)), x: bx - 0.38, y: 2.32, z: bz + 0.55, w: 0.72, h: 0.36 });
    }
  }

  // Shot 5: Snap — big order arrives, Owner checks phone -> $0!
  if (s.mode === "snap_order") {
    const froze = t >= T_SNAP_ZERO - LEAD;
    out.places.push(person(cam, 1, OWNER, "owner", 0, 0.06, 11.2, {
      mode: froze ? "panic" : "stand", expr: froze ? "shock" : "grin", blink: lidAt(t, 1, [T_SNAP_ZERO]),
      prop: froze ? "phone_red" : "phone_green",
    }, 1.05));
    out.places.push(person(cam, 20, SUPPLIER, "sup", -1.9, 0.06, 9.2, {
      mode: "stand", expr: froze ? "skeptic" : "smile", facing: 1, blink: lidAt(t, 20), prop: "box",
    }));
    blob(out, -1.9, 0.06, 9.2);
    if (froze) {
      const pop = smooth((t - T_SNAP_ZERO) / 0.2);
      out.fx.push({ key: "zeroBank", cw: 440, ch: 340, draw: fxEmptyBank, x: 0, y: 2.65, z: 9.2, w: 1.38 * pop, h: 1.06 * pop });
      if (t < T_SNAP_ZERO + 0.35) {
        const u = (t - T_SNAP_ZERO) / 0.35;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#ff9e80"), x: 0, y: 2.5, z: 9.0, w: 1.65, h: 1.65 });
      }
    }
  }

  // Shots 6-7: Luckily (sales doubled!) -> Unluckily (money leaked!)
  if (s.mode === "luckily" || s.mode === "unluckily") {
    const unl = s.mode === "unluckily";
    out.places.push(person(cam, 1, OWNER, "owner", 0, 0.06, 11.2, {
      mode: "stand", expr: unl ? "dazed" : "relief", blink: lidAt(t, 1, [T_UNLUCKILY]),
      prop: unl ? "bill_red" : "bag",
    }, 1.08));
    if (!unl) {
      for (let k = 0; k < 5; k++) {
        out.fx.push({ key: "coin", cw: 200, ch: 200, draw: fxCoin, x: -1.2 + k * 0.6, y: 2.45 + 0.2 * Math.sin(t * 6 + k), z: 10.4, w: 0.32, h: 0.32 });
      }
    } else {
      const su = (t * 0.95) % 1;
      out.fx.push({ key: `stars${q(su, 30)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q(su, 30)), x: 0, y: 2.4, z: 10.9, w: 0.8, h: 0.4 });
      for (let k = 0; k < 5; k++) {
        const dt = t - T_UNLUCKILY;
        out.fx.push({ key: "recRed", cw: 260, ch: 300, draw: (p) => fxReceipt(p, true), x: -1.4 + k * 0.7, y: 2.6 - ((dt * 0.7 + k * 0.35) % 2.0), z: 10.2, w: 0.36, h: 0.42, rot: dt * 2 + k });
      }
    }
  }

  // Shots 8-9 (golden highway): Driving car at night/dusk without headlights -> hazard ahead!
  if (s.mode === "road_1" || s.mode === "road_2") {
    const cx = carX(t);
    const brake = t >= T_CAR_BRAKE - 0.3;
    // Owner tucked inside the roadster seat, shoulders & worried face cleanly above the windshield!
    out.places.push(person(cam, 1, OWNER, "owner", cx - 0.18, 0.36, ROAD_AT[2], {
      mode: brake ? "panic" : "stand", expr: brake ? "shock" : "nervous", blink: lidAt(t, 1, [T_CAR_BRAKE]),
    }, 0.96));
    if (s.mode === "road_2") {
      const pulse = 1 + 0.12 * Math.sin(t * 14);
      out.fx.push({ key: "hazard", cw: 300, ch: 300, draw: fxHazard, x: ROAD_AT[0] + 12.6, y: 2.2, z: ROAD_AT[2], w: 1.05 * pulse, h: 1.05 * pulse });
      if (t >= T_CAR_BRAKE && t < T_CAR_BRAKE + 0.38) {
        const u = (t - T_CAR_BRAKE) / 0.38;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#ffd166"), x: cx + 2.4, y: 1.2, z: ROAD_AT[2], w: 1.8, h: 1.8 });
      }
    }
  }

  // Shots 10-11: LocalizeBook 2026 Showcase Terrace
  if (s.mode === "lb_switch" || s.mode === "lb_features") {
    const sx = SHOWCASE_AT[0], sz = SHOWCASE_AT[2];
    const showDash = t >= T_LB_SWITCH - LEAD;
    const step = t >= T_FEAT_2 ? 2 : t >= T_FEAT_1 ? 1 : 0;
    // Happy Owner & Advisor standing clearly beside the laptop on the clean terrace!
    out.places.push(person(cam, 1, OWNER_PRO, "ownerPro", sx - 0.92, 0.08, sz + 0.65, {
      mode: "stand", expr: showDash ? "grin" : "smile", facing: 1, blink: lidAt(t, 1, [T_LB_SWITCH]), prop: "phone_green",
    }, 1.04));
    blob(out, sx - 0.92, 0.08, sz + 0.65);
    out.places.push(person(cam, 30, ADVISOR, "adv", sx + 0.98, 0.08, sz + 0.65, {
      mode: "stand", expr: "smile", facing: -1, blink: lidAt(t, 30), prop: "phone_green",
    }, 1.02));
    blob(out, sx + 0.98, 0.08, sz + 0.65);
    if (showDash) {
      const pop = smooth((t - T_LB_SWITCH) / 0.35);
      out.fx.push({
        key: `dash_${step}`, cw: 680, ch: 500, draw: (p) => fxDashboard(p, step),
        x: sx, y: 3.18 + 0.05 * Math.sin(t * 3), z: sz - 0.25, w: 2.35 * pop, h: 1.72 * pop,
      });
      if (t < T_LB_SWITCH + 0.35) {
        const u = (t - T_LB_SWITCH) / 0.35;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#6ee7b7"), x: sx, y: 3.1, z: sz - 0.45, w: 2.2, h: 2.2 });
      }
      if (s.mode === "lb_features") {
        for (let k = 0; k < 4; k++) {
          const age = ((t - T_LB_SWITCH + k * 0.35) % 1.6) / 1.6;
          const p2 = Math.sin(age * Math.PI);
          if (p2 > 0.05) {
            out.fx.push({ key: "coin", cw: 200, ch: 200, draw: fxCoin, x: sx - 1.2 + k * 0.8, y: 4.05 + 0.48 * age, z: sz - 0.2, w: 0.25 * p2, h: 0.25 * p2 });
          }
        }
      }
    }
  }

  // Shot 12: CTA Finale — thriving 2026 boutique, relaxed smiling Owner, cheerful customers + crane out
  if (s.mode === "cta_finale") {
    out.places.push(person(cam, 1, OWNER_PRO, "ownerPro", 0, 0.06, 11.2, {
      mode: "stand", expr: "grin", blink: lidAt(t, 1), prop: "phone_green",
    }, 1.06));
    for (const [i, x, z] of [[40, -2.4, 8.8], [41, 2.5, 8.9], [42, -4.4, 9.6], [43, 4.5, 9.5]] as const) {
      out.places.push(person(cam, i, CUSTS[i % CUSTS.length], `c${i % CUSTS.length}`, x, 0.06, z, {
        mode: "stand", expr: "grin", blink: lidAt(t, i), prop: i % 2 === 0 ? "bag" : "coffee",
      }));
      blob(out, x, 0.06, z);
    }
    // Floating dashboard clearly ABOVE and IN FRONT of the striped awning (zero intersection!)
    out.fx.push({
      key: "dash_2", cw: 680, ch: 500, draw: (p) => fxDashboard(p, 2),
      x: 0, y: 4.15 + 0.06 * Math.sin(t * 3), z: 9.6, w: 1.9, h: 1.4,
    });
  }

  return out;
};
