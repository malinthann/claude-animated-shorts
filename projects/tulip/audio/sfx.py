# Procedural sound effects + canal ambience for "The Flower That Bought a Mansion" (numpy/scipy only).
# Standard mix rule: events = naive - 6 dB relative to voice stem; beds = integrated loudness (not reduced).
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, pan, st, place, fades, widen,
                 make_ir, convolve_st, momentary_max, integrated, colored, smooth_noise, modal, phase)

DUR = 67.5
N = ns(DUR)
SFX_DB = -6.0


def whoosh(dur, r, peak_t=0.12, f0=350, f1=2200):
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.where(t < peak_t, (t / max(peak_t, 1e-4)) ** 2, np.exp(-(t - peak_t) / max((dur - peak_t) * 0.35, 0.02)))
    nz = colored(n, r, 0.5)
    # swept bandpass via two mixed bands
    lo = bp(nz, f0 * 0.7, f0 * 2.2, 2)
    hi = bp(nz, f1 * 0.5, f1 * 1.4, 2)
    u = np.clip(t / max(dur, 1e-4), 0, 1)
    y = (lo * (1 - u) + hi * u) * env
    return fades(st(y), 0.01, 0.04)


def coin_clink(r, f0=None):
    f0 = f0 or r.uniform(2600, 4400)
    dur = 0.28
    y = modal(dur, [(f0, 1.0, 0.09), (f0 * 1.47, 0.65, 0.06), (f0 * 2.31, 0.4, 0.04)], r)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.001) * 0.3
    return fades(y, 0.0005, 0.04)


def coin_cascade(r, n_coins=16, span=0.9):
    dur = span + 0.4
    out = np.zeros((2, ns(dur)))
    for i in range(n_coins):
        tm = r.uniform(0, span)
        c = coin_clink(r) * r.uniform(0.5, 1.0)
        place(out, pan(c, r.uniform(-0.7, 0.7)), tm)
    return out


def wood_thud(r, heavy=1.0):
    dur = 0.35
    t = tt(dur)
    thump = np.exp(-t / 0.06) * np.sin(phase(r.uniform(62, 86) * (1 + 0.4 * np.exp(-t / 0.015)))) * heavy
    body = modal(dur, [(160, 0.7, 0.04), (340, 0.5, 0.025), (690, 0.3, 0.015)], r)
    crack = bp(r.standard_normal(len(t)), 800, 3500, 1) * np.exp(-t / 0.008) * 0.5
    return fades(st(thump + body + crack), 0.001, 0.04)


def gavel_hit(r):
    dur = 0.25
    t = tt(dur)
    snap = bp(r.standard_normal(len(t)), 1200, 5200, 2) * np.exp(-t / 0.005) * 0.9
    wood = modal(dur, [(280, 1.0, 0.03), (620, 0.8, 0.022), (1180, 0.5, 0.014), (2100, 0.25, 0.008)], r)
    return fades(st(snap + wood), 0.0005, 0.03)


def paper_flip(r):
    dur = 0.22
    t = tt(dur)
    nz = bp(r.standard_normal(len(t)), 1400, 6800, 2)
    env = np.exp(-((t - 0.04) / 0.022) ** 2) + 0.55 * np.exp(-((t - 0.11) / 0.03) ** 2)
    return fades(pan(nz * env, r.uniform(-0.5, 0.5)), 0.003, 0.03)


def poof_pop(r):
    dur = 0.28
    t = tt(dur)
    pop = np.exp(-t / 0.022) * np.sin(phase(220 + 480 * np.exp(-t / 0.01)))
    puff = bp(colored(len(t), r, 0.7), 400, 2600, 1) * np.exp(-t / 0.07) * 0.6
    return fades(st(pop + puff), 0.001, 0.04)


