// 2D cartoon cast for "The Flower That Bought a Mansion" (1637 Dutch Tulip Mania) + 2D effects.
// Uses the exact measured character construction from references/reports/characters.md:
//   - superellipse bean heads (H/W 0.94, pointed crown 1.75, full jaw 2.3, chin taper -0.12, side bulge)
//   - plum thick-thin ink ring (#241726) weighted away from the light, soft painted crescents
//   - 3.5 HH adults, single-stroke limbs with ink-dot hands, deadpan lidded eyes, no blush, no catchlights
// Design space: 600 x 1000 units, soles at y = 975.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type HatKind = "dutch" | "tall_dutch" | "toque" | "cap" | "judge" | "hair" | "bonnet" | null;
export type Outfit = {
  jacket: string;
  pants: string;
  boots: string;
  hat?: HatKind;
  hatCol?: string;
  ruff?: boolean;
  apron?: string;
  buttons?: string;
  sash?: string;
  moustache?: string;
  glasses?: boolean;
  skin?: string;
  hair?: string;
  dress?: string;
  build?: Build;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#d8a47c"];
export const MERCHANT = (v = 0): Outfit => {
  const coats = ["#2c3e68", "#6b2d46", "#2f5f54", "#4b3869", "#7d452a", "#364659"];
  return {
    jacket: coats[v % coats.length],
    pants: "#2d3038",
    boots: INK,
    hat: v % 3 === 0 ? "tall_dutch" : "dutch",
    hatCol: "#2b2833",
    ruff: true,
    buttons: "#e8c45a",
    skin: SKINS[v % SKINS.length],
    moustache: v % 2 === 0 ? "#4a3020" : undefined,
    build: v % 4 === 1 ? "stout" : "adult",
  };
};
export const BAKER: Outfit = {
  jacket: "#e8dfd0", pants: "#464d59", boots: "#4a3426", hat: "toque", apron: "#f7f3eb",
  buttons: "#9a8a78", skin: SKIN, moustache: "#7a5234", build: "stout",
};
export const CARPENTER: Outfit = {
  jacket: "#3f6fb5", pants: "#3d4440", boots: "#4a3426", hat: "cap", hatCol: "#8a5a34",
  apron: "#b87a44", skin: SKINS[1], build: "adult",
};
export const AUCTIONEER: Outfit = {
  jacket: "#9c3238", pants: "#2b2933", boots: INK, hat: "tall_dutch", hatCol: "#26232e",
  ruff: true, buttons: "#f0c850", sash: "#e0b044", skin: SKIN, moustache: "#2d201a", build: "stout",
};
export const MAGISTRATE: Outfit = {
  jacket: "#7d242c", pants: "#26222c", boots: INK, hat: "judge", hatCol: "#26222c",
  ruff: true, buttons: "#e8c45a", skin: SKINS[2], moustache: "#8c8690", build: "stout",
};
export const SCIENTIST: Outfit = {
  jacket: "#3b6e6c", pants: "#383e48", boots: "#4a3426", hat: "hair", hair: "#6b5542",
  glasses: true, buttons: "#d6ceb8", skin: SKIN, build: "adult",
};
export const TRADER = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#b55a3c", "#4d7a42", "#7b5ac9", "#2f5f6a", "#8c3b4a", "#c98a38", "#3a4a6e"];
  const o: Outfit = {
    jacket: coats[v % coats.length], pants: "#373c4a", boots: "#3a281d",
    skin: SKINS[v % 4], buttons: "#d9c68c",
  };
  if (v % 5 === 2) return { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] };
  if (v % 3 === 0) return { ...o, hat: "dutch", hatCol: "#2e2a36", ruff: v % 2 === 0, moustache: "#4a3020" };
  return { ...o, hat: "cap", hatCol: shade(o.jacket, 0.78) };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};
const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces (14 expressions) ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "smug" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "skeptic";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  smug: { eye: ["lid", "lid"], brow: [-2, 2], mouth: "smirk" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  skeptic: { eye: ["lid", "dot"], brow: [-4, 2], mouth: "dash" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};
const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
  }
};

