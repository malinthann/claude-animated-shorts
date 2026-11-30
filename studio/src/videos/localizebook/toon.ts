// Modern 2026 Cambodian SME 2D cartoon cast + 2D UI/FX sprites for LocalizeBook (localizebook.com).
// Uses the exact measured bean-head character construction from references/reports/characters.md:
//   - superellipse heads (H/W 0.94, pointed crown 1.75, full jaw 2.3, chin taper -0.12)
//   - plum thick-thin ink ring (#241726) weighted away from light, soft painted crescents
//   - 3.5 HH adults, single-stroke limbs, ink-dot hands, deadpan lidded default eyes, no blush/catchlights
export const INK = "#241726";
export const SKIN = "#f8d4b0";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout";
export type HairKind = "short" | "bob" | "ponytail" | "cap" | "spiky";
export type Outfit = {
  jacket: string;
  pants: string;
  boots: string;
  hair: HairKind;
  hairCol: string;
  capCol?: string;
  apron?: string;
  collar?: string;
  glasses?: boolean;
  skin?: string;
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
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const SKINS = ["#f6d0ab", "#eec298", "#f9dbc0", "#e2b285"];

/** Main protagonist: modern Phnom Penh shop owner */
export const OWNER: Outfit = {
  jacket: "#1c7c7d", pants: "#2e3645", boots: "#f4f1ea",
  hair: "short", hairCol: "#231c26", apron: "#f2e7d0", collar: "#ffffff", skin: SKINS[0], build: "adult",
};
/** Smart 2026 SME owner (upgraded blazer look for LocalizeBook beats) */
export const OWNER_PRO: Outfit = {
  jacket: "#1f5a96", pants: "#272f3d", boots: "#231c26",
  hair: "short", hairCol: "#231c26", collar: "#ffffff", skin: SKINS[0], build: "adult",
};
export const SUPPLIER: Outfit = {
  jacket: "#e07a32", pants: "#384152", boots: "#3b2c22",
  hair: "cap", hairCol: "#231c26", capCol: "#2d4c7a", skin: SKINS[1], build: "stout",
};
export const ADVISOR: Outfit = {
  jacket: "#24497a", pants: "#262c38", boots: "#241726",
  hair: "bob", hairCol: "#231c26", collar: "#ffffff", glasses: true, skin: SKINS[2], build: "adult",
};
export const CUSTOMER = (v = 0): Outfit => {
  const tops = ["#e05a68", "#3b82c4", "#e89d38", "#6d59b8", "#3fa362", "#d96c4a", "#2f8c96"];
  const hairs: HairKind[] = ["bob", "short", "ponytail", "spiky", "bob", "cap", "short"];
  return {
    jacket: tops[v % tops.length],
    pants: "#323846",
    boots: "#f2efe8",
    hair: hairs[v % hairs.length],
    hairCol: "#231c26",
    capCol: "#c83b3b",
    skin: SKINS[v % SKINS.length],
    dress: v % 3 === 0 ? tops[(v + 2) % tops.length] : undefined,
  };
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

export type Expr = "neutral" | "stern" | "grin" | "laugh" | "tired" | "nervous" | "shock" | "relief" | "dazed" | "pained" | "smile" | "smile_closed" | "skeptic";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "O" | "wave" | "teeth";
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  tired: { eye: ["slit", "slit"], brow: [-2, 3], mouth: "wave" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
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
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
  }
};

const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, skin: string, glasses = false) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    eye(p, kind, x, ey, u, side, look, skin);
    const [dI, dO] = F.brow, by = ey - 19 * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 11 * u, 11 * u, "rgba(220,240,255,0.28)", 2.8 * u);
    p.stroke([[fx - 2 * u, ey], [fx + 2 * u, ey]], 2.8 * u);
  }
  mouth(p, F.mouth, cx + 8 * u * facing, cy + 20 * u, u);
  if (expr === "nervous" || expr === "tired") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

const hairBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number) => {
  if (o.hair !== "bob" && o.hair !== "ponytail") return;
  if (o.hair === "bob") {
    const bb = blobPts(cx, hc + 0.14 * H.b, { ...H, a: H.a * 1.15, b: H.b * 1.14, asym: 0, egg: 0.08, seed: H.seed + 3 });
    p.shadedFill(bb, o.hairCol, mul(o.hairCol, SH_FELT), light, H.a * 1.15);
    p.inkRing(bb, ow * 0.85, thick);
  } else {
    p.ell(cx + H.a * 0.92, hc - 0.15 * H.b, H.a * 0.34, H.b * 0.48, o.hairCol, ow * 0.85, 0, 360, 20);
  }
};

const hairOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const cut = crown + (o.hair === "cap" ? 0.32 : 0.40) * HH;
  const keep = (_x: number, y: number) => y < cut;
  const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
  const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
    .map(([x, y]) => [cx + (x - cx) * 1.04, hc + (y - hc) * 1.04] as P2);
  if (arc.length < 3) return;
  if (o.hair !== "cap") {
    const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
    for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 5 * u : 0)]);
  }
  const col = o.hair === "cap" ? (o.capCol ?? "#2d4c7a") : o.hairCol;
  p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
  p.poly(arc, null, ow);
  if (o.hair === "cap") {
    const s = facing || 1;
    p.ell(cx + s * 6 * u, cut + 1.5 * u, 34 * u, 0.065 * HH, shade(col, 0.8), ow, 0, 180, (H.rot * 180) / Math.PI);
  }
  if (o.hair === "spiky") {
    for (const dx of [-18, 0, 18]) p.poly([[cx + (dx - 8) * u, crown + 6 * u], [cx + dx * u, crown - 14 * u], [cx + (dx + 8) * u, crown + 6 * u]], col, ow * 0.7);
  }
};

// ---------------- held modern props ----------------
export type Prop = null | "phone_green" | "phone_red" | "receipts" | "bag" | "box" | "coffee" | "bill_red" | "thumbs_up";

const drawProp = (p: Pen, prop: Prop, hx: number, hy: number, u: number) => {
  if (prop === "phone_green" || prop === "phone_red") {
    p.poly(rrect(hx - 15 * u, hy - 34 * u, hx + 15 * u, hy + 10 * u, 5 * u), "#232836", 2.8 * u);
    p.poly(rrect(hx - 12 * u, hy - 29 * u, hx + 12 * u, hy + 4 * u, 2 * u), prop === "phone_green" ? "#34c77b" : "#e84545", 0);
    if (prop === "phone_green") {
      p.stroke([[hx - 7 * u, hy - 8 * u], [hx - 2 * u, hy - 14 * u], [hx + 3 * u, hy - 11 * u], [hx + 8 * u, hy - 22 * u]], 2.6 * u, WHITE);
    } else {
      p.ell(hx, hy - 12 * u, 6 * u, 8 * u, null, 2.8 * u);
    }
  } else if (prop === "receipts") {
    for (const [dx, dy, ang] of [[-8, -14, -0.25], [2, -18, 0.05], [10, -12, 0.28]] as const) {
      const pts = rotPts([[hx + (dx - 13) * u, hy + (dy - 18) * u], [hx + (dx + 13) * u, hy + (dy - 18) * u],
        [hx + (dx + 13) * u, hy + (dy + 14) * u], [hx + (dx - 13) * u, hy + (dy + 14) * u]], ang, hx + dx * u, hy + dy * u);
      p.poly(pts, "#faf5e6", 2.2 * u);
    }
  } else if (prop === "bag") {
    p.poly(rrect(hx - 18 * u, hy + 4 * u, hx + 18 * u, hy + 42 * u, 4 * u), "#e07a32", 2.6 * u);
    p.arc(hx, hy + 4 * u, 9 * u, 10 * u, 180, 360, 2.5 * u);
  } else if (prop === "box") {
    p.poly(rrect(hx - 22 * u, hy - 24 * u, hx + 22 * u, hy + 16 * u, 4 * u), "#cf9b5e", 2.8 * u);
    p.stroke([[hx - 22 * u, hy - 4 * u], [hx + 22 * u, hy - 4 * u]], 2.2 * u, "#8f6234");
  } else if (prop === "coffee") {
    p.poly([[hx - 10 * u, hy - 18 * u], [hx + 10 * u, hy - 18 * u], [hx + 7 * u, hy + 10 * u], [hx - 7 * u, hy + 10 * u]], "#f7f3eb", 2.4 * u);
    p.poly(rrect(hx - 12 * u, hy - 23 * u, hx + 12 * u, hy - 16 * u, 2 * u), "#3b2c26", 2 * u);
  } else if (prop === "bill_red") {
    p.poly(rrect(hx - 16 * u, hy - 26 * u, hx + 16 * u, hy + 12 * u, 3 * u), "#ffe4e4", 2.6 * u);
    p.stroke([[hx - 9 * u, hy - 14 * u], [hx + 9 * u, hy - 14 * u]], 2.4 * u, "#d42b2b");
    p.stroke([[hx - 9 * u, hy - 4 * u], [hx + 5 * u, hy - 4 * u]], 2.4 * u, "#d42b2b");
  }
};

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "walk" | "stand" | "sit" | "panic" | "celebrate"; look?: number; blink?: boolean | number;
  prop?: Prop; tilt?: number; headTilt?: number; light?: number; facing?: -1 | 0 | 1; seed?: number;
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "stand", look = 0, blink = false, prop = null, tilt = 0, headTilt = 0,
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
  if (mode === "panic") {
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.3 * T.a + 14 * u), sh(side)[1] - 0.12 * HH], [tcx + side * (1.15 * T.a + 8 * u), hc - 0.1 * HH]], front: true });
  } else if (mode === "celebrate") {
    for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.25 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.35 * T.a + 20 * u), hc - 0.45 * HH]], front: false });
  } else {
    arms.push({ pts: hang(-1, -sw), front: false });
    if (prop) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.12 * T.a + 8 * u, S[1] + 0.35 * HH], [tcx + 1.18 * T.a + 18 * u, S[1] + 0.04 * HH]], front: true });
    } else {
      arms.push({ pts: hang(1, sw), front: false });
    }
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  for (const a of arms) if (!a.front) drawArm(a);

  if (o.dress && mode !== "sit") {
    const D: Blob = { a: 0.5 * W * 0.96, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.32, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress, mul(o.dress, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.apron) p.poly([[tcx - 0.72 * T.a, chin + 0.22 * HH], [tcx + 0.72 * T.a, chin + 0.22 * HH], [tcx + 0.85 * T.a, torsoBot + 10], [tcx - 0.85 * T.a, torsoBot + 10]], o.apron, 2 * u);
      if (o.collar) p.poly([[tcx - 0.36 * T.a, chin - 2 * u], [tcx + 0.36 * T.a, chin - 2 * u], [tcx, chin + 0.26 * HH]], o.collar, 2 * u);
    });
    p.inkRing(tp, ow, thick);
  }

  for (const a of arms) if (a.front) {
    drawArm(a);
    if (prop && a === arms[arms.length - 1]) {
      drawProp(p, prop, a.pts[2][0], a.pts[2][1], u);
      p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u);
    }
  }

  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hairBehind(p, o, H, 300, hc, light, thick, ow);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hairOn(p, o, hp, H, 300, hc, light, seed, facing);
  faceFront(p, 300, hc, W, expr, facing, look, lid, skin, !!o.glasses);
  p.rot = null;
};

