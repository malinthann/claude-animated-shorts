# Final mix for "The Flower That Bought a Mansion":
# Voice (gain only) + original Dutch market score (voice-keyed -3 dB ducking, per-section LUFS targets) +
# synthesized SFX stem -> iterative master gain to -15.0 LUFS + 4x oversampled look-ahead limiter (-1.2 dBTP).
import os
import json
import time
import subprocess
import numpy as np
from scipy import ndimage, signal
from dsp import SR, ns, st, dbg, read_wav, write_wav, integrated, momentary, short_term, lra, true_peak, fades
import music
import sfx

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DUR = 67.5
N = ns(DUR)
TARGET_LUFS = -15.0
CEIL_DBTP = -1.2
DUCK_DB = -3.0

MUSIC_TARGET = {
    "hook": -9.5, "town": -10.5, "paper": -10.0, "tension": -10.0,
    "chairs": -10.5, "court": -11.0, "finale": -10.5,
}


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def load_voice():
    x, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    assert sr == SR, f"Expected {SR}, got {sr}"
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return st(out)


def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["s"]), float(w["e"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp


def duck_db(spans, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000
    nc = int(DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


def section_db(m_ducked, v):
    gains = {}
    for name, a, b in music.SECTIONS:
        if name not in MUSIC_TARGET:
            gains[name] = 0.0
            continue
        seg = slice(ns(a), ns(b))
        Lm, Lv = integrated(m_ducked[:, seg]), integrated(v[:, seg])
        gains[name] = (Lv + MUSIC_TARGET[name] - Lm) if (np.isfinite(Lm) and np.isfinite(Lv)) else 0.0
    gains["dropout"] = gains["tension"]
    gains["stop"] = gains["chairs"]
    curve = np.zeros(N)
    t = np.arange(N) / SR
    for name, a, _b in music.SECTIONS:
        curve[t >= a] = gains[name]
    sm = ndimage.uniform_filter1d(curve, ns(0.35), mode="nearest")
    hard = np.zeros(N, bool)
    for tb in (3.80, 30.70, 42.80, 53.05):
        hard[ns(tb - 0.2): ns(tb + 0.2)] = True
    return np.where(hard, curve, sm), gains


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = np.minimum(ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest"), 1.0)
    return x * g3[None, :], g3


def main():
    t0 = time.time()
    words = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))
    spans = speech_spans(words)
    v = load_voice()
    v_ref = lufs(v)
    log(f"voice: {v_ref:.2f} LUFS, TP {true_peak(v):.2f} dBTP")

    b = music.build()
    m_raw = music.render(b, ref=-20.0)
    log(f"music raw: {lufs(m_raw):.2f} LUFS")
    m_d = m_raw * dbg(duck_db(spans))[None, :]
    sec_curve, sec_gains = section_db(m_d, v)
    m = m_d * dbg(sec_curve)[None, :]
    end = ns(DUR - 0.04)
    m[:, end:] *= np.linspace(1, 0, N - end)[None, :]

    s_st, C = sfx.render(v_ref)
    log(f"sfx: {lufs(s_st):.2f} LUFS ({len(C)} cues)")

    mix0 = v + m + s_st
    G = TARGET_LUFS - lufs(mix0)
    for it in range(5):
        y, g3 = limiter(mix0 * dbg(G))
        L = lufs(y)
        log(f"master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP, max GR {-20*np.log10(g3.min()):.2f} dB")
        if abs(L - TARGET_LUFS) < 0.03:
            break
        G += TARGET_LUFS - L

    y = fades(y, 0.0, 0.04)
    write_wav(os.path.join(HERE, "mix.wav"), y)
    write_wav(os.path.join(HERE, "stem_voice.wav"), v * dbg(G))
    write_wav(os.path.join(HERE, "stem_music.wav"), m * dbg(G))
    write_wav(os.path.join(HERE, "stem_sfx.wav"), s_st * dbg(G))

    eb = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", os.path.join(HERE, "mix.wav"),
                         "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    summary = eb[eb.rfind("Summary:"):] if "Summary:" in eb else eb[-800:]
    log("ffmpeg ebur128:\n" + summary.strip())

    # write cues.md
    lines = [
        "# The Flower That Bought a Mansion — Soundtrack Cue Sheet",
        "",
        f"- Integrated **{lufs(y):.1f} LUFS**, true peak **{true_peak(y):.1f} dBTP**, LRA **{lra(y):.1f} LU**",
        f"- Stems: voice {lufs(v*dbg(G)):.1f} LUFS, music {lufs(m*dbg(G)):.1f} LUFS, sfx {lufs(s_st*dbg(G)):.1f} LUFS",
        "",
        "## Music Map",
        "| time s | frame | cue |",
        "|---|---|---|",
    ]
    for tm, desc in sorted(b.cues):
        lines.append(f"| {tm:.2f} | {round(tm*30)} | {desc} |")
    lines += ["", "## SFX Cues", "| time s | frame | name | desc | applied LU |", "|---|---|---|---|---|"]
    for c in sorted(C, key=lambda x: x.t):
        lines.append(f"| {c.t:.2f} | {round(c.t*30)} | {c.name} | {c.desc} | {c.applied:+.1f} |")
    open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    log(f"Audio mix done in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