const faceFront = (
  p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number,
  brim: boolean, skin: string, moustache?: string, stout = false, glasses = false
) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 11 * u, 11 * u, "rgba(220,240,255,0.28)", 2.8 * u);
    p.stroke([[fx - 2 * u, ey], [fx + 2 * u, ey]], 2.8 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, glasses = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  if (glasses) p.ell(ex, ey, 10 * u, 10 * u, "rgba(220,240,255,0.28)", 2.6 * u);
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- 1637 Dutch hats ----------------
const BONNET = "#efe6d0", BONNET_BRIM = "#dfd2b2";
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5));
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "dutch" || o.hat === "tall_dutch") {
    const tall = o.hat === "tall_dutch", yb = crown + 0.24 * HH, ht = (tall ? 0.68 : 0.48) * HH;
    const wb = 36 * u, wt = (tall ? 30 : 34) * u, col = o.hatCol ?? "#2c2836";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wb, yb - 0.1 * HH], [cx + wb, yb - 0.1 * HH]]), "#d9b04a", 0.1 * HH, 0.9 * u));
    p.poly(body, null, ow);
    // gold buckle on the band
    const [bx, by] = R([[cx + 3 * u * facing, yb - 0.1 * HH]])[0];
    p.poly(rrect(bx - 7 * u, by - 5.5 * u, bx + 7 * u, by + 5.5 * u, 2 * u), "#f0c850", 2 * u);
    const [brx, bry] = R([[cx, yb + 2 * u]])[0];
    p.ell(brx, bry, 0.56 * W, 0.06 * HH, "#1e1b24", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "toque") {
    const yb = crown + 0.24 * HH;
    const band = R([...sag(yb, 40 * u).reverse(), [cx - 42 * u, yb - 24 * u], [cx + 42 * u, yb - 24 * u]]);
    p.shadedFill(band, "#f7f3eb", "#dcd4c6", light, 42 * u);
    for (const [dx, dy, radp] of [[-26, -34, 24], [0, -44, 30], [26, -34, 24]] as const) {
      const [px, py] = R([[cx + dx * u, yb + dy * u]])[0];
      p.ell(px, py, radp * u, radp * 0.9 * u, "#fbf8f1", ow);
    }
    p.poly(band, null, ow);
  } else if (o.hat === "judge") {
    const yb = crown + 0.25 * HH;
    const body = R([[cx - 46 * u, yb], [cx + 46 * u, yb], [cx + 50 * u, yb - 32 * u], [cx, yb - 44 * u], [cx - 50 * u, yb - 32 * u]]);
    p.shadedFill(body, "#2c2432", "#1a1520", light, 48 * u);
    p.poly(body, null, ow);
    const [tx, ty] = R([[cx, yb - 46 * u]])[0];
    p.ell(tx, ty, 7 * u, 7 * u, "#c83b3b", 2 * u);
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") {
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? (o.hatCol ?? "#8a5a34") : (o.hair ?? "#5a3b2a");
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 68 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
  }
};

// ---------------- held props ----------------
export type Prop =
  | null
  | "tulip"
  | "bulb"
  | "slip"
  | "slip_crumpled"
  | "purse"
  | "magnifier"
  | "sick_onion"
  | "point_right"
  | ["gavel", number];

const drawTulipAt = (p: Pen, x: number, y: number, s: number) => {
  // stem + leaves
  p.stroke([[x, y + 8 * s], [x, y - 34 * s]], 4.5 * s, "#2d7a42");
  p.poly([[x, y - 6 * s], [x - 16 * s, y - 22 * s], [x - 4 * s, y - 18 * s]], "#3c944c", 2 * s);
  p.poly([[x, y - 10 * s], [x + 15 * s, y - 24 * s], [x + 4 * s, y - 18 * s]], "#3c944c", 2 * s);
  // Semper Augustus red-and-white flame petals
  const cup = ellPts(x, y - 48 * s, 18 * s, 22 * s, 0, 360, 0, 28);
  p.poly(cup, "#fbf7f0", 3 * s);
  p.clip(cup, () => {
    for (const dx of [-11, -3, 5, 12]) {
      p.poly([[x + dx * s, y - 24 * s], [x + (dx - 3) * s, y - 68 * s], [x + (dx + 3) * s, y - 64 * s]], "#d42b38", 0);
    }
  });
  p.poly(cup, null, 3 * s);
};

