// Timeline of "The Flower That Bought a Mansion" (1637 Dutch Tulip Mania):
// 15 shots timed frame-accurately to projects/tulip/voice/words.json (TOTAL = 2025 f = 67.500 s @ 30 fps).
// Follows the exact camera & lens grammar from references/reports/motion.md and depth.md:
//   - symmetric smootherstep glides (18-40 f), hard cuts on big reframes
//   - every hold creeps inward (pushK 0.15-0.35 %/f, punch words 0.6 %/f)
//   - 4-5 deg rolls on emphasis beats, 7-frame sign-flipping kicks on impacts, no hand-held float
//   - DOF on ~1/3 of shots (cInf 10-15 px at 1080p), establishing/wide shots sharp
export const FPS = 30;
export const TOTAL = 2025;
export const D0 = 2.6; // quay / square top height above canal water (m)
export const PARK: V3 = [64, D0, -56]; // golden musical-chairs courtyard centre
export const SCALE_AT: V3 = [0, D0, -25.5]; // giant balance scale on the Haarlem quay
export const AUCTION_AT: V3 = [-26, D0, -31]; // Haarlem auction podium
export const COURT_AT: V3 = [26, D0, -33]; // Haarlem magistrate steps
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- key story event times (seconds, locked to words.json) ----------------
export const T_BULB_DROP = 1.95;      // f58: tulip bulb drops onto scale ("bulb" @ 2.003s)
export const T_MANSION_LIFT = 3.20;   // f96: mansion side tips high ("mansion" @ 3.283s)
export const FLASH_AT = 114;          // 3.80s: 4-frame white flash after hook
export const T_TEN_K = 8.35;          // f250: gold stacks climb ("ten thousand" @ 8.389s)
export const T_POOF = 10.95;          // f328: flower vanishes ("Soon" @ 10.948s)
export const T_PAPER = 15.70;         // f471: paper slips fly ("paper" @ 15.791s)
export const T_BAKER = 18.70;         // f561: baker buys slip ("baker" @ 18.760s)
export const T_CARP = 20.42;          // f613: carpenter buys slip ("carpenter" @ 20.479s)
export const T_DOUBLE = 23.10;        // f693: price doubles ("doubled" @ 23.184s)
export const T_AUCTION_HIT = 29.33;   // f880: auctioneer bangs gavel ("auctioneer" @ 29.375s)
export const T_NO_HANDS = 30.67;      // f920: silence, no bids ("not a single hand" @ 30.742s)
export const T_PRICE_CUT = 32.20;     // f966: auctioneer slashes price ("cuts" @ 32.256s)
export const T_CRASH = 35.33;         // f1060: prices drop 95% ("drop" @ 35.362s)
export const T_MUSIC_STOP = 53.05;    // f1592: musical chairs stops abruptly before courts
export const GAVEL_HITS = [54.40, 55.60, 56.90]; // 3 magistrate gavel strikes ("Courts" / "cancel" / "percent")
export const T_VIRUS = 63.50;         // f1905: virus germs appear ("virus" @ 63.594s)
export const T_ONION = 66.10;         // f1983: sick onion reveal ("sick onion" @ 66.192s)

// ---------------- story physics ----------------
/** balance scale tilt in radians: positive = left (tulip) pan down, right (mansion) pan up */
export const scaleTilt = (t: number) => {
  if (t < T_BULB_DROP) return -0.18 + 0.04 * Math.sin(t * 2.5);
  const dt = t - T_BULB_DROP;
  const slam = easeOut(dt / 0.35);
  const wobble = Math.exp(-dt * 2.6) * Math.sin(dt * 11) * 0.14;
  return -0.18 + 0.52 * slam + wobble;
};

/** 0..1 crash progress for the giant price arrow & falling paper slips */
export const crashU = (t: number) => clamp01((t - T_CRASH) / 0.65);