// ---------------- 2D FX & Modern UI Cards ----------------
export const fxBurst = (p: Pen, t: number, col = "#fff099", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

export const fxReceipt = (p: Pen, red = false) => {
  p.poly(rrect(36, 20, 224, 280, 10), red ? "#ffe8e8" : "#faf5e6", 9);
  for (const y of [68, 104, 140, 176, 212]) p.stroke([[70, y], [190, y]], 8, red ? "#d43b3b" : "#8c8276");
  p.stroke([[125, 246], [190, 246]], 12, red ? "#d42b2b" : "#3a8c52");
};

export const fxCoin = (p: Pen) => {
  p.ell(100, 100, 72, 72, "#f2c440", 9);
  p.ell(100, 100, 52, 52, "#ffd85e", 4);
  p.poly([[100, 62], [116, 100], [100, 138], [84, 100]], "#e0a224", 4);
};

/** Empty bank / $0 alert card (440 x 340) */
export const fxEmptyBank = (p: Pen) => {
  const g = p.g;
  p.poly(rrect(16, 16, 424, 324, 28), "#fff5f5", 12);
  p.poly(rrect(16, 16, 424, 92, 24), "#d93636", 10);
  // red warning triangle left
  p.poly([[74, 250], [134, 146], [194, 250]], "#ffca3a", 9);
  p.stroke([[134, 182], [134, 216]], 12, INK);
  p.dot(134, 234, 7, INK);
  // big bold "$0" on right
  g.fillStyle = "#d93636";
  g.font = "900 108px -apple-system, BlinkMacSystemFont, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("$0", 305, 206);
};

/** Chaotic messy spreadsheet card (460 x 340) */
export const fxMessyExcel = (p: Pen) => {
  p.poly(rrect(16, 16, 444, 324, 22), "#f4f7f2", 12);
  p.poly(rrect(16, 16, 444, 72, 18), "#227a48", 10);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = 36 + c * 98, y = 104 + r * 52;
    const err = (r + c) % 3 === 1;
    p.poly(rrect(x, y, x + 88, y + 40, 6), err ? "#ffd4d4" : "#ffffff", 4);
    p.stroke([[x + 14, y + 20], [x + 74, y + 20]], 6, err ? "#d93636" : "#8c96a4");
  }
  // big red X error overlay
  for (const [a, b] of [[[310, 120], [410, 220]], [[410, 120], [310, 220]]] as [P2, P2][]) {
    p.stroke([a, b], 26, WHITE);
    p.stroke([a, b], 16, "#e03131");
  }
};