const drawSlipAt = (p: Pen, x: number, y: number, s: number, crumpled = false) => {
  if (crumpled) {
    const pts: P2[] = [[x - 16 * s, y - 10 * s], [x - 4 * s, y - 18 * s], [x + 14 * s, y - 12 * s], [x + 18 * s, y + 6 * s], [x + 2 * s, y + 14 * s], [x - 14 * s, y + 8 * s]];
    p.poly(pts, "#e8dec4", 2.6 * s);
    p.stroke([[x - 8 * s, y - 4 * s], [x + 6 * s, y + 2 * s]], 1.8 * s);
    p.stroke([[x - 4 * s, y + 6 * s], [x + 8 * s, y - 6 * s]], 1.8 * s);
  } else {
    const pts = rotPts([[x - 18 * s, y - 24 * s], [x + 18 * s, y - 24 * s], [x + 18 * s, y + 20 * s], [x - 18 * s, y + 20 * s]], -0.18, x, y);
    p.poly(pts, "#f7eed6", 2.8 * s);
    for (const dy of [-12, -4, 4]) {
      const a = rotAbout([x - 10 * s, y + dy * s], -0.18, [x, y]);
      const b = rotAbout([x + 10 * s, y + dy * s], -0.18, [x, y]);
      p.stroke([a, b], 2 * s, "#786858");
    }
    const seal = rotAbout([x + 8 * s, y + 12 * s], -0.18, [x, y]);
    p.dot(seal[0], seal[1], 5.5 * s, "#c82e36");
  }
};

// ---------------- bodies ----------------
const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "walk" | "stand" | "sit" | "shrug"; look?: number; blink?: boolean | number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, blink = false, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  const bob = mode === "walk" ? 0.025 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const legCol = mix(o.pants, INK, 0.55), armCol = mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;

  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "walk" ? 55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * 15 * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }

  const sway = mode === "walk" ? 1.5 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit";
  const T: Blob = {
    a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12, asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7,
  };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "walk" ? Math.sin(two * phase) : 0;
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "sit") {
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  } else if (mode === "shrug") {
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 10 * u), sh(side)[1] + 0.35 * HH], [tcx + side * (1.4 * T.a + 22 * u), sh(side)[1] + 0.15 * HH]], front: true });
  } else {
    arms.push({ pts: hang(-1, -sw), front: false });
    if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "tulip" || prop === "bulb" || prop === "slip" || prop === "slip_crumpled" || prop === "purse" || prop === "magnifier" || prop === "sick_onion") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.12 * T.a + 8 * u, S[1] + 0.35 * HH], [tcx + 1.15 * T.a + 16 * u, S[1] + 0.05 * HH]], front: true });
    } else if (prop === "point_right") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.3 * T.a + 18 * u, S[1] + 0.08 * HH], [tcx + 1.65 * T.a + 38 * u, S[1] + 0.02 * HH]], front: true });
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else {
      arms.push({ pts: hang(1, sw), front: false });
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.apron) {
        p.poly([[tcx - 0.72 * T.a, chin + 0.22 * HH], [tcx + 0.72 * T.a, chin + 0.22 * HH], [tcx + 0.85 * T.a, torsoBot + 10], [tcx - 0.85 * T.a, torsoBot + 10]], o.apron, 2 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.18 * HH + i * 0.2 * HH;
        if (o.apron || (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH)) continue;
        p.dot(tcx + 2 * u * facing, y, 3 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    p.inkRing(tp, ow, thick);
    if (o.ruff) {
      // crisp white Dutch ruff collar under the chin
      p.ell(tcx, chin + 0.05 * HH, 0.62 * T.a, 0.12 * HH, "#faf7f0", 2.6 * u);
    }
  }

  for (const a of arms) if (a.front) {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (prop === "tulip") { drawTulipAt(p, hx, hy, u * 0.9); p.dot(hx, hy, 5.5 * u); }
    else if (prop === "bulb") {
      p.ell(hx, hy - 14 * u, 16 * u, 18 * u, "#c48446", 3 * u);
      p.poly([[hx - 8 * u, hy - 30 * u], [hx, hy - 44 * u], [hx + 8 * u, hy - 30 * u]], "#4c9a37", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "slip" || prop === "slip_crumpled") {
      drawSlipAt(p, hx, hy - 14 * u, u * 1.15, prop === "slip_crumpled");
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "purse") {
      p.ell(hx, hy + 16 * u, 16 * u, 18 * u, "#c9964c", 3 * u);
      p.band([[hx - 10 * u, hy + 2 * u], [hx + 10 * u, hy + 2 * u]], "#8a5224", 4 * u, 1.5 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "magnifier") {
      p.band([[hx, hy + 4 * u], [hx + 18 * u, hy - 18 * u]], "#6e4628", 5 * u, 1.5 * u, "round");
      p.ell(hx + 30 * u, hy - 32 * u, 19 * u, 19 * u, "rgba(190,235,255,0.45)", 4.5 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "sick_onion") {
      p.ell(hx, hy - 14 * u, 17 * u, 16 * u, "#98ab58", 3 * u);
      p.stroke([[hx - 6 * u, hy - 28 * u], [hx - 16 * u, hy - 18 * u]], 4 * u, "#667834");
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#7a4a24", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 16 * u, hy - 58 * u], [hx + 16 * u, hy - 58 * u], [hx + 16 * u, hy - 40 * u], [hx - 16 * u, hy - 40 * u]]), "#5c341a", 2.6 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }

  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", !!o.glasses);
  p.rot = null;
};

// ---------------- side profile with analytical 2-bone IK ----------------
export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "run" | "walk" | "stand"; blink?: boolean | number; stride?: number;
  light?: number; seed?: number; prop?: "slip" | "tulip" | null;
};
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "walk", blink = false, stride = 1, light = DEF_LIGHT, seed = 1, prop = null } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;

  if (mode === "walk" || mode === "run") {
    const running = mode === "run";
    const S = (running ? 430 : 340) * stride, liftH = running ? 115 : 46;
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5;
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - (running ? 0.08 : 0.035) * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x)) - (running ? 26 * Math.abs(Math.sin(two * phase)) : 0);
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(38 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = (running ? 13 : 4) + 3 * Math.cos(2 * two * phase);
    nearFwd = nL.x / Math.max(1, S / 2);
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }

  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }

  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5];
    const a2 = ang + rad(mode === "run" ? 45 : 16) * (mode === "run" ? 1 : Math.sign(ang || 1));
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const ampArm = mode === "run" ? 48 : 30;
  const near = prop ? ([S, [S[0] + 14 * u, S[1] + 0.35 * HH], [S[0] + 38 * u, S[1] + 0.22 * HH]] as [P2, P2, P2]) : swingArm(rad(-ampArm) * nearFwd);
  const far = mode !== "stand" ? swingArm(rad(ampArm) * nearFwd) : null;
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.inkRing(tp, ow, thick);
  if (o.ruff) p.ell(tcx + 4 * u, chin + 0.05 * HH, 0.52 * T.a, 0.11 * HH, "#faf7f0", 2.4 * u);
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol);
  if (prop === "slip") drawSlipAt(p, near[2][0] + 6 * u, near[2][1] - 10 * u, u * 1.1);
  if (prop === "tulip") drawTulipAt(p, near[2][0], near[2][1], u * 0.9);
  p.dot(near[2][0], near[2][1], 5.5 * u);

  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", !!o.glasses);
  p.rot = null;
};

