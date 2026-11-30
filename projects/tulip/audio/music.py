# Original comedic Dutch market march & musical-chairs waltz for "The Flower That Bought a Mansion"
# Synthesized purely in numpy/scipy via instruments.py + dsp.py. Exact length = 67.500 s @ 48 kHz.
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, hp
import instruments as I

DUR = 67.5
N = ns(DUR)
F = I.m2f
Q = 60.0 / 124.0  # 124 bpm market march (~0.4839 s/beat)

# Playful Baroque-march theme in G major: (beat_offset, dur_beats, midi)
THEME_G = [
    (0.0, 0.5, 79), (0.5, 0.5, 81), (1.0, 0.5, 83), (1.5, 0.5, 79), (2.0, 1.0, 86), (3.0, 0.5, 83), (3.5, 0.5, 81),
    (4.0, 0.75, 79), (4.75, 0.25, 78), (5.0, 0.5, 76), (5.5, 0.5, 74), (6.0, 1.5, 76), (7.5, 0.5, 74),
    (8.0, 0.5, 79), (8.5, 0.5, 81), (9.0, 0.5, 83), (9.5, 0.5, 86), (10.0, 0.5, 88), (10.5, 0.5, 86), (11.0, 0.5, 83), (11.5, 0.5, 81),
    (12.0, 0.5, 83), (12.5, 0.5, 79), (13.0, 0.5, 81), (13.5, 0.5, 78), (14.0, 1.5, 79),
]

CHORDS_G = [
    ("G", (43, 38), [55, 59, 62]),
    ("D", (38, 45), [54, 57, 62]),
    ("Em", (40, 47), [55, 59, 64]),
    ("C", (36, 43), [55, 60, 64]),
    ("G", (43, 38), [55, 59, 62]),
    ("C", (36, 43), [55, 60, 64]),
    ("D7", (38, 45), [54, 57, 60]),
    ("G", (43, 38), [55, 59, 62]),
]

SECTIONS = [
    ("hook",     0.00,  3.80),
    ("town",     3.80, 13.27),
    ("paper",   13.27, 27.47),
    ("tension", 27.47, 30.70),
    ("dropout", 30.70, 42.80),
    ("chairs",  42.80, 53.05),
    ("stop",    53.05, 54.00),
    ("court",   54.00, 59.30),
    ("finale",  59.30, 67.50),
]


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send=0.15):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        if t >= DUR or t < -0.5:
            return
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, max(0.0, t), g)