/** musical chairs runner angular progress (rad) in shot 13; accelerates then freezes at T_MUSIC_STOP */
export const chairsAngle = (t: number) => {
  const t0 = 45.83;
  const u = Math.max(0, Math.min(t, T_MUSIC_STOP) - t0);
  return 1.35 * u + 0.085 * u * u;
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type SceneMode =
  | "hook_scale"
  | "town_wide"
  | "ten_k"
  | "vanish"
  | "paper_crowd"
  | "flip_chain"
  | "greater_fool"
  | "auction_silence"
  | "crash"
  | "luckily"
  | "unluckily"
  | "chairs_intro"
  | "chairs_sprint"
  | "court"
  | "virus_finale";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
  mode: SceneMode;
  sunAz?: number;
  sunEl?: number;
};

export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 114,  light: "day",    mode: "hook_scale",      sunAz: 68,  sunEl: 46 },
  { id: 2,  a: 114,  b: 222,  light: "day",    mode: "town_wide",       sunAz: 115, sunEl: 50 },
  { id: 3,  a: 222,  b: 326,  light: "day",    mode: "ten_k",           sunAz: 72,  sunEl: 45 },
  { id: 4,  a: 326,  b: 398,  light: "day",    mode: "vanish",          sunAz: 78,  sunEl: 48 },
  { id: 5,  a: 398,  b: 556,  light: "day",    mode: "paper_crowd",     sunAz: 70,  sunEl: 46 },
  { id: 6,  a: 556,  b: 716,  light: "golden", mode: "flip_chain",      sunAz: 10,  sunEl: 9  },
  { id: 7,  a: 716,  b: 824,  light: "golden", mode: "greater_fool",    sunAz: -12, sunEl: 10 },
  { id: 8,  a: 824,  b: 960,  light: "day",    mode: "auction_silence", sunAz: 75,  sunEl: 48 },
  { id: 9,  a: 960,  b: 1100, light: "day",    mode: "crash",           sunAz: 75,  sunEl: 48 },
  { id: 10, a: 1100, b: 1176, light: "day",    mode: "luckily",         sunAz: 70,  sunEl: 48 },
  { id: 11, a: 1176, b: 1284, light: "day",    mode: "unluckily",       sunAz: 70,  sunEl: 48 },
  { id: 12, a: 1284, b: 1375, light: "golden", mode: "chairs_intro",    sunAz: 8,   sunEl: 11 },
  { id: 13, a: 1375, b: 1612, light: "golden", mode: "chairs_sprint",   sunAz: -18, sunEl: 14 },
  { id: 14, a: 1612, b: 1778, light: "day",    mode: "court",           sunAz: 75,  sunEl: 48 },
  { id: 15, a: 1778, b: TOTAL, light: "day",   mode: "virus_finale",    sunAz: 80,  sunEl: 48 },
];

/** crossfades (frames) at place/time changes */
export const XFADE: Record<number, number> = { 6: 8, 8: 8, 12: 8, 14: 8, 15: 8 };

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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos,
  look,
  fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k),
  ...rest,
});
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// ---- Shot framings (all looking across open quay / canal / courtyard, clear of houses) ----
// Shot 1: Balance scale on quay (0, D0, -25.5), looking +z toward the grand canal mansion behind it
const S1a = (f: number) => dolly([0.4, D0 + 2.6, -34.2], [0, D0 + 2.2, -25.5], pushK(f, 0, 0.0025), { fov: 42 });
const S1b = (f: number) => dolly([-1.4, D0 + 2.3, -31.0], [-1.3, D0 + 2.0, -25.5], pushK(f, 46, 0.0025, 0.0055, 24), { fov: 38, roll: -0.045 });
const S1c = (f: number) => dolly([1.8, D0 + 2.8, -32.2], [0.2, D0 + 2.3, -25.5], pushK(f, 84, 0.003), { fov: 40, roll: 0.045 });

// Shot 2: Aerial establishing view of Haarlem canal, arched bridge, windmill, and proud merchants
const S2a = (f: number) => zoom([22, 13.5, -42], [-2, 4.5, 4], 44, pushK(f, 114, 0.002));
const S2b = (f: number) => zoom([11, 9.2, -33], [0, 4.0, 8], 42, pushK(f, 165, 0.002, 0.006, 32));