def cricket_chirp(r):
    dur = 0.85
    t = tt(dur)
    env = np.zeros_like(t)
    for k in range(3):
        t0 = 0.06 + k * 0.24
        for p_i in range(4):
            tp = t0 + p_i * 0.036
            env += np.exp(-((t - tp) / 0.011) ** 2)
    y = np.sin(2 * np.pi * 4350 * t) * 0.7 + np.sin(2 * np.pi * 8700 * t) * 0.25
    return fades(pan(y * env, 0.45), 0.01, 0.05)


def crash_slide_boom(r):
    dur = 1.4
    t = tt(dur)
    # fast descending slide whistle + heavy crash thud + paper scatter
    f = 1350 * np.exp(-t / 0.28) + 95
    slide = np.sin(phase(f)) * np.exp(-t / 0.42) * 0.45
    boom = np.exp(-t / 0.18) * np.sin(phase(55 * (1 + 0.3 * np.exp(-t / 0.02)))) * 1.4
    noise = lp(colored(len(t), r, 1.0), 1800) * np.exp(-t / 0.24) * 0.9
    out = st(slide + boom + noise)
    for i in range(8):
        place(out, paper_flip(r) * 0.5, 0.08 + i * 0.09)
    return fades(out, 0.002, 0.08)


def squelch_boing(r):
    dur = 0.55
    t = tt(dur)
    f = 190 * (1 + 0.45 * np.sin(2 * np.pi * 11 * t) * np.exp(-t / 0.22)) * np.exp(-t / 0.7)
    y = np.sin(phase(f)) + 0.35 * np.sin(2 * phase(f))
    return fades(st(y * np.exp(-t / 0.25)), 0.005, 0.06)


def canal_bed(dur, r, golden=False):
    n = ns(dur)
    breeze = lp(colored(n, r, 1.2), 620 if golden else 850) * (0.65 + 0.35 * smooth_noise(n, r, 0.22))
    water = bp(colored(n, r, 0.8), 220, 1500, 1) * 0.35 * (0.8 + 0.2 * smooth_noise(n, r, 0.35))
    out = widen(breeze + water, r, 11, 0.7)
    # gentle birds
    t = 0.6
    while t < dur - 0.6:
        cd = r.uniform(0.08, 0.15)
        ct = tt(cd)
        f0 = r.uniform(2400, 3900) if not golden else r.uniform(1900, 2900)
        bird = np.sin(phase(f0 + r.uniform(-500, 700) * np.linspace(0, 1, len(ct)))) * np.sin(np.pi * np.linspace(0, 1, len(ct))) ** 2
        place(out, pan(bird * 0.07, r.uniform(-0.7, 0.7)), t)
        t += r.uniform(1.2, 2.8)
    return fades(out, 0.35, 0.4)


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, send=0.14):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.send = kind, p, send
        self.applied = naive + (SFX_DB if kind == "event" else 0.0)