/** Missing stock ? icon (260 x 260) */
export const fxQuestion = (p: Pen) => {
  p.ell(130, 130, 96, 96, "#ffca3a", 11);
  p.g.fillStyle = INK;
  p.g.font = "900 130px -apple-system, BlinkMacSystemFont, sans-serif";
  p.g.textAlign = "center"; p.g.textBaseline = "middle";
  p.g.fillText("?", 130, 138);
};

/** Hazard warning cone/sign icon for driving-without-headlights analogy (300 x 300) */
export const fxHazard = (p: Pen) => {
  p.poly([[150, 30], [274, 256], [26, 256]], "#ffca3a", 12);
  p.stroke([[150, 108], [150, 182]], 22, INK);
  p.dot(150, 220, 14, INK);
};

/** Clean LocalizeBook Cloud Dashboard UI card (680 x 500) */
export const fxDashboard = (p: Pen, step = 1) => {
  const g = p.g;
  p.poly(rrect(16, 16, 664, 484, 30), "#ffffff", 14);
  // brand blue-teal top bar
  p.poly(rrect(16, 16, 664, 104, 26), "#1466b8", 12);
  // cloud + book icon on top bar
  p.ell(76, 68, 28, 20, "#4ce0a0", 6);
  p.ell(100, 62, 24, 22, "#4ce0a0", 6);
  g.fillStyle = "#ffffff";
  g.font = "900 42px -apple-system, BlinkMacSystemFont, sans-serif";
  g.textAlign = "left"; g.textBaseline = "middle";
  g.fillText("LocalizeBook", 144, 68);
  // KH / EN pill badge
  p.poly(rrect(510, 40, 640, 94, 18), "#10b981", 5);
  g.fillStyle = "#ffffff"; g.font = "800 28px -apple-system, BlinkMacSystemFont, sans-serif"; g.textAlign = "center";
  g.fillText("KH | EN", 575, 68);

  // 3 live feature KPI tiles
  const tiles = [
    { x: 42, col: "#e6f9f0", acc: "#10b981", label: "CASH FLOW" },
    { x: 248, col: "#e8f2ff", acc: "#1466b8", label: "STOCK" },
    { x: 454, col: "#fff6e5", acc: "#e88b25", label: "INVOICE" },
  ];
  tiles.forEach((tl, idx) => {
    const active = step >= idx;
    p.poly(rrect(tl.x, 140, tl.x + 184, 256, 18), active ? tl.col : "#f2f4f7", 7);
    p.ell(tl.x + 42, 184, 20, 20, active ? tl.acc : "#b8c0cc", 5);
    p.stroke([[tl.x + 34, 184], [tl.x + 41, 192], [tl.x + 52, 176]], 5, WHITE);
    g.fillStyle = INK; g.font = "800 22px -apple-system, BlinkMacSystemFont, sans-serif"; g.textAlign = "left";
    g.fillText(tl.label, tl.x + 16, 232);
  });

  // Live green rising cash-flow chart at bottom
  p.poly(rrect(42, 278, 638, 466, 20), "#f5f9fc", 8);
  const bars = [55, 85, 72, 118, 142, 160];
  bars.forEach((bh, i) => {
    const bx = 82 + i * 88;
    p.poly(rrect(bx, 446 - bh, bx + 54, 446, 8), i >= 4 ? "#10b981" : "#3b82f6", 6);
  });
  p.stroke([[95, 392], [195, 355], [285, 368], [375, 322], [465, 298], [565, 286]], 10, "#059669");
  p.poly([[582, 280], [548, 276], [566, 306]], "#059669", 5);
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