// Shot 3: Wealthy merchant with radiant Semper Augustus bulb + rising gold coin towers (canal house behind)
const S3a = (f: number) => dolly([0.8, D0 + 1.65, -28.6], [0, D0 + 1.55, -22.2], pushK(f, 222, 0.0022), { fov: 38 });
const S3b = (f: number) => dolly([-0.6, D0 + 1.75, -27.4], [0, D0 + 1.85, -22.2], pushK(f, 248, 0.0025, 0.006, 28), { fov: 36, roll: 0.035 });

// Shot 4: Traders holding empty air after tulip vanishes in a puff
const S4a = (f: number) => dolly([0.6, D0 + 1.65, -39.2], [0, D0 + 1.45, -33.6], pushK(f, 326, 0.0028), { fov: 38, roll: -0.03 });

// Shot 5: Winter underground planter box -> gliding up to bustling paper-slip traders
const S5a = (f: number) => dolly([-4.2, D0 + 1.1, -39.0], [-4.2, D0 + 0.75, -34.2], pushK(f, 398, 0.0022), { fov: 36 });
const S5b = (f: number) => dolly([1.8, D0 + 2.2, -41.5], [0, D0 + 1.5, -33.5], pushK(f, 456, 0.0025, 0.0055, 30), { fov: 42, roll: 0.03 });

// Shot 6 (golden): Baker -> Carpenter -> Rich Merchant slip-flipping chain, backlit by sunset over canal
const S6a = (f: number) => dolly([-5.2, D0 + 1.65, -38.8], [-5.2, D0 + 1.45, -33.5], pushK(f, 552, 0.0024), { fov: 36 });
const S6b = (f: number) => dolly([0.0, D0 + 1.65, -38.8], [0.0, D0 + 1.45, -33.5], pushK(f, 600, 0.0024), { fov: 36, roll: -0.035 });
const S6c = (f: number) => dolly([5.2, D0 + 1.75, -39.2], [5.2, D0 + 1.55, -33.5], pushK(f, 652, 0.0025, 0.006, 28), { fov: 38, roll: 0.045 });

// Shot 7 (golden): Greater Fool — scheming merchants pointing down the line, ignored tulip in front
const S7a = (f: number) => dolly([-1.4, D0 + 1.6, -38.2], [0.6, D0 + 1.45, -33.5], pushK(f, 716, 0.0022), { fov: 36 });
const S7b = (f: number) => dolly([1.4, D0 + 1.6, -37.2], [0.4, D0 + 1.5, -33.5], pushK(f, 770, 0.0025), { fov: 34, roll: -0.04 });

// Shot 8 (day): Haarlem Auction Podium (-26, D0, -31) -> cut to silent crowd of 18 traders
const S8a = (f: number) => dolly([-25.2, D0 + 2.2, -37.8], [-26.0, D0 + 2.1, -31.0], pushK(f, 820, 0.0024), { fov: 38 });
const S8b = (f: number) => dolly([-26.6, D0 + 2.2, -29.2], [-26.0, D0 + 1.35, -37.5], pushK(f, 912, 0.0022), { fov: 44 });

// Shot 9 (day): Auctioneer cuts price -> giant red crash arrow plunges -95%
const S9a = (f: number) => dolly([-25.5, D0 + 2.1, -36.5], [-26.0, D0 + 2.1, -31.0], pushK(f, 960, 0.0025), { fov: 36, roll: -0.04 });
const S9b = (f: number) => dolly([-19.5, D0 + 3.2, -41.5], [-26.0, D0 + 2.4, -32.0], pushK(f, 1044, 0.0025, 0.006, 26), { fov: 44, roll: 0.05 });

// Shots 10-11 (shared camera, continuous glide): "Luckily..." -> "Unluckily..."
const S10a = (f: number) => dolly([-25.4, D0 + 1.65, -42.5], [-26.0, D0 + 1.5, -36.5], pushK(f, 1100, 0.002), { fov: 38, roll: -0.03 });
const S11a = (f: number) => dolly([-26.4, D0 + 1.62, -41.1], [-26.0, D0 + 1.5, -36.5], pushK(f, 1170, 0.0022, 0.005, 25), { fov: 35, roll: 0.045 });