def cues():
    R = rng(16370)
    rr = lambda: rng(int(R.integers(1 << 30)))
    C = []
    add = C.append

    # Ambience beds
    add(Cue(0.0, "amb_canal_day", "Haarlem canal morning breeze, water lap, sparrows", lambda: canal_bed(18.6, rng(1), False), -28, "bed", send=0.0))
    add(Cue(18.4, "amb_golden_1", "warm golden dusk air over market square", lambda: canal_bed(9.3, rng(2), True), -29, "bed", send=0.0))
    add(Cue(27.4, "amb_auction", "crisp February morning air in Haarlem square", lambda: canal_bed(15.6, rng(3), False), -28, "bed", send=0.0))
    add(Cue(42.7, "amb_golden_2", "golden courtyard air for musical chairs", lambda: canal_bed(11.3, rng(4), True), -29, "bed", send=0.0))
    add(Cue(53.7, "amb_finale", "daytime canal & square air for court and finale", lambda: canal_bed(13.8, rng(5), False), -28, "bed", send=0.0))

    # Key story events
    add(Cue(1.95, "scale_slam", "giant tulip bulb slams onto wooden balance scale", lambda: wood_thud(rr(), 1.2), -4))
    add(Cue(2.05, "scale_coins", "gold coins jingle as mansion side lifts", lambda: coin_cascade(rr(), 6, 0.35), -9))
    add(Cue(3.80, "flash_whoosh", "white flash transition into Haarlem aerial", lambda: whoosh(0.55, rr(), 0.20, 260, 2400), -5))
    add(Cue(8.35, "coins_10k", "gold coin towers rising ('ten thousand guilders')", lambda: coin_cascade(rr(), 18, 1.4), -7))
    add(Cue(10.95, "tulip_poof", "real tulip vanishes in a smoke puff ('Soon')", lambda: poof_pop(rr()), -6))

    # Paper promises & Baker -> Carpenter -> Merchant relay
    for tm, label in [(15.75, "crowd slip 1"), (16.55, "crowd slip 2"), (17.35, "crowd slip 3"),
                      (18.75, "baker grabs slip"), (20.45, "carpenter flips slip"), (22.35, "merchant grabs slip")]:
        add(Cue(tm, "paper_flip", label, lambda r=rr(): paper_flip(r), -10))
    add(Cue(23.15, "coins_double", "gold chime on 'doubled again'", lambda: coin_cascade(rr(), 10, 0.65), -8))

    # Auction gavel, awkward cricket silence, price cut, -95% crash!
    add(Cue(29.33, "auction_gavel", "auctioneer bangs gavel", lambda: gavel_hit(rr()), -4))
    add(Cue(32.20, "price_cut_gavel", "auctioneer slashes price", lambda: gavel_hit(rr()), -5))
    add(Cue(33.40, "silence_cricket", "awkward cricket during 'Still silence'", lambda: cricket_chirp(rr()), -11))
    add(Cue(35.33, "market_crash", "giant red arrow drops -95% + papers scatter", lambda: crash_slide_boom(rr()), -2))
    add(Cue(39.40, "paper_crumple", "worthless paper crumple ('Unluckily')", lambda: paper_flip(rr()), -10))

    # Musical chairs light scurrying footsteps (45.9 -> 53.0 s)
    t_f = 46.0
    while t_f < 52.95:
        add(Cue(t_f, "runner_step", "scurrying footsteps around musical chairs", lambda r=rr(): wood_thud(r, 0.35), -14, send=0.18))
        t_f += 0.24
    add(Cue(53.05, "chairs_stop", "abrupt skid halt when music stops", lambda: whoosh(0.22, rr(), 0.04, 500, 1800), -7))

    # 3 Magistrate gavel strikes
    for k, th in enumerate([54.40, 55.60, 56.90], 1):
        add(Cue(th, f"court_gavel_{k}", f"magistrate gavel strike {k}/3", lambda r=rr(): gavel_hit(r), -4))
        add(Cue(th + 0.14, f"cancel_slip_{k}", "stamped contract tossed aside", lambda r=rr(): paper_flip(r), -12))

    # Virus reveal & sick onion boing!
    add(Cue(63.50, "virus_pop", "mosaic virus germs pop out under magnifier", lambda: poof_pop(rr()), -7))
    add(Cue(66.10, "sick_onion", "comic squelch-boing on 'sick onion'", lambda: squelch_boing(rr()), -5))

    # Camera glide & crossfade whooshes
    for tm, desc in [(7.40, "cut to 10k"), (13.27, "cut to underground"), (18.53, "xfade golden"),
                     (27.47, "xfade auction"), (42.80, "xfade musical chairs"), (53.73, "xfade court"), (59.27, "xfade finale")]:
        add(Cue(tm, "whoosh", desc, lambda r=rr(): whoosh(0.5, r, 0.14, 300, 1900), -12))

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
    ir = make_ir(0.9, 77, pre=0.012, hf=1.1)
    out = dry + convolve_st(wet, ir) * 0.25
    return fades(out, 0.005, 0.04), C