def build():
    R = rng(1637)
    rr = lambda: rng(int(R.integers(1 << 30)))
    b = Band()

    def add_bar_oompah(t0, ch_idx, vel=0.65, bounce=False, snare_pat=True):
        _, oom, pah = CHORDS_G[ch_idx % len(CHORDS_G)]
        for beat in range(4):
            t = t0 + beat * Q
            if bounce:
                b.add("tuba", I.brass(F(oom[0]), 0.18, vel, rr(), "tuba"), t, -0.15, send=0.12)
                b.add("tuba", I.brass(F(oom[0] + 12), 0.14, vel * 0.78, rr(), "tuba"), t + Q * 0.5, -0.15, send=0.12)
            else:
                b.add("tuba", I.brass(F(oom[beat % 2]), 0.28, vel * (1.0 if beat % 2 == 0 else 0.85), rr(), "tuba"), t, -0.15, send=0.12)
            for k, m in enumerate(pah):
                b.add("pah", I.brass(F(m), 0.13, vel * 0.55, rr(), "horn", scoop=-10), t + Q * 0.5 + 0.003 * k, 0.3 - 0.12 * k, send=0.15)
            if snare_pat:
                b.add("snare", I.snare(vel * (0.65 if beat % 2 == 1 else 0.35), rr()), t, 0.08, send=0.14)
                if beat in (1, 3):
                    b.add("snare", I.snare(vel * 0.25, rr()), t + Q * 0.5, 0.08, send=0.14)

    # ---- 1. HOOK (0.00 - 3.80 s): bright tutti market march + cymbal button on flash ----
    b.cues.append((0.0, "hook: jaunty Dutch market march tutti (fife, glock, tuba, snare)"))
    for bar in range(2):
        add_bar_oompah(bar * 4 * Q, bar, vel=0.72, bounce=False, snare_pat=True)
    for bt, db, m in THEME_G:
        t = bt * Q
        if t < 3.65:
            b.add("glock", I.glock(F(m + 12), 0.55, rr()), t, -0.25, send=0.18)
            b.add("fife", I.fife(F(m), db * Q * 0.9, 0.55, rr()), t, 0.22, send=0.16)
    b.add("brass_hit", I.brass(F(55), 0.25, 0.85, rr(), "stab"), 3.80, 0.0, send=0.22)
    b.add("cym", I.cymbal(0.55, rr(), dur=0.9), 3.80, 0.2, send=0.25)
    b.cues.append((3.80, "flash button: G major stab + light cymbal"))

    # ---- 2. TOWN & 10K GUILDERS (4.10 - 13.27 s): playful light market march ----
    b.cues.append((4.10, "town: light Baroque market march (pizzicato, glock, fife)"))
    t_cur = 4.10
    bar = 0
    while t_cur < 13.1:
        _, oom, pah = CHORDS_G[bar % len(CHORDS_G)]
        for beat in range(4):
            t = t_cur + beat * Q
            if t >= 13.2:
                break
            b.add("tuba", I.brass(F(oom[beat % 2]), 0.24, 0.52, rr(), "tuba"), t, -0.15, send=0.12)
            for k, m in enumerate(pah):
                b.add("pizz", I.vibes(F(m + 12), 0.32, rr(), dur=0.35, damp=0.18), t + Q * 0.5, 0.25 - 0.1 * k, send=0.16)
        if bar % 4 == 0:
            for bt, db, m in THEME_G:
                tm = t_cur + bt * Q
                if tm < 13.1:
                    b.add("fife", I.fife(F(m), db * Q * 0.88, 0.45, rr()), tm, 0.2, send=0.16)
                    b.add("glock", I.glock(F(m + 12), 0.35, rr()), tm, -0.25, send=0.18)
        t_cur += 4 * Q
        bar += 1

    # ---- 3. PAPER PROMISES & GOLDEN FLIP CHAIN (13.27 - 27.47 s): bouncing feverish trade ----
    b.cues.append((13.27, "paper & flip chain: bouncing tuba + snare drive + rising glock"))
    t_cur = 13.27
    bar = 0
    while t_cur < 27.3:
        trans = 2 if t_cur >= 20.5 else 0  # modulate up a whole step to A major as prices double!
        add_bar_oompah(t_cur, bar, vel=0.68, bounce=(t_cur >= 18.5), snare_pat=True)
        if bar % 4 == 0:
            for bt, db, m in THEME_G:
                tm = t_cur + bt * Q
                if tm < 27.2:
                    b.add("glock", I.glock(F(m + 12 + trans), 0.50, rr()), tm, -0.22, send=0.18)
                    b.add("fife", I.fife(F(m + trans), db * Q * 0.88, 0.48, rr()), tm, 0.24, send=0.16)
        t_cur += 4 * Q
        bar += 1

    # ---- 4. AUCTION TENSION (27.47 - 30.70 s) -> DEAD STOP on "not a single hand" ----
    b.cues.append((27.47, "auction tension: chromatic glock ticks + snare roll crescendo -> DEAD STOP @ 30.70s"))
    for k in range(13):
        tm = 27.47 + k * 0.24
        if tm < 30.65:
            b.add("glock", I.glock(F(74 + k), 0.42 + 0.03 * k, rr(), dur=0.5), tm, -0.1, send=0.15)
            b.add("tuba", I.brass(F(38 + (k // 3)), 0.2, 0.55 + 0.03 * k, rr(), "tuba"), tm, -0.1, send=0.12)
    for t_r, v_r in I.snare_roll(28.6, 30.68, 0.15, 0.82, rr()):
        b.add("snare", I.snare(v_r, rr(), dur=0.12, buzz=True), t_r, 0.05, send=0.15)
    b.cues.append((30.70, "DEAD STOP: total musical silence through silence, crash, and Luckily/Unluckily"))

    # ---- 5. MUSICAL CHAIRS WALTZ (42.80 - 53.05 s): playful 3/4 carousel accelerating -> abrupt stop! ----
    b.cues.append((42.80, "musical chairs: 3/4 music-box & vibes carousel accelerating -> abrupt stop @ 53.05s"))
    waltz_mel = [79, 83, 86, 84, 83, 81, 79, 83, 86, 88, 86, 83, 81, 83, 84, 86, 83, 81, 79, 76, 74, 79, 83, 86, 91, 88, 86, 83, 81, 79]
    waltz_bass = [43, 43, 38, 38, 40, 36, 38, 43]
    t_w = 42.80
    step = 0
    while t_w < 52.95:
        # speeds up gradually as traders sprint faster!
        dt = max(0.18, 0.34 - 0.0045 * step)
        m_note = waltz_mel[step % len(waltz_mel)]
        b.add("musicbox", I.musicbox(F(m_note + 12), 0.65, rr()), t_w, -0.2, send=0.22)
        b.add("vibes", I.vibes(F(m_note), 0.45, rr(), dur=0.6, damp=dt * 1.4), t_w, 0.2, send=0.22)
        if step % 3 == 0:
            bm = waltz_bass[(step // 3) % len(waltz_bass)]
            b.add("tuba", I.brass(F(bm), dt * 1.1, 0.55, rr(), "soft"), t_w, -0.1, send=0.15)
            b.add("tri", I.triangle(0.35, rr(), dur=0.5), t_w, 0.35, send=0.25)
        else:
            bm = waltz_bass[(step // 3) % len(waltz_bass)]
            b.add("pah", I.brass(F(bm + 19), dt * 0.6, 0.32, rr(), "horn"), t_w, 0.25, send=0.16)
        t_w += dt
        step += 1
    b.cues.append((53.05, "music cuts dead for musical-chairs freeze!"))

    # ---- 6. COURT GAVEL STABS (54.00 - 59.30 s) ----
    b.cues.append((54.40, "court: brass stabs on the 3 magistrate gavel strikes"))
    for th, m in [(54.40, 55), (55.60, 50), (56.90, 55)]:
        for iv in (0, 4, 7):
            b.add("brass_hit", I.brass(F(m + iv), 0.35, 0.65, rr(), "stab"), th, (iv - 4) * 0.07, send=0.2)
    b.add("cym", I.cymbal(0.45, rr(), dur=1.2), 56.90, 0.2, send=0.22)
    for k in range(6):
        tm = 57.3 + k * 0.32
        b.add("vibes", I.vibes(F([67, 71, 74, 76, 74, 71][k]), 0.42, rr(), dur=0.6), tm, 0.1, send=0.2)

    # ---- 7. FINALE & SICK ONION (59.30 - 67.50 s): cheeky tiptoe -> comic brass wah-wah ----
    b.cues.append((59.30, "finale: quirky pizzicato/vibes tiptoe -> comic descending brass fall on 'sick onion'"))
    tip = [67, 71, 74, 73, 74, 76, 74, 71, 67, 70, 74, 75, 74, 71, 69, 67]
    for k in range(16):
        tm = 59.35 + k * 0.40
        if tm < 65.6:
            b.add("vibes", I.vibes(F(tip[k % len(tip)]), 0.48, rr(), dur=0.45, damp=0.22), tm, -0.18 if k % 2 else 0.18, send=0.2)
            if k % 2 == 0:
                b.add("tuba", I.brass(F(43 if k % 4 == 0 else 38), 0.22, 0.45, rr(), "tuba"), tm, -0.1, send=0.14)
    # Comical descending "wah-wah-wah-waaah" on "broke over a sick onion"
    for tm, m, dur_n, fall in [(65.70, 62, 0.26, -0.4), (66.00, 61, 0.26, -0.4), (66.30, 60, 0.26, -0.5), (66.60, 59, 0.72, -1.6)]:
        b.add("tuba", I.brass(F(m), dur_n, 0.72, rr(), "horn", scoop=15, fall=fall), tm, 0.0, send=0.2)
    return b


def render(b, ref=-20.0):
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    for name, buf in b.tr.items():
        dry += buf
        wet += buf * b.send[name]
    ir = make_ir(1.15, 99, pre=0.014, hf=1.2)
    out = dry + convolve_st(wet, ir) * 0.32
    out = hp(out, 32.0, 2)
    cur = integrated(out)
    if np.isfinite(cur):
        out *= dbg(ref - cur)
    return fades(out, 0.005, 0.04)
