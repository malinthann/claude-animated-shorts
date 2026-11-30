# Procedural sound effects + modern 2026 Phnom Penh ambience for LocalizeBook Khmer Short (KiriTTS Maly).
# Mix rule: events = naive - 6 dB relative to voice stem; beds = integrated loudness (not reduced).
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, pan, st, place, fades, widen,
                 make_ir, convolve_st, momentary_max, integrated, colored, smooth_noise, modal, phase)

DUR = 2155 / 30.0
N = ns(DUR)
SFX_DB = -6.0


def whoosh(dur, r, peak_t=0.12, f0=350, f1=2200):
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.where(t < peak_t, (t / max(peak_t, 1e-4)) ** 2, np.exp(-(t - peak_t) / max((dur - peak_t) * 0.35, 0.02)))
    nz = colored(n, r, 0.5)
    lo = bp(nz, f0 * 0.7, f0 * 2.2, 2)
    hi = bp(nz, f1 * 0.5, f1 * 1.4, 2)
    u = np.clip(t / max(dur, 1e-4), 0, 1)
    return fades(st((lo * (1 - u) + hi * u) * env), 0.01, 0.04)


def ui_chime(r, freqs=(880, 1320, 1760), dur=0.45):
    t = tt(dur)
    y = np.zeros_like(t)
    for k, f0 in enumerate(freqs):
        t0 = k * 0.055
        mask = t >= t0
        tm = np.maximum(0.0, t - t0)
        y += mask * (np.sin(2 * np.pi * f0 * tm) * 0.7 + np.sin(4 * np.pi * f0 * tm) * 0.2) * np.exp(-tm / 0.14)
    return fades(st(y), 0.002, 0.05)


def error_buzz(r, heavy=1.0):
    dur = 0.42
    t = tt(dur)
    f = np.where(t < 0.16, 220.0, 155.0)
    buzz = (np.sin(phase(f)) + 0.5 * np.sin(2 * phase(f)) + 0.3 * np.sin(3 * phase(f))) * np.exp(-t / 0.22) * 0.55
    thump = np.sin(phase(68.0 * (1 + 0.35 * np.exp(-t / 0.015)))) * np.exp(-t / 0.07) * 0.9 * heavy
    return fades(st(buzz + thump), 0.002, 0.04)


def paper_flip(r):
    dur = 0.22
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 1400, 6800, 2)
    env = np.exp(-((t - 0.04) / 0.022) ** 2) + 0.55 * np.exp(-((t - 0.11) / 0.03) ** 2)
    return fades(pan(nz * env, r.uniform(-0.5, 0.5)), 0.003, 0.03)


def key_clicks(r, n_keys=10, span=1.4):
    dur = span + 0.2
    out = np.zeros((2, ns(dur)))
    for i in range(n_keys):
        tm = i * (span / max(1, n_keys)) + r.uniform(0, 0.04)
        ct = tt(0.04)
        clk = bp(r.standard_normal(len(ct)), 1800, 7500, 2) * np.exp(-ct / 0.005)
        place(out, pan(clk, r.uniform(-0.3, 0.3)), tm)
    return out


def poof_pop(r):
    dur = 0.26
    t = tt(dur)
    pop = np.exp(-t / 0.022) * np.sin(phase(240 + 500 * np.exp(-t / 0.01)))
    puff = bp(colored(len(t), r, 0.7), 450, 2800, 1) * np.exp(-t / 0.06) * 0.5
    return fades(st(pop + puff), 0.001, 0.04)


def coin_cascade(r, n_coins=10, span=0.65):
    dur = span + 0.35
    out = np.zeros((2, ns(dur)))
    for i in range(n_coins):
        tm = r.uniform(0, span)
        f0 = r.uniform(2800, 4400)
        c = modal(0.24, [(f0, 1.0, 0.08), (f0 * 1.48, 0.6, 0.05)], r)
        place(out, pan(c * r.uniform(0.5, 1.0), r.uniform(-0.6, 0.6)), tm)
    return out


def box_thud(r, heavy=1.0):
    dur = 0.32
    t = tt(dur)
    thump = np.exp(-t / 0.055) * np.sin(phase(72 * (1 + 0.4 * np.exp(-t / 0.014)))) * heavy
    body = modal(dur, [(170, 0.6, 0.04), (360, 0.4, 0.02)], r)
    return fades(st(thump + body), 0.001, 0.04)


def tire_screech_brake(r):
    dur = 0.95
    t = tt(dur)
    f1 = 1580 - 420 * (t / dur) + 45 * np.sin(2 * np.pi * 24 * t)
    f2 = 2240 - 520 * (t / dur)
    skid = (np.sin(phase(f1)) * 0.55 + np.sin(phase(f2)) * 0.35) * np.exp(-t / 0.42)
    grit = bp(r.standard_normal(len(t)), 1100, 4200, 2) * np.exp(-t / 0.36) * 0.45
    thud = np.sin(phase(58 * (1 + 0.3 * np.exp(-t / 0.02)))) * np.exp(-t / 0.14) * 1.1
    return fades(st(skid * 0.6 + grit + thud), 0.003, 0.08)


def city_bed(dur, r, golden=False):
    n = ns(dur)
    air = lp(colored(n, r, 1.15), 550 if golden else 780) * (0.7 + 0.3 * smooth_noise(n, r, 0.25))
    hum = bp(colored(n, r, 1.3), 120, 460, 1) * 0.28 * (0.8 + 0.2 * smooth_noise(n, r, 0.3))
    out = widen(air + hum, r, 10, 0.65)
    return fades(out, 0.35, 0.4)


