# Original modern 2026 fintech / SME explainer score for LocalizeBook Khmer Short (KiriTTS Maly).
# Synthesized purely in numpy/scipy via instruments.py + dsp.py. Exact length = 2155 / 30 s @ 48 kHz.
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, hp
import instruments as I

DUR = 2155 / 30.0
N = ns(DUR)
F = I.m2f
Q = 60.0 / 120.0  # 120 bpm modern crisp groove (0.500 s/beat)

# Bright modern C-major pentatonic / pop-explainer melody: (beat_offset, dur_beats, midi)
THEME_C = [
    (0.0, 0.5, 72), (0.5, 0.5, 76), (1.0, 0.5, 79), (1.5, 0.5, 76), (2.0, 1.0, 81), (3.0, 0.5, 79), (3.5, 0.5, 76),
    (4.0, 0.5, 74), (4.5, 0.5, 76), (5.0, 0.5, 79), (5.5, 0.5, 74), (6.0, 1.5, 76), (7.5, 0.5, 72),
    (8.0, 0.5, 72), (8.5, 0.5, 76), (9.0, 0.5, 79), (9.5, 0.5, 81), (10.0, 0.5, 84), (10.5, 0.5, 81), (11.0, 0.5, 79), (11.5, 0.5, 76),
    (12.0, 0.5, 74), (12.5, 0.5, 76), (13.0, 0.5, 79), (13.5, 0.5, 74), (14.0, 1.5, 72),
]

CHORDS_C = [
    ("C",  (36, 43), [60, 64, 67]),
    ("G",  (43, 38), [59, 62, 67]),
    ("Am", (45, 40), [60, 64, 69]),
    ("F",  (41, 36), [60, 65, 69]),
]

SECTIONS = [
    ("hook",       0.00,  5.40),
    ("street",     5.40, 10.00),
    ("chaos",     10.00, 16.40),
    ("midnight",  16.40, 22.87),
    ("snap",      22.87, 26.20),
    ("dropout",   26.20, 34.60),
    ("road",      34.60, 43.40),
    ("brake",     43.40, 45.27),
    ("switch",    45.27, 50.33),
    ("features",  50.33, 61.80),
    ("finale",    61.80, DUR),
]


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send=0.16):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.16):
        if t >= DUR or t < -0.5:
            return
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, max(0.0, t), g)