// Shot 12 (golden): Musical Chairs courtyard intro (PARK = 64, D0, -56)
const S12a = (f: number) => dolly([PARK[0] + 0.8, D0 + 2.6, PARK[2] - 11.5], [PARK[0], D0 + 1.1, PARK[2]], pushK(f, 1280, 0.0025), { fov: 40 });

// Shot 13 (golden): 20 traders sprinting around 3 chairs
const S13a = (f: number) => {
  const u = clamp01((f - 1375) / 145);
  const ang = -0.35 + 0.65 * u;
  const r = 11.2 - 1.4 * u;
  return { pos: [PARK[0] + Math.sin(ang) * r, D0 + 3.4 - 0.5 * u, PARK[2] - Math.cos(ang) * r] as V3, look: [PARK[0], D0 + 1.25, PARK[2]] as V3, fov: 42, roll: 0.03 };
};
const S13b = (f: number) => dolly([PARK[0] + 4.8, D0 + 5.8, PARK[2] - 9.2], [PARK[0], D0 + 1.0, PARK[2]], pushK(f, 1520, 0.0025, 0.0055, 28), { fov: 44, roll: -0.04 });

// Shot 14 (day): Haarlem Magistrate bench (COURT_AT = 26, D0, -33) hammering 3.5% rule
const S14a = (f: number) => dolly([25.2, D0 + 2.0, -40.2], [26.0, D0 + 1.75, -33.0], pushK(f, 1608, 0.0022), { fov: 38 });
const S14b = (f: number) => dolly([27.4, D0 + 2.05, -38.8], [26.0, D0 + 1.75, -33.0], pushK(f, 1685, 0.0025), { fov: 36, roll: 0.035 });

// Shot 15 (day): Stripes CU -> Scientist magnifying virus -> Sick Onion -> Crane pull-out over Haarlem
const S15a = (f: number) => dolly([0.4, D0 + 1.65, -28.0], [0, D0 + 1.6, -23.0], pushK(f, 1774, 0.0024), { fov: 34 });
const S15b = (f: number) => dolly([1.2, D0 + 1.7, -27.2], [0.2, D0 + 1.65, -23.0], pushK(f, 1845, 0.0026, 0.0055, 25), { fov: 33, roll: -0.035 });
const S15c = (f: number) => dolly([0.2, D0 + 1.6, -28.8], [0, D0 + 1.35, -23.0], pushK(f, 1958, 0.002), { fov: 40, roll: 0.03 });
const CRANE: V3[] = [[4, 8.5, -34], [18, 13.5, -45], [0, 4.5, 4]];
const S15d = (f: number): Shot => {
  const a = S15c(1975), s = glide((f - 1975) / 50), r = 1 - s, [C, B, L] = CRANE;
  return {
    pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 40) + (44 - (a.fov ?? 40)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 46, dur: 22, s: S1b },
    { f: 84, dur: 22, s: S1c },
  ],
  2: [
    { f: 114, s: S2a },
    { f: 165, dur: 26, s: S2b },
  ],
  3: [
    { f: 222, s: S3a },
    { f: 248, dur: 22, s: S3b },
  ],
  4: [
    { f: 326, s: S4a },
    { f: 356, dur: 20, s: rolled(S4a, 0.035) },
  ],
  5: [
    { f: 398, s: S5a },
    { f: 456, dur: 28, s: S5b },
  ],
  6: [
    { f: 552, s: S6a },
    { f: 600, dur: 24, s: S6b },
    { f: 652, dur: 24, s: S6c },
  ],
  7: [
    { f: 716, s: S7a },
    { f: 770, dur: 24, s: S7b },
  ],
  8: [
    { f: 820, s: S8a },
    { f: 912, cut: true, s: S8b },
  ],
  9: [
    { f: 960, s: S9a },
    { f: 1044, cut: true, s: S9b },
  ],
  10: [
    { f: 1100, s: S10a },
    { f: 1170, dur: 20, s: S11a },
  ],
  12: [{ f: 1280, s: S12a }],
  13: [
    { f: 1375, s: S13a },
    { f: 1520, cut: true, s: S13b },
  ],
  14: [
    { f: 1608, s: S14a },
    { f: 1685, dur: 24, s: S14b },
  ],
  15: [
    { f: 1774, s: S15a },
    { f: 1845, dur: 22, s: S15b },
    { f: 1958, cut: true, s: S15c },
    { f: 1975, cut: true, s: S15d },
  ],
};
CAMS[11] = CAMS[10];

