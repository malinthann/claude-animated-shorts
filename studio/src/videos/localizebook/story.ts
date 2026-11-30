// Timeline of LocalizeBook Khmer 2026 Short ("ហាងលក់ដាច់រៀងរាល់ថ្ងៃ តែគ្មានលុយសល់")
// Locked to projects/localizebook/voice/lines.json (KiriTTS Maly, TOTAL = 2155 frames = 71.833 s @ 30 fps).
import { D0, SHOP_AT, BACKROOM_AT, ROAD_AT, SHOWCASE_AT } from "./build";

export const FPS = 30;
export const TOTAL = 2155;
export const FLASH_AT = 162;
export const END_CARD_AT = 1955;
export type V3 = [number, number, number];
export { D0, SHOP_AT, BACKROOM_AT, ROAD_AT, SHOWCASE_AT };

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// Key visual event times (seconds) synced to KiriTTS Maly Khmer voiceover
export const T_ZERO_HOOK = 2.65;      // f80: "$0" empty bank pops up in hook
export const T_STOCK_MISS = 13.70;    // f411: missing warehouse stock "?" pops up
export const T_BIG_ORDER = 23.25;     // f698: big order arrives
export const T_SNAP_ZERO = 26.20;     // f786: owner freezes at empty account
export const T_UNLUCKILY = 31.88;     // f956: "សំណាងអាក្រក់" flip
export const T_CAR_BRAKE = 43.40;     // f1302: near-crash hazard stop on dark road
export const T_LB_SWITCH = 48.10;     // f1443: LocalizeBook dashboard pops in
export const T_FEAT_1 = 53.60;        // f1608: stock / invoice KPI lights up
export const T_FEAT_2 = 57.30;        // f1719: cash flow / reports lights up

/** 3D car position along highway +x in Shots 8-9 */
export const carX = (t: number) => {
  const t0 = 34.60;
  const u = clamp01((t - t0) / (T_CAR_BRAKE - t0));
  const ease = 1 - (1 - u) ** 1.65;
  return ROAD_AT[0] - 14 + 23.5 * ease;
};

export type Light = "day" | "golden";
export type SceneMode =
  | "hook_zero"
  | "street_wide"
  | "backroom_chaos"
  | "midnight_excel"
  | "snap_order"
  | "luckily"
  | "unluckily"
  | "road_1"
  | "road_2"
  | "lb_switch"
  | "lb_features"
  | "cta_finale";

export type ShotDef = { id: number; a: number; b: number; light: Light; mode: SceneMode; sunAz?: number; sunEl?: number };

export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 162,  light: "day",    mode: "hook_zero",      sunAz: 72,  sunEl: 48 },
  { id: 2,  a: 162,  b: 300,  light: "day",    mode: "street_wide",    sunAz: 112, sunEl: 52 },
  { id: 3,  a: 300,  b: 492,  light: "day",    mode: "backroom_chaos", sunAz: 75,  sunEl: 46 },
  { id: 4,  a: 492,  b: 686,  light: "golden", mode: "midnight_excel", sunAz: 12,  sunEl: 9  },
  { id: 5,  a: 686,  b: 868,  light: "day",    mode: "snap_order",     sunAz: 74,  sunEl: 48 },
  { id: 6,  a: 868,  b: 952,  light: "day",    mode: "luckily",        sunAz: 70,  sunEl: 48 },
  { id: 7,  a: 952,  b: 1038, light: "day",    mode: "unluckily",      sunAz: 70,  sunEl: 48 },
  { id: 8,  a: 1038, b: 1218, light: "golden", mode: "road_1",         sunAz: 6,   sunEl: 8  },
  { id: 9,  a: 1218, b: 1358, light: "golden", mode: "road_2",         sunAz: -10, sunEl: 9  },
  { id: 10, a: 1358, b: 1510, light: "day",    mode: "lb_switch",      sunAz: 75,  sunEl: 48 },
  { id: 11, a: 1510, b: 1854, light: "day",    mode: "lb_features",    sunAz: 78,  sunEl: 50 },
  { id: 12, a: 1854, b: TOTAL, light: "day",   mode: "cta_finale",     sunAz: 95,  sunEl: 50 },
];