def build():
    R = rng(2026)
    rr = lambda: rng(int(R.integers(1 << 30)))
    b = Band()

    def add_groove_bar(t0, ch_idx, vel=0.62, trans=0, snare_pat=True, light=False):
        _, bass, tri = CHORDS_C[ch_idx % len(CHORDS_C)]
        for beat in range(4):
            t = t0 + beat * Q
            if t >= DUR - 0.1:
                break
            b.add("bass", I.brass(F(bass[beat % 2] + trans), 0.24, vel * (0.95 if beat % 2 == 0 else 0.78), rr(), "soft"), t, -0.1, send=0.12)
            for k, m in enumerate(tri):
                b.add("chords", I.vibes(F(m + trans), vel * (0.34 if light else 0.44), rr(), dur=0.35, damp=0.18),
                      t + Q * 0.5 + 0.004 * k, 0.28 - 0.14 * k, send=0.18)
            if snare_pat:
                if beat in (1, 3):
                    b.add("snare", I.snare(vel * (0.45 if light else 0.62), rr(), dur=0.11), t, 0.08, send=0.12)
                else:
                    b.add("snare", I.snare(vel * 0.22, rr(), dur=0.08), t + Q * 0.5, -0.06, send=0.10)

    # ---- 1. HOOK (0.00 - 5.40 s): snappy shop groove -> minor surprise on $0 -> flash button ----
    b.cues.append((0.0, "hook: bright modern 2026 marimba/vibes + bass groove -> flash button @ 5.40s"))
    add_groove_bar(0.0, 0, vel=0.65, snare_pat=True)
    add_groove_bar(2.0, 1, vel=0.65, snare_pat=True)
    for bt, db, m in THEME_C:
        t = bt * Q
        if t < 2.60:
            b.add("glock", I.glock(F(m + 12), 0.48, rr()), t, -0.22, send=0.20)
            b.add("vibes", I.vibes(F(m), 0.52, rr(), dur=db * Q * 1.1, damp=0.25), t, 0.22, send=0.20)
    # Comedic minor twist at $0 hook (2.65 - 5.25 s)
    b.add("bass", I.brass(F(45), 0.45, 0.78, rr(), "stab"), 2.65, 0.0, send=0.18)
    for k, m in enumerate([76, 75, 74, 72, 71]):
        b.add("vibes", I.vibes(F(m), 0.46, rr(), dur=0.38, damp=0.20), 2.85 + k * 0.45, -0.15 if k % 2 else 0.15, send=0.18)
    b.add("brass_hit", I.brass(F(60), 0.28, 0.80, rr(), "stab"), 5.40, 0.0, send=0.22)
    b.add("cym", I.cymbal(0.50, rr(), dur=0.85), 5.40, 0.2, send=0.25)
    b.cues.append((5.40, "flash button: bright C major stab + cymbal into Phnom Penh street"))

    # ---- 2. STREET WIDE (5.60 - 10.00 s): lively thriving daytime Phnom Penh boutique ----
    b.cues.append((5.60, "street: upbeat cheerful Phnom Penh retail groove"))
    for bar in range(2):
        add_groove_bar(5.60 + bar * 4 * Q, bar, vel=0.58, snare_pat=True, light=True)
    for bt, db, m in THEME_C:
        tm = 5.60 + bt * Q
        if tm < 9.90:
            b.add("glock", I.glock(F(m + 12), 0.38, rr()), tm, -0.22, send=0.20)
            b.add("fife", I.fife(F(m), db * Q * 0.85, 0.36, rr()), tm, 0.20, send=0.16)

    # ---- 3. BACKROOM CHAOS (10.00 - 16.40 s): tense syncopated quirky minor groove ----
    b.cues.append((10.00, "chaos: nervous syncopated minor vibes + ticking snare in backroom"))
    chaos_notes = [69, 72, 76, 75, 72, 69, 68, 71, 69, 72, 74, 72, 71, 69, 67, 69]
    t_c = 10.05
    step = 0
    while t_c < 16.30:
        m = chaos_notes[step % len(chaos_notes)]
        b.add("vibes", I.vibes(F(m), 0.44, rr(), dur=0.30, damp=0.15), t_c, -0.2 if step % 2 else 0.2, send=0.18)
        if step % 2 == 0:
            b.add("bass", I.brass(F(45 if (step // 4) % 2 == 0 else 40), 0.22, 0.50, rr(), "soft"), t_c, -0.1, send=0.12)
        if step % 2 == 1:
            b.add("snare", I.snare(0.32, rr(), dur=0.07), t_c, 0.12, send=0.10)
        t_c += 0.375
        step += 1

    # ---- 4. MIDNIGHT EXCEL (16.40 - 22.87 s): hypnotic late-night clockwork musicbox ----
    b.cues.append((16.40, "midnight: weary minor clockwork musicbox & soft vibes"))
    mid_notes = [69, 72, 76, 72, 68, 71, 76, 71, 67, 71, 74, 71, 65, 69, 72, 69]
    t_m = 16.45
    step = 0
    while t_m < 22.75:
        m = mid_notes[step % len(mid_notes)]
        b.add("musicbox", I.musicbox(F(m + 12), 0.52, rr()), t_m, -0.18 if step % 2 else 0.18, send=0.25)
        if step % 4 == 0:
            b.add("bass", I.brass(F(m - 24), 0.45, 0.42, rr(), "soft"), t_m, 0.0, send=0.14)
        t_m += 0.38
        step += 1

    # ---- 5. SNAP ORDER CRESCENDO (22.87 - 26.20 s) -> DEAD STOP @ 26.20 s ----
    b.cues.append((22.87, "snap: rising excitement + snare roll -> DEAD STOP @ 26.20s ($0 freeze)"))
    for k in range(14):
        tm = 22.92 + k * 0.24
        if tm < 26.12:
            b.add("glock", I.glock(F(72 + k), 0.40 + 0.03 * k, rr(), dur=0.45), tm, -0.1, send=0.16)
            b.add("bass", I.brass(F(36 + (k // 3)), 0.18, 0.50 + 0.03 * k, rr(), "tuba"), tm, -0.1, send=0.12)
    for t_r, v_r in I.snare_roll(24.1, 26.16, 0.16, 0.78, rr()):
        b.add("snare", I.snare(v_r, rr(), dur=0.11, buzz=True), t_r, 0.05, send=0.15)
    b.cues.append((26.20, "DEAD STOP: musical silence through $0 shock + Luckily/Unluckily"))

    # ---- 6. DARK HIGHWAY ANALOGY (34.60 - 43.40 s): accelerating tension pulse -> ABRUPT CUT ----
    b.cues.append((34.60, "road: tense accelerating pulse (driving without headlights) -> ABRUPT STOP @ 43.40s"))
    road_pat = [57, 60, 64, 63, 64, 67, 64, 60]
    t_r = 34.65
    step = 0
    while t_r < 43.32:
        dt = max(0.16, 0.34 - 0.0044 * step)
        m = road_pat[step % len(road_pat)]
        b.add("vibes", I.vibes(F(m + 12), 0.42 + 0.005 * step, rr(), dur=0.35, damp=dt * 1.1), t_r, -0.18 if step % 2 else 0.18, send=0.18)
        if step % 2 == 0:
            b.add("bass", I.brass(F(45 if step % 4 == 0 else 43), dt * 1.2, 0.52 + 0.004 * step, rr(), "soft"), t_r, 0.0, send=0.14)
        if step > 14:
            b.add("snare", I.snare(0.28 + 0.01 * (step - 14), rr(), dur=0.08), t_r, 0.06, send=0.12)
        t_r += dt
        step += 1
    b.cues.append((43.40, "ABRUPT CUT: car screeches to a halt before hazard cones"))

    # ---- 7. LOCALIZEBOOK SWITCH (45.27 - 50.33 s): hopeful lift -> radiant dashboard reveal @ 48.10s ----
    b.cues.append((45.27, "switch: warm ascending arpeggio -> radiant LocalizeBook reveal @ 48.10s"))
    for k, m in enumerate([60, 64, 67, 71, 72, 76]):
        b.add("vibes", I.vibes(F(m), 0.42 + 0.04 * k, rr(), dur=0.7), 45.40 + k * 0.42, -0.25 + 0.1 * k, send=0.22)
    for k, m in enumerate([60, 64, 67, 72]):
        b.add("brass_hit", I.brass(F(m), 0.55, 0.60, rr(), "soft"), 48.10 + 0.01 * k, (k - 1.5) * 0.15, send=0.24)
    b.add("tri", I.triangle(0.55, rr(), dur=1.0), 48.10, 0.25, send=0.28)
    add_groove_bar(48.35, 0, vel=0.58, snare_pat=True, light=True)

    # ---- 8. FEATURES SHOWCASE (50.33 - 61.80 s): uplifting modern 2026 SaaS anthem ----
    b.cues.append((50.33, "features: uplifting C major -> D major modern SaaS explainer groove"))
    t_cur = 50.33
    bar = 0
    while t_cur < 61.70:
        trans = 2 if t_cur >= 57.30 else 0  # joyful lift from C major -> D major!
        add_groove_bar(t_cur, bar, vel=0.64, trans=trans, snare_pat=True, light=False)
        if bar % 4 == 0:
            for bt, db, m in THEME_C:
                tm = t_cur + bt * Q
                if tm < 61.70:
                    b.add("glock", I.glock(F(m + 12 + trans), 0.46, rr()), tm, -0.22, send=0.22)
                    b.add("vibes", I.vibes(F(m + trans), 0.48, rr(), dur=db * Q * 1.0, damp=0.28), tm, 0.22, send=0.22)
        t_cur += 4 * Q
        bar += 1

    # ---- 9. FINALE & BRAND CARD (61.80 - 71.83 s): celebratory D major cadence + warm ring-out ----
    b.cues.append((61.80, "finale: celebratory D major cadence + sparkling LocalizeBook brand ring-out"))
    for bar in range(4):
        add_groove_bar(61.85 + bar * 4 * Q, bar, vel=0.62, trans=2, snare_pat=True, light=(bar == 3))
    for bt, db, m in THEME_C:
        tm = 61.85 + bt * Q
        if tm < 69.80:
            b.add("glock", I.glock(F(m + 14), 0.48, rr()), tm, -0.20, send=0.22)
            b.add("fife", I.fife(F(m + 2), db * Q * 0.9, 0.42, rr()), tm, 0.20, send=0.18)
    # Radiant final D major-9th button chord at 70.10 s
    for k, m in enumerate([50, 62, 66, 69, 74, 76]):
        b.add("vibes", I.vibes(F(m), 0.56, rr(), dur=1.65), 70.10 + k * 0.025, (k - 2.5) * 0.14, send=0.28)
    b.add("glock", I.glock(F(86), 0.62, rr(), dur=1.6), 70.20, 0.0, send=0.30)
    b.add("tri", I.triangle(0.50, rr(), dur=1.5), 70.20, 0.25, send=0.30)
    return b


def render(b, ref=-20.0):
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    for name, buf in b.tr.items():
        dry += buf
        wet += buf * b.send[name]
    ir = make_ir(1.10, 2026, pre=0.014, hf=1.2)
    out = dry + convolve_st(wet, ir) * 0.30
    out = hp(out, 32.0, 2)
    cur = integrated(out)
    if np.isfinite(cur):
        out *= dbg(ref - cur)
    return fades(out, 0.005, 0.04)