// 7-frame sign-flipping impact kicks on dramatic beats
export const KICKS: [number, number][] = [
  [T_BULB_DROP + 0.10, 1.1],
  [T_AUCTION_HIT, 0.8],
  [T_PRICE_CUT, 0.7],
  [T_CRASH, 1.5],
  [GAVEL_HITS[0], 0.7],
  [GAVEL_HITS[1], 0.7],
  [GAVEL_HITS[2], 0.9],
  [T_ONION, 0.8],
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
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m],
    roll: c.roll + a * 0.004,
  };
};

// ---------------- Depth of field table ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 14, focus: () => [0, D0 + 2.1, -25.5] },      // Shot 1: scale sharp, canal town soft
  { f: 114,  cInf: 0 },                                          // Shot 2: establishing aerial sharp
  { f: 222,  cInf: 12, focus: () => [0, D0 + 1.6, -22.2] },      // Shot 3: 10k guilders merchant CU
  { f: 326,  cInf: 10, focus: () => [0, D0 + 1.5, -33.6] },      // Shot 4: vanished flower MS
  { f: 398,  cInf: 12, focus: () => [-4.2, D0 + 0.8, -34.2] },   // Shot 5a: planter box CU
  { f: 456,  dur: 28, cInf: 0 },                                 // Shot 5b: crowd passing slips sharp
  { f: 556,  cInf: 12 },                                         // Shot 6: baker/carpenter/merchant golden MS
  { f: 716,  cInf: 14 },                                         // Shot 7: greater fool CU
  { f: 824,  cInf: 12, focus: () => [-26, D0 + 2.1, -31.0] },    // Shot 8a: auctioneer MS
  { f: 912,  cInf: 0 },                                          // Shot 8b: silent crowd wide
  { f: 960,  cInf: 12, focus: () => [-26, D0 + 2.1, -31.0] },    // Shot 9a: auctioneer cuts price
  { f: 1044, cInf: 0 },                                          // Shot 9b: giant red crash arrow wide
  { f: 1100, cInf: 15, focus: () => [-26, D0 + 1.5, -36.5] },    // Shots 10-11: Luckily / Unluckily CU
  { f: 1284, cInf: 6,  focus: () => [PARK[0], D0 + 1.1, PARK[2]] }, // Shot 12: golden chairs intro
  { f: 1375, cInf: 7,  focus: () => [PARK[0], D0 + 1.2, PARK[2]] }, // Shot 13a: sprinting orbit
  { f: 1520, cInf: 0 },                                          // Shot 13b: high wide 20 runners
  { f: 1612, cInf: 11, focus: () => [26, D0 + 1.8, -33.0] },     // Shot 14: Magistrate court MS
  { f: 1778, cInf: 14, focus: () => [0, D0 + 1.6, -23.0] },      // Shot 15a-b: stripes & virus CU
  { f: 1958, cInf: 0 },                                          // Shot 15c-d: sick onion & crane out sharp
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// ---------------- Foreground framing objects (outside sight-line culler) ----------------
export type Fg = { a: number; b: number; kind: "crate" | "flowerpot" | "bush"; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  // Shot 7: ignored blooming tulip pot sitting in the lower-left foreground (~2.4 m from lens)
  { a: 716, b: 824, kind: "flowerpot", pos: [-1.75, D0, -35.8], s: 1.05, yaw: 0.3 },
  // Shot 12: soft golden bush in bottom-right corner of courtyard
  { a: 1284, b: 1375, kind: "bush", pos: [PARK[0] + 2.2, D0, PARK[2] - 7.8], s: 1.15, yaw: 0.5 },
  // Shot 14: wooden crate in bottom-left corner of court shot
  { a: 1612, b: 1778, kind: "crate", pos: [23.8, D0, -37.2], s: 0.85, yaw: 0.4 },
];
