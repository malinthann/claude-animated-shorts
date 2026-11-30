// Cast & 2D FX choreography for all 15 shots of "The Flower That Bought a Mansion".
// Uses the exact Pool / Actor (cardShade) / Fx / NOINK / contact-blob + day shadow tail architecture.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, MERCHANT, BAKER, CARPENTER, AUCTIONEER, MAGISTRATE, SCIENTIST, TRADER,
  Outfit, Expr, FrontOpts, SideOpts,
  fxNote, fxBurst, fxPuff, fxStars, fxSlip, fxCoin, fxVirus, fxHeroTulip, fxArrow, fxShadow, fxContact,
} from "./toon";
import {
  FPS, D0, PARK, SCALE_AT, AUCTION_AT, COURT_AT, SHOTS, V3, smooth, clamp01,
  T_BULB_DROP, T_TEN_K, T_POOF, T_PAPER, T_BAKER, T_CARP, T_DOUBLE, T_AUCTION_HIT, T_NO_HANDS, T_PRICE_CUT, T_CRASH,
  T_MUSIC_STOP, GAVEL_HITS, T_VIRUS, T_ONION, crashU, chairsAngle,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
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

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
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
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number;
  w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 60) => Math.round(v * n) / n;
const MERCHANTS = [0, 1, 2, 3, 4, 5].map((v) => MERCHANT(v));
const TRADERS = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => TRADER(v));
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.4 ? [1500, 2500, 2.5] : d < 7.0 ? [900, 1500, 1.5] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- sun & lighting ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- blinks & acting lead ----------------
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