// ---------------- 2D FX sprites ----------------
export const fxNote = (p: Pen, kind: number, col = "#241726") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

export const fxBurst = (p: Pen, t: number, col = "#fff099", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 6; i++) {
    const a = rad(i * 60 + 18), d = 35 + 85 * t, r = (42 + 18 * (i % 2)) * (1 - 0.55 * t);
    p.ell(150 + d * Math.cos(a), 150 + d * Math.sin(a), r, r * 0.85, `rgba(246,240,228,${(1 - t).toFixed(3)})`, 0);
  }
};

export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** floating paper promise slip (260 x 300) */
export const fxSlip = (p: Pen, stamped = false) => {
  p.poly(rrect(36, 26, 224, 274, 14), "#f7eed6", 9);
  for (const y of [76, 114, 152, 190]) p.stroke([[72, y], [188, y]], 8, "#8c7a66");
  p.ell(176, 232, 22, 22, "#c82e36", 6);
  if (stamped) {
    for (const [a, b] of [[[52, 52], [208, 248]], [[208, 52], [52, 248]]] as [P2, P2][]) {
      p.stroke([a, b], 26, "#ffffff");
      p.stroke([a, b], 18, "#d42b2b");
    }
  }
};

/** gleaming gold coin (200 x 200) */
export const fxCoin = (p: Pen) => {
  p.ell(100, 100, 72, 72, "#f2c440", 9);
  p.ell(100, 100, 52, 52, "#ffd85e", 4);
  p.poly([[100, 62], [116, 100], [100, 138], [84, 100]], "#e0a224", 4);
};

/** cartoon green mosaic virus germ (260 x 260) */
export const fxVirus = (p: Pen, phase: number) => {
  const c = 130;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + phase * 0.5;
    const x1 = c + Math.cos(a) * 62, y1 = c + Math.sin(a) * 62;
    const x2 = c + Math.cos(a) * 96, y2 = c + Math.sin(a) * 96;
    p.stroke([[x1, y1], [x2, y2]], 12, "#5cb83c");
    p.ell(x2, y2, 13, 13, "#7ad64b", 6);
  }
  p.ell(c, c, 64, 62, "#6ec942", 9);
  // mischievous eyes + grin
  p.ell(c - 18, c - 8, 9, 11, INK, 0);
  p.ell(c + 18, c - 8, 9, 11, INK, 0);
  p.stroke([[c - 28, c - 24], [c - 8, c - 18]], 6);
  p.stroke([[c + 28, c - 24], [c + 8, c - 18]], 6);
  p.arc(c, c + 8, 22, 14, 15, 165, 7);
};