export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 8, 8: 8, 10: 8, 12: 8 };

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera grammar ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 28) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  }
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look,
  ...rest,
});
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest,
});

// Shot 1: Shop storefront counter (0, 0, 10.6) looking +z toward Hero Shop & skyline
const S1a = (f: number) => dolly([0.8, 1.85, 3.6], [0, 1.65, 10.5], pushK(f, 0, 0.0020), { fov: 41 });
const S1b = (f: number) => dolly([-0.5, 1.82, 4.4], [0, 1.78, 10.5], pushK(f, 72, 0.0022, 0.005, 26), { fov: 39, roll: -0.04 });

// Shot 2: Modern 2026 Phnom Penh street aerial establishing glide
const S2a = (f: number) => zoom([16, 10.5, -14], [0, 3.5, 13], 44, pushK(f, 162, 0.0022));
const S2b = (f: number) => zoom([9, 6.2, -5], [0, 2.2, 12], 42, pushK(f, 224, 0.0022, 0.0055, 28));

// Shot 3: Backroom warehouse chaos (BACKROOM_AT = -30, 0, -26) looking +z toward shelves & paper mountain
const bx = BACKROOM_AT[0], bz = BACKROOM_AT[2];
const S3a = (f: number) => dolly([bx + 0.5, 2.05, bz - 7.5], [bx, 1.65, bz + 0.6], pushK(f, 296, 0.0020), { fov: 43 });
const S3b = (f: number) => dolly([bx - 1.5, 2.4, bz - 6.0], [bx - 3.6, 1.9, bz + 3.4], pushK(f, 400, 0.0022), { fov: 42, roll: 0.035 });

// Shot 4 (golden dusk): Midnight Excel nightmare at the desk
const S4a = (f: number) => dolly([bx - 0.4, 1.9, bz - 6.6], [bx, 1.8, bz + 0.4], pushK(f, 488, 0.0020), { fov: 40, roll: -0.025 });
const S4b = (f: number) => dolly([bx + 0.6, 1.95, bz - 5.8], [bx, 1.85, bz + 0.4], pushK(f, 588, 0.0020), { fov: 39, roll: 0.035 });

// Shot 5: Snap — big order arrives at shop, owner checks phone -> $0!
const S5a = (f: number) => dolly([-1.4, 1.85, 4.0], [0.1, 1.6, 10.2], pushK(f, 682, 0.0020), { fov: 41 });
const S5b = (f: number) => dolly([0.3, 1.82, 4.5], [0, 1.78, 10.6], pushK(f, 770, 0.0022, 0.005, 24), { fov: 39, roll: -0.04 });

// Shots 6-7 (shared camera): Luckily -> Unluckily
const S6a = (f: number) => dolly([0.5, 1.75, 5.2], [0, 1.68, 10.6], pushK(f, 868, 0.0018), { fov: 38, roll: -0.025 });
const S7a = (f: number) => dolly([-0.4, 1.75, 5.8], [0, 1.68, 10.6], pushK(f, 946, 0.0020, 0.004, 22), { fov: 37, roll: 0.04 });

// Shots 8-9 (golden highway): Driving car at dusk with headlights OFF -> hazard cones ahead!
const S8a = (f: number) => {
  const cx = carX(f / FPS);
  return { pos: [cx + 8.6, 2.35, ROAD_AT[2] - 4.8] as V3, look: [cx + 0.2, 1.35, ROAD_AT[2]] as V3, fov: 42, roll: -0.025 };
};
const S9a = (f: number) => {
  const cx = carX(f / FPS);
  return { pos: [ROAD_AT[0] + 19.8, 2.75, ROAD_AT[2] - 6.6] as V3, look: [cx + 3.0, 1.45, ROAD_AT[2]] as V3, fov: 44, roll: 0.035 };
};