def road_engine_bed(dur, r):
    n = ns(dur)
    t = np.arange(n) / SR
    f_eng = 78 + 42 * (t / max(dur, 1.0))
    eng = (np.sin(phase(f_eng)) * 0.5 + np.sin(2 * phase(f_eng)) * 0.3) * 0.35
    wind = bp(colored(n, r, 1.0), 180, 950, 1) * (0.4 + 0.4 * (t / max(dur, 1.0)))
    return fades(widen(eng + wind, r, 9, 0.5), 0.3, 0.12)


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, send=0.14):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.send = kind, p, send
        self.applied = naive + (SFX_DB if kind == "event" else 0.0)


def cues():
    R = rng(20260)
    rr = lambda: rng(int(R.integers(1 << 30)))
    C = []
    add = C.append

    # Ambient beds matched to scene lighting & locations
    add(Cue(0.0, "amb_street_day", "Phnom Penh daytime boutique & boulevard air", lambda: city_bed(16.6, rng(1), False), -28, "bed", send=0.0))
    add(Cue(16.4, "amb_midnight", "quiet late-night backroom air", lambda: city_bed(6.6, rng(2), True), -30, "bed", send=0.0))
    add(Cue(22.9, "amb_shop_mid", "shop interior daytime air", lambda: city_bed(11.9, rng(3), False), -29, "bed", send=0.0))
    add(Cue(34.6, "amb_highway_car", "sedan engine & dusk highway wind (headlights off)", lambda: road_engine_bed(8.9, rng(4)), -25, "bed", send=0.0))
    add(Cue(43.5, "amb_modern_bright", "clean airy 2026 Phnom Penh terrace & boulevard", lambda: city_bed(DUR - 43.5, rng(5), False), -28, "bed", send=0.0))

    # Hook & Street
    add(Cue(0.45, "shop_chime", "cheerful shop chime as customers buy out stock", lambda: ui_chime(rr(), (988, 1318), 0.35), -9))
    add(Cue(2.65, "hook_zero_buzz", "$0 empty bank alert buzz + impact", lambda: error_buzz(rr(), 1.15), -4))
    add(Cue(5.40, "flash_whoosh", "white flash transition into Phnom Penh street aerial", lambda: whoosh(0.55, rr(), 0.18, 280, 2400), -5))

    # Backroom Chaos & Midnight Excel
    for tm, lbl in [(10.6, "paper flutter 1"), (11.9, "paper flutter 2"), (15.0, "paper flutter 3")]:
        add(Cue(tm, "paper_flip", lbl, lambda r=rr(): paper_flip(r), -10))
    add(Cue(13.70, "stock_miss_pop", "missing warehouse stock '?' pop", lambda: poof_pop(rr()), -7))
    add(Cue(17.10, "excel_typing", "late-night manual Excel keyboard clatter", lambda: key_clicks(rr(), 12, 1.8), -10))
    add(Cue(19.80, "excel_error", "red spreadsheet mismatch buzz", lambda: error_buzz(rr(), 0.75), -8))

    # Big order snap -> $0 freeze
    add(Cue(23.25, "big_order_thud", "supplier drops large order box on counter", lambda: box_thud(rr(), 1.15), -6))
    add(Cue(26.20, "snap_zero_alarm", "$0 working-capital shock impact", lambda: error_buzz(rr(), 1.3), -3))

    # Luckily -> Unluckily
    add(Cue(29.15, "luckily_coins", "bright gold coin chime on doubled sales", lambda: coin_cascade(rr(), 9, 0.55), -8))
    add(Cue(31.88, "unluckily_bills", "fluttering red bills on cash leak", lambda: paper_flip(rr()), -9))

    # Dark highway near-crash screech
    add(Cue(43.40, "car_brake_screech", "dramatic tire screech halt before road cones!", lambda: tire_screech_brake(rr()), -3))

    # LocalizeBook 2026 Reveal & Features
    add(Cue(48.10, "lb_reveal_chime", "crisp uplifting UI chime on LocalizeBook dashboard reveal", lambda: ui_chime(rr(), (784, 1046, 1568), 0.55), -5))
    add(Cue(53.60, "feat_kpi_1", "sparkling UI chime: Stock & Invoicing check", lambda: ui_chime(rr(), (880, 1320), 0.38), -8))
    add(Cue(57.30, "feat_kpi_2", "sparkling UI chime: Cash Flow & Financial Reports check", lambda: ui_chime(rr(), (988, 1480), 0.38), -8))
    add(Cue(59.80, "feat_coins", "clean profit growth chime", lambda: coin_cascade(rr(), 8, 0.45), -9))

    # Finale Brand Card
    add(Cue(65.17, "brand_card_chime", "warm celebratory LocalizeBook brand card reveal chime", lambda: ui_chime(rr(), (880, 1175, 1760), 0.65), -6))

    # Smooth crossfade whooshes
    for tm, desc in [(10.00, "xfade backroom"), (16.40, "xfade midnight"), (22.87, "xfade snap"),
                     (34.60, "xfade highway"), (45.27, "xfade showcase"), (61.80, "xfade finale")]:
        add(Cue(tm, "whoosh", desc, lambda r=rr(): whoosh(0.48, r, 0.14, 300, 1900), -12))

    return C


def render(v_ref):
    C = cues()
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    for c in C:
        x = c.gen()
        if np.ndim(x) == 1:
            x = pan(x, c.p)
        meas = integrated(x) if c.kind == "bed" else momentary_max(x)
        if np.isfinite(meas) and meas > -90:
            x = x * dbg((v_ref + c.applied) - meas)
        place(dry, x, c.t)
        if c.send > 0:
            place(wet, x * c.send, c.t)
    ir = make_ir(0.85, 20261, pre=0.012, hf=1.1)
    out = dry + convolve_st(wet, ir) * 0.24
    return fades(out, 0.005, 0.04), C