/** giant striped Semper Augustus tulip close-up sprite (400 x 500) */
export const fxHeroTulip = (p: Pen, sick = false) => {
  if (sick) {
    // pathetic sick droopy onion bulb with green spots & stink lines
    p.poly([[200, 210], [186, 140], [130, 175], [166, 220]], "#788f42", 8);
    p.poly([[200, 210], [220, 148], [272, 188], [234, 224]], "#677d38", 8);
    p.ell(200, 320, 108, 96, "#a6b562", 11);
    p.ell(160, 295, 22, 18, "#758f3e", 0);
    p.ell(235, 338, 26, 20, "#758f3e", 0);
    p.ell(190, 360, 16, 14, "#758f3e", 0);
    // sad face on the sick onion
    p.stroke([[162, 308], [186, 318]], 8); p.stroke([[238, 308], [214, 318]], 8);
    p.arc(200, 362, 22, 14, 200, 340, 8);
    // wavy green stink fumes
    for (const dx of [-55, 0, 55]) {
      p.stroke([[200 + dx, 120], [200 + dx - 12, 85], [200 + dx + 12, 55], [200 + dx, 26]], 7, "#6bb844");
    }
    return;
  }
  // lush striped Semper Augustus tulip rising from a bulb
  p.stroke([[200, 440], [200, 210]], 16, "#2c7c42");
  p.poly([[200, 410], [115, 310], [165, 355]], "#3d964d", 9);
  p.poly([[200, 395], [285, 300], [235, 345]], "#3d964d", 9);
  p.ell(200, 438, 52, 42, "#c6894b", 9);
  const cup = ellPts(200, 168, 92, 110, 0, 360, 0, 40);
  p.poly(cup, "#fdf9f2", 10);
  p.clip(cup, () => {
    for (const dx of [-58, -24, 8, 42, 68]) {
      p.poly([[200 + dx, 280], [200 + dx - 16, 56], [200 + dx + 18, 68]], "#d62938", 0);
    }
  });
  p.poly(cup, null, 10);
};

/** text-free Haarlem auction price board (700 x 520): tulip pictogram + rising or crashing arrow */
export const fxAuctionBoard = (p: Pen, crashed: boolean) => {
  p.poly(rrect(16, 16, 684, 504, 34), "#f6ecd2", 0);
  p.poly(rrect(16, 16, 684, 504, 34), null, 14);
  // small tulip pictogram top-left
  drawTulipAt(p, 130, 220, 2.2);
  // price graph line
  if (!crashed) {
    p.stroke([[220, 400], [330, 350], [430, 250], [560, 110]], 22, "#2f8f46");
    p.poly([[585, 85], [515, 95], [570, 155]], "#2f8f46", 8);
  } else {
    p.stroke([[220, 150], [340, 130], [420, 260], [540, 420]], 24, "#d42b2b");
    p.poly([[565, 448], [565, 378], [500, 430]], "#d42b2b", 8);
  }
};

/** text-free court settlement sign (700 x 520): tulip contract with big red X */
export const fxCourtSign = (p: Pen) => {
  p.poly(rrect(16, 16, 684, 504, 34), "#f6ecd2", 0);
  p.poly(rrect(16, 16, 684, 504, 34), null, 14);
  // paper contract pictogram
  p.poly(rrect(190, 74, 510, 446, 20), "#fffaf0", 11);
  for (const y of [150, 210, 270, 330]) p.stroke([[245, y], [455, y]], 12, "#8c7a66");
  p.ell(430, 390, 28, 28, "#c82e36", 8);
  for (const [a, b] of [[[110, 80], [590, 440]], [[590, 80], [110, 440]]] as [P2, P2][]) {
    p.stroke([a, b], 56, "#ffffff");
    p.stroke([a, b], 40, "#d42f2f");
  }
};

/** rising green arrow / crashing red arrow (360 x 480) */
export const fxArrow = (p: Pen, up: boolean) => {
  const col = up ? "#34a84e" : "#db2e2e";
  if (up) {
    p.poly([[180, 40], [310, 190], [235, 190], [235, 440], [125, 440], [125, 190], [50, 190]], col, 12);
  } else {
    p.poly([[180, 440], [310, 290], [235, 290], [235, 40], [125, 40], [125, 290], [50, 290]], col, 12);
  }
};

export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};