// Shots 10-11: Clean 2026 LocalizeBook Showcase Terrace (SHOWCASE_AT = 28, 0, -26)
const sx = SHOWCASE_AT[0], sz = SHOWCASE_AT[2];
const S10a = (f: number) => dolly([sx + 0.6, 2.1, sz - 8.8], [sx, 2.05, sz + 0.2], pushK(f, 1354, 0.0018), { fov: 43 });
const S11a = (f: number) => dolly([sx - 0.6, 2.15, sz - 8.2], [sx, 2.15, sz + 0.2], pushK(f, 1510, 0.0016), { fov: 42 });
const S11b = (f: number) => dolly([sx + 0.7, 2.2, sz - 7.8], [sx, 2.18, sz + 0.2], pushK(f, 1680, 0.0018), { fov: 41, roll: -0.025 });

// Shot 12: Thriving 2026 Phnom Penh boutique -> crane out upward over skyline for LocalizeBook Brand Card!
const S12a = (f: number) => dolly([-0.8, 1.85, 3.6], [0, 1.65, 10.6], pushK(f, 1850, 0.0022), { fov: 40 });
const CRANE: V3[] = [[4, 6.5, -4], [12, 11.5, -14], [0, 4.5, 15]];
const S12b = (f: number): Shot => {
  const a = S12a(1960), s = glide((f - 1960) / 160), r = 1 - s, [C, B, L] = CRANE;
  return {
    pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 40) + (45 - (a.fov ?? 40)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 72, dur: 22, s: S1b }],
  2: [{ f: 162, s: S2a }, { f: 224, dur: 24, s: S2b }],
  3: [{ f: 296, s: S3a }, { f: 400, dur: 26, s: S3b }],
  4: [{ f: 488, s: S4a }, { f: 588, dur: 26, s: S4b }],
  5: [{ f: 682, s: S5a }, { f: 770, dur: 22, s: S5b }],
  6: [{ f: 868, s: S6a }, { f: 946, dur: 20, s: S7a }],
  8: [{ f: 1034, s: S8a }],
  9: [{ f: 1218, s: S9a }],
  10: [{ f: 1354, s: S10a }],
  11: [{ f: 1510, s: S11a }, { f: 1680, dur: 30, s: S11b }],
  12: [{ f: 1850, s: S12a }, { f: 1960, cut: true, s: S12b }],
};
CAMS[7] = CAMS[6];

export const KICKS: [number, number][] = [
  [T_ZERO_HOOK, 1.0],
  [T_SNAP_ZERO, 1.2],
  [T_CAR_BRAKE, 1.3],
  [T_LB_SWITCH, 0.8],
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 12, focus: () => [0, 1.6, 10.5] },
  { f: 162,  cInf: 0 },
  { f: 300,  cInf: 10, focus: () => [bx, 1.5, bz + 0.6] },
  { f: 400,  dur: 26, cInf: 0 },
  { f: 492,  cInf: 13, focus: () => [bx, 1.55, bz + 0.4] },
  { f: 686,  cInf: 12, focus: () => [0, 1.6, 10.6] },
  { f: 868,  cInf: 15, focus: () => [0, 1.6, 10.6] },
  { f: 1038, cInf: 6 },
  { f: 1218, cInf: 0 },
  { f: 1358, cInf: 11, focus: () => [sx, 1.7, sz + 0.2] },
  { f: 1510, cInf: 12, focus: () => [sx, 2.0, sz + 0.2] },
  { f: 1854, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kind: "plant" | "box" | "cone"; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 300,  b: 492,  kind: "box",   pos: [bx + 1.8, 0.08, bz - 4.0], s: 1.0, yaw: 0.4 },
  { a: 1358, b: 1510, kind: "plant", pos: [sx - 1.9, 0.08, sz - 4.2], s: 1.05, yaw: 0.2 },
];