type Who = { i: number; o: Outfit; okey: string };
const person = (
  cam: CamInfo, who: Who, x: number, y: number, z: number,
  view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts = {}, scale = 1
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

// ---------------- contact shadows ----------------
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

/** 0 = gavel raised, 1 = struck */
const gavelK = (t: number, hits: number[]) => {
  let k = 1;
  for (const th of hits) {
    const n = (t - th) * FPS;
    if (n >= -10 && n < -6) k = Math.min(k, 1 - smooth((n + 10) / 4));
    else if (n >= -6 && n < 0) k = 0;
  }
  return k;
};

// ---------------- per-shot choreography ----------------
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  if (cam.sun) SUN.copy(cam.sun).normalize();

  // Shot 1: Giant Balance Scale flanked by amazed merchants
  if (s.mode === "hook_scale") {
    const shocked = t >= T_BULB_DROP - LEAD;
    for (const [i, x, z, face] of [[0, -3.1, -25.2, 1], [1, 3.2, -25.2, -1]] as const) {
      const expr: Expr = shocked ? (i === 0 ? "shock" : "grin") : "skeptic";
      out.places.push(person(cam, { i, o: MERCHANTS[i], okey: `m${i}` }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr, facing: face, look: face, blink: lidAt(t, i, [T_BULB_DROP]), prop: i === 1 ? "purse" : null,
      }));
      blob(out, x, D0, z);
    }
    if (t >= T_BULB_DROP && t < T_BULB_DROP + 0.45) {
      const u = (t - T_BULB_DROP) / 0.45;
      out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: SCALE_AT[0] - 1.65, y: D0 + 1.5, z: SCALE_AT[2] - 0.3, w: 1.5, h: 1.5 });
    }
  }

  // Shot 2: Haarlem town establishing — merchants admiring tulips on quays + bridge
  if (s.mode === "town_wide") {
    const cheer = t >= 5.95;
    const spots: [number, number, number][] = [
      [-1.5, D0 + 1.6, -4], [1.4, D0 + 1.55, 4], [-0.4, D0 + 1.75, 0],
      [-7, D0, -21], [-3.5, D0, -21.5], [4.5, D0, -21], [8.5, D0, -21.5], [13, D0, -21],
      [-9, D0, 21], [-3, D0, 21.5], [5, D0, 21], [11, D0, 21.5], [-15, D0, -24], [16, D0, -24],
    ];
    spots.forEach(([x, y, z], i) => {
      const o = i % 3 === 0 ? MERCHANTS[i % 6] : TRADERS[i % 8];
      const okey = i % 3 === 0 ? `m${i % 6}` : `t${i % 8}`;
      const expr: Expr = cheer ? (i % 2 ? "grin" : "laugh") : "smile";
      out.places.push(person(cam, { i: i + 10, o, okey }, x, y, z, { side: false, mirror: false }, {
        mode: "stand", expr, blink: lidAt(t, i + 10), prop: i % 3 === 0 ? "tulip" : null,
        wave: cheer && i % 2 === 0 ? q(Math.sin(t * 8 + i), 30) : undefined,
      }));
      blob(out, x, y, z);
    });
  }

  // Shot 3: 10,000 Guilders — proud merchant displaying Semper Augustus + gold coin sparkles
  if (s.mode === "ten_k") {
    const big = t >= T_TEN_K - LEAD;
    out.places.push(person(cam, { i: 20, o: MERCHANTS[0], okey: "m0" }, 0, D0, -22.2, { side: false, mirror: false }, {
      mode: "stand", expr: big ? "grin" : "smug", blink: lidAt(t, 20, [T_TEN_K]), prop: "tulip",
    }, {}, 1.06));
    blob(out, 0, D0, -22.2, 1.06);
    // admiring neighbor merchants
    for (const [i, x, z, f] of [[21, -2.0, -21.4, 1], [22, 2.0, -21.5, -1]] as const) {
      out.places.push(person(cam, { i, o: MERCHANTS[i % 6], okey: `m${i % 6}` }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr: big ? "shock" : "smile", facing: f, look: f, blink: lidAt(t, i, [T_TEN_K]),
      }));
      blob(out, x, D0, z);
    }
    if (t >= T_TEN_K) {
      for (let k = 0; k < 6; k++) {
        const age = ((t - T_TEN_K + k * 0.25) % 1.4) / 1.4;
        const pop = Math.sin(age * Math.PI);
        if (pop <= 0.05) continue;
        const side = k % 2 ? 1 : -1;
        out.fx.push({
          key: "coin", cw: 200, ch: 200, draw: fxCoin,
          x: side * (0.95 + (k >> 1) * 0.42), y: D0 + 0.9 + 1.5 * age, z: -22.5,
          w: 0.28 * pop, h: 0.28 * pop, rot: age * 1.4 * side,
        });
      }
    }
  }

  // Shot 4: Soon traders aren't even holding real flowers — puff of smoke + shrugging
  if (s.mode === "vanish") {
    const gone = t >= T_POOF;
    for (const [i, x, z] of [[30, -1.5, -33.6], [31, 0, -33.8], [32, 1.5, -33.6]] as const) {
      out.places.push(person(cam, { i, o: MERCHANTS[i % 6], okey: `m${i % 6}` }, x, D0, z, { side: false, mirror: false }, {
        mode: gone ? "shrug" : "stand", expr: gone ? (i === 31 ? "smug" : "grin") : "neutral",
        blink: lidAt(t, i, [T_POOF]), prop: gone ? null : "tulip",
      }));
      blob(out, x, D0, z);
    }
    if (t >= T_POOF && t < T_POOF + 0.65) {
      const u = (t - T_POOF) / 0.65;
      for (const x of [-1.2, 0.3, 1.8]) {
        out.fx.push({ key: `puff${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, q(u, 30)), x, y: D0 + 1.55, z: -34.0, w: 0.95, h: 0.95, soft: true });
      }
    }
  }

  // Shot 5: Underground bulbs -> bustling crowd passing paper slips hand to hand
  if (s.mode === "paper_crowd") {
    const trading = t >= T_PAPER - 0.5;
    for (let i = 0; i < 10; i++) {
      const row = i >= 5 ? 1 : 0;
      const x = -4.2 + (i % 5) * 2.1 + (row ? 0.8 : 0);
      const z = -33.2 + row * 1.8;
      const o = i % 2 === 0 ? MERCHANTS[i % 6] : TRADERS[i % 8];
      const okey = i % 2 === 0 ? `m${i % 6}` : `t${i % 8}`;
      out.places.push(person(cam, { i: i + 40, o, okey }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr: trading ? (i % 3 === 0 ? "laugh" : "grin") : "smile",
        blink: lidAt(t, i + 40), prop: trading ? "slip" : null, facing: i % 2 ? -1 : 1,
      }));
      blob(out, x, D0, z);
    }
    if (trading) {
      for (let k = 0; k < 6; k++) {
        const u = ((t - T_PAPER + k * 0.28) % 1.2 + 1.2) % 1.2 / 1.2;
        const x0 = -3.8 + (k % 4) * 2.2;
        const x = x0 + 1.9 * u;
        const y = D0 + 1.45 + 0.55 * Math.sin(u * Math.PI);
        out.fx.push({ key: "slip", cw: 260, ch: 300, draw: (p) => fxSlip(p, false), x, y, z: -33.8, w: 0.34, h: 0.4, rot: 0.35 * Math.sin(u * 6 + k) });
      }
    }
  }

  // Shot 6 (golden): Baker -> Carpenter -> Rich Merchant slip relay + doubled arrow
  if (s.mode === "flip_chain") {
    const hasBaker = t >= T_BAKER - LEAD;
    const hasCarp = t >= T_CARP - LEAD;
    const hasMerch = t >= T_DOUBLE - 1.2;
    const doubled = t >= T_DOUBLE - LEAD;

    out.places.push(person(cam, { i: 60, o: BAKER, okey: "baker" }, -5.2, D0, -33.5, { side: false, mirror: false }, {
      mode: "stand", expr: hasBaker ? "grin" : "smile", facing: 1, blink: lidAt(t, 60, [T_BAKER]), prop: hasBaker && !hasCarp ? "slip" : "purse",
    }));
    blob(out, -5.2, D0, -33.5);

    out.places.push(person(cam, { i: 61, o: CARPENTER, okey: "carp" }, 0.0, D0, -33.5, { side: false, mirror: false }, {
      mode: "stand", expr: hasCarp ? "laugh" : "neutral", facing: hasCarp ? 1 : -1, blink: lidAt(t, 61, [T_CARP]), prop: hasCarp && !hasMerch ? "slip" : null,
    }));
    blob(out, 0.0, D0, -33.5);

    out.places.push(person(cam, { i: 62, o: MERCHANTS[1], okey: "m1" }, 5.2, D0, -33.5, { side: false, mirror: false }, {
      mode: "stand", expr: doubled ? "laugh" : hasMerch ? "grin" : "smug", facing: -1, blink: lidAt(t, 62, [T_DOUBLE]), prop: hasMerch ? "slip" : "purse",
    }));
    blob(out, 5.2, D0, -33.5);

    // Slip flying between Baker -> Carpenter -> Merchant
    if (t >= T_BAKER + 0.7 && t < T_CARP + 0.1) {
      const u = clamp01((t - (T_BAKER + 0.7)) / (T_CARP - T_BAKER - 0.6));
      out.fx.push({ key: "slip", cw: 260, ch: 300, draw: (p) => fxSlip(p, false), x: -5.2 + 5.2 * u, y: D0 + 1.6 + 0.9 * Math.sin(u * Math.PI), z: -33.8, w: 0.42, h: 0.48, rot: u * 1.2 });
    }
    if (t >= T_CARP + 0.7 && t < T_DOUBLE - 0.3) {
      const u = clamp01((t - (T_CARP + 0.7)) / (T_DOUBLE - T_CARP - 1.0));
      out.fx.push({ key: "slip", cw: 260, ch: 300, draw: (p) => fxSlip(p, false), x: 5.2 * u, y: D0 + 1.6 + 0.95 * Math.sin(u * Math.PI), z: -33.8, w: 0.42, h: 0.48, rot: -u * 1.2 });
    }
    // Rising green arrows & coins on "doubled again"
    if (doubled) {
      const u = clamp01((t - T_DOUBLE) / 0.5);
      out.fx.push({ key: "arrowUp", cw: 360, ch: 480, draw: (p) => fxArrow(p, true), x: 6.45, y: D0 + 1.4 + 0.9 * smooth(u), z: -33.6, w: 0.62, h: 0.84 });
      for (let k = 0; k < 4; k++) {
        out.fx.push({ key: "coin", cw: 200, ch: 200, draw: fxCoin, x: 4.5 + k * 0.45, y: D0 + 2.25 + 0.25 * Math.sin(t * 7 + k), z: -33.7, w: 0.28, h: 0.28 });
      }
    }
  }

  // Shot 7 (golden): Greater Fool — merchants pointing down the line, ignoring the tulip pot
  if (s.mode === "greater_fool") {
    const trio: [number, number, number, Expr, "point_right" | "slip" | "purse"][] = [
      [70, -1.2, -33.5, "smug", "point_right"],
      [71, 0.8, -33.5, "grin", "slip"],
      [72, 2.8, -33.2, "laugh", "purse"],
    ];
    for (const [i, x, z, ex, pr] of trio) {
      out.places.push(person(cam, { i, o: MERCHANTS[i % 6], okey: `m${i % 6}` }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr: ex, facing: 1, look: 1, blink: lidAt(t, i), prop: pr,
      }));
      blob(out, x, D0, z);
    }
  }

  // Shot 8 & 9: Haarlem Auction Podium + Silent Crowd + Crash (-95%)
  if (s.mode === "auction_silence" || s.mode === "crash") {
    const crashed = t >= T_CRASH - LEAD;
    const cut = t >= T_PRICE_CUT - LEAD;
    const silent = t >= T_NO_HANDS - LEAD;
    const aExpr: Expr = crashed ? "shock" : cut ? "nervous" : silent ? "skeptic" : "grin";
    const gK = gavelK(t, [T_AUCTION_HIT, T_PRICE_CUT]);
    const aProp = t < T_AUCTION_HIT + 0.5 || (t >= T_PRICE_CUT - 0.4 && t < T_PRICE_CUT + 0.4) ? (["gavel", q(gK, 30)] as ["gavel", number]) : "bulb";

    out.places.push(person(cam, { i: 80, o: AUCTIONEER, okey: "auct" }, AUCTION_AT[0], D0 + 0.55, AUCTION_AT[2] + 0.25, { side: false, mirror: false }, {
      mode: "stand", expr: aExpr, blink: lidAt(t, 80, [T_NO_HANDS, T_PRICE_CUT, T_CRASH]), prop: aProp,
    }, {}, 1.05));

    for (const th of [T_AUCTION_HIT, T_PRICE_CUT]) {
      if (t >= th && t < th + 0.25) {
        const u = (t - th) / 0.25;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: AUCTION_AT[0] + 0.55, y: D0 + 1.85, z: AUCTION_AT[2] - 0.5, w: 0.9, h: 0.9 });
      }
    }

    // 14 traders in front of the podium: dead-still silence, then total shock at crash!
    for (let i = 0; i < 14; i++) {
      const row = Math.floor(i / 5), col = i % 5;
      const x = AUCTION_AT[0] - 3.6 + col * 1.8 + (row % 2 ? 0.5 : 0);
      const z = AUCTION_AT[2] - 4.4 - row * 1.75;
      const o = i % 3 === 0 ? MERCHANTS[i % 6] : TRADERS[i % 8];
      const okey = i % 3 === 0 ? `m${i % 6}` : `t${i % 8}`;
      const expr: Expr = crashed ? (i % 2 ? "shock" : "pained") : (i % 3 === 0 ? "skeptic" : "neutral");
      out.places.push(person(cam, { i: i + 85, o, okey }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr, blink: lidAt(t, i + 85, [T_CRASH]), prop: crashed && i % 2 === 0 ? "slip_crumpled" : null,
      }));
      blob(out, x, D0, z);
    }

    // Giant red crash arrow plunging -95% + flying paper slips!
    if (t >= T_CRASH - 0.2) {
      const u = crashU(t);
      const ay = D0 + 6.4 - 3.6 * smooth(u);
      out.fx.push({ key: "arrowDown", cw: 360, ch: 480, draw: (p) => fxArrow(p, false), x: AUCTION_AT[0] - 0.4, y: ay, z: AUCTION_AT[2] - 1.5, w: 2.0, h: 2.65, rot: -0.1 });
      if (t >= T_CRASH && t < T_CRASH + 0.45) {
        const bu = (t - T_CRASH) / 0.45;
        out.fx.push({ key: `burst${q(bu, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(bu, 30), "#ff9e78"), x: AUCTION_AT[0] - 0.4, y: D0 + 1.6, z: AUCTION_AT[2] - 1.8, w: 2.2, h: 2.2 });
      }
      for (let k = 0; k < 10; k++) {
        const dt = Math.max(0, t - T_CRASH);
        const fx = AUCTION_AT[0] - 4 + k * 0.95 + Math.sin(dt * 3 + k) * 0.6;
        const fy = D0 + 3.6 - dt * (1.2 + hh(k, 2) * 0.8) + Math.sin(dt * 5 + k) * 0.2;
        if (fy > D0 + 0.15) {
          out.fx.push({ key: "slip", cw: 260, ch: 300, draw: (p) => fxSlip(p, false), x: fx, y: fy, z: AUCTION_AT[2] - 3.5 + hh(k, 3) * 2.5, w: 0.38, h: 0.44, rot: dt * (k % 2 ? 2.5 : -2.2) + k });
        }
      }
    }
  }

  // Shots 10-11: "Luckily..." (relief + purses) -> "Unluckily..." (pained/dazed + crumpled slips + stars)
  if (s.mode === "luckily" || s.mode === "unluckily") {
    const unlucky = s.mode === "unluckily";
    const swapT = 1176 / FPS;
    const spots: [number, number][] = [
      [AUCTION_AT[0] - 1.8, -36.4], [AUCTION_AT[0] - 0.5, -36.8], [AUCTION_AT[0] + 0.8, -36.5], [AUCTION_AT[0] + 2.1, -36.2],
    ];
    spots.forEach(([x, z], i) => {
      const expr: Expr = unlucky ? (i % 2 === 0 ? "dazed" : "pained") : (i % 2 === 0 ? "relief" : "relief_open");
      out.places.push(person(cam, { i: 110 + i, o: MERCHANTS[i], okey: `m${i}` }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr, blink: lidAt(t, 110 + i, [swapT]), prop: unlucky ? "slip_crumpled" : "purse",
      }));
      blob(out, x, D0, z);
      if (unlucky && i % 2 === 0) {
        const u = (t * 0.95 + i * 0.3) % 1;
        out.fx.push({ key: `stars${q(u, 30)}`, cw: 420, ch: 210, draw: (p) => fxStars(p, q(u, 30)), x, y: D0 + 2.15, z, w: 0.72, h: 0.36 });
      }
    });
    if (unlucky) {
      for (let k = 0; k < 5; k++) {
        const dt = t - swapT;
        const x = AUCTION_AT[0] - 2.4 + k * 1.15 + Math.sin(dt * 2.5 + k) * 0.4;
        const y = D0 + 2.8 - ((dt * 0.65 + k * 0.4) % 2.4);
        out.fx.push({ key: "slip", cw: 260, ch: 300, draw: (p) => fxSlip(p, false), x, y, z: -37.2, w: 0.34, h: 0.4, rot: dt * 1.8 + k });
      }
    }
  }

  // Shot 12 & 13 (golden): Musical Chairs — 20 sprinting traders circling 3 wooden chairs
  if (s.mode === "chairs_sprint") {
    const stopped = t >= T_MUSIC_STOP - LEAD;
    const baseAng = chairsAngle(t);
    const nRun = 20;
    for (let i = 0; i < nRun; i++) {
      const a = baseAng + (i * Math.PI * 2) / nRun;
      const radR = 3.15 + (i % 2) * 0.55;
      const x = PARK[0] + Math.cos(a) * radR;
      const z = PARK[2] + Math.sin(a) * radR;
      // tangent direction of counter-clockwise motion
      const dx = -Math.sin(a), dz = Math.cos(a);
      const mirror = dx * cam.right.x + dz * cam.right.z < 0;
      const phase = q((baseAng * 1.15 + hh(i, 4)) % 1, 40);
      const o = i % 3 === 0 ? MERCHANTS[i % 6] : TRADERS[i % 8];
      const okey = i % 3 === 0 ? `m${i % 6}` : `t${i % 8}`;
      const expr: Expr = stopped ? "shock" : (i % 3 === 0 ? "laugh" : "grin");
      out.places.push(person(cam, { i: 130 + i, o, okey }, x, D0, z, { side: !stopped, mirror }, {
        mode: "stand", expr, blink: lidAt(t, 130 + i, [T_MUSIC_STOP]),
      }, {
        mode: stopped ? "stand" : "run", phase, expr, blink: lidAt(t, 130 + i, [T_MUSIC_STOP]), stride: 0.9,
        prop: i % 4 === 0 ? "slip" : null,
      }));
      blob(out, x, D0, z);
    }
    // Floating musical notes while music plays!
    if (!stopped) {
      for (let n = 0; n < 6; n++) {
        const age = ((t * 0.65 + n * 0.22) % 1);
        const pop = Math.sin(age * Math.PI);
        if (pop < 0.05) continue;
        const a = t * 0.8 + n * 1.05;
        out.fx.push({
          key: `note${n % 2}`, cw: 220, ch: 260, draw: (p) => fxNote(p, n % 2),
          x: PARK[0] + Math.cos(a) * 2.2, y: D0 + 2.0 + 1.4 * age, z: PARK[2] + Math.sin(a) * 2.2,
          w: 0.28 * pop, h: 0.34 * pop, rot: 0.25 * Math.sin(age * 6 + n),
        });
      }
    }
  }

  // Shot 14: Haarlem Magistrate hammering the 3.5% cancellation rule
  if (s.mode === "court") {
    const gk = gavelK(t, GAVEL_HITS);
    out.places.push(person(cam, { i: 160, o: MAGISTRATE, okey: "judge" }, COURT_AT[0], D0 + 0.45, COURT_AT[2] + 0.2, { side: false, mirror: false }, {
      mode: "stand", expr: "stern", blink: lidAt(t, 160), prop: ["gavel", q(gk, 30)],
    }, {}, 1.08));

    for (const th of GAVEL_HITS) {
      if (t >= th && t < th + 0.22) {
        const u = (t - th) / 0.22;
        out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: COURT_AT[0] + 0.55, y: D0 + 1.65, z: COURT_AT[2] - 0.55, w: 0.95, h: 0.95 });
      }
    }
    // Relieved traders below the bench with stamped-X slips flying away
    for (const [i, x, z, f] of [[161, COURT_AT[0] - 2.3, COURT_AT[2] - 2.8, 1], [162, COURT_AT[0] + 2.4, COURT_AT[2] - 2.7, -1]] as const) {
      out.places.push(person(cam, { i, o: MERCHANTS[i % 6], okey: `m${i % 6}` }, x, D0, z, { side: false, mirror: false }, {
        mode: "stand", expr: t >= GAVEL_HITS[1] ? "relief" : "nervous", facing: f, blink: lidAt(t, i, [GAVEL_HITS[1]]), prop: "purse",
      }));
      blob(out, x, D0, z);
    }
    for (let k = 0; k < 4; k++) {
      const dt = Math.max(0, t - GAVEL_HITS[0] - k * 0.5);
      if (dt <= 0) continue;
      const u = (dt % 1.6) / 1.6;
      out.fx.push({
        key: "slipX", cw: 260, ch: 300, draw: (p) => fxSlip(p, true),
        x: COURT_AT[0] - 1.5 + k * 1.1 + 0.6 * u, y: D0 + 1.9 + 0.8 * Math.sin(u * Math.PI) - 0.4 * u, z: COURT_AT[2] - 2.2,
        w: 0.36, h: 0.42, rot: (k % 2 ? 1 : -1) * u * 1.6,
      });
    }
  }

  // Shot 15: Stripes -> Scientist Magnifying Virus -> Sick Onion + Bankrupt Traders
  if (s.mode === "virus_finale") {
    const showSci = t >= 61.4;
    const showVirus = t >= T_VIRUS - LEAD;
    const showOnion = t >= T_ONION - LEAD;

    // Pedestal hero sprite (striped tulip -> pops into pathetic sick onion!)
    out.fx.push({
      key: showOnion ? "heroSick" : "heroTulip", cw: 400, ch: 500,
      draw: (p) => fxHeroTulip(p, showOnion),
      x: 0, y: D0 + 1.52, z: -23.0, w: 1.05, h: 1.32,
    });
    if (t >= T_ONION && t < T_ONION + 0.35) {
      const u = (t - T_ONION) / 0.35;
      out.fx.push({ key: `burst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30), "#b8f078"), x: 0, y: D0 + 1.6, z: -23.3, w: 1.4, h: 1.4 });
    }

    if (showSci) {
      out.places.push(person(cam, { i: 180, o: SCIENTIST, okey: "sci" }, 1.25, D0, -22.8, { side: false, mirror: false }, {
        mode: "stand", expr: showOnion ? "smug" : "skeptic", facing: -1, look: -1,
        blink: lidAt(t, 180, [T_VIRUS, T_ONION]), prop: "magnifier",
      }));
      blob(out, 1.25, D0, -22.8);
    }

    // Orbiting cartoon green mosaic virus germs!
    if (showVirus) {
      const pop = smooth((t - T_VIRUS) / 0.3);
      for (let k = 0; k < 4; k++) {
        const a = t * 2.4 + (k * Math.PI) / 2;
        const vr = 0.72;
        out.fx.push({
          key: `virus${q((t * 3 + k) % 1, 12)}`, cw: 260, ch: 260,
          draw: (p) => fxVirus(p, q((t * 3 + k) % 1, 12)),
          x: Math.cos(a) * vr, y: D0 + 1.65 + Math.sin(a) * 0.48, z: -23.35,
          w: 0.42 * pop, h: 0.42 * pop,
        });
      }
    }

    // Bankrupt traders slumped on the cobbles around the pedestal ("went broke over a sick onion")
    if (t >= 64.5) {
      for (const [i, x, z] of [[181, -1.35, -23.3], [182, -2.8, -22.6], [183, 2.35, -23.1], [184, 3.6, -22.5]] as const) {
        out.places.push(person(cam, { i, o: MERCHANTS[i % 6], okey: `m${i % 6}` }, x, D0, z, { side: false, mirror: false }, {
          mode: "sit", expr: i % 2 ? "dazed" : "pained", blink: lidAt(t, i), prop: "slip_crumpled",
        }));
        blob(out, x, D0, z, 1.0, 0.8);
      }
    }
  }

  return out;
};
