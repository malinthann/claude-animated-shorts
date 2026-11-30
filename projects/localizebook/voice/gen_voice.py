"""Synthesize Khmer voiceover for LocalizeBook 2026 Short via KiriTTS (Option A: per-line cached WAVs).
Reads KIRITTS_API_KEY from workspace .env or environment, caches each line by (model, voice, input, speed, instructions)
so re-runs never re-bill, trims edge silence, stitches with curated narrative pauses, and outputs:
  - voice.wav  (48 kHz mono PCM16, exact 30 fps frame boundary)
  - lines.json (exact per-line start/end seconds & frames)
  - words.json (speech spans for -3 dB music ducking)
"""
import hashlib
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
CACHE_DIR = os.path.join(HERE, "cache")

API_URL = "https://api.kiritts.com/v1/audio/speech"
MODEL = "kiritts"
VOICE = "Maly"
SPEED = 1.12  # crisp short-form storytelling pacing (never combine with instructions when != 1.0)
INSTRUCTIONS = None
SR = 48000

# (tag, Khmer+English text, pause_after_seconds)
LINES = [
    ("L01_hook",       "ម្ចាស់ហាងម្នាក់ លក់ដាច់អស់ស្តុករៀងរាល់ថ្ងៃ ប៉ុន្តែដល់ចុងខែ បែរជាគ្មានប្រាក់សល់ក្នុងធនាគារ សូម្បីតែមួយរៀល។", 0.30),
    ("L02_setting",    "ហាងរបស់គាត់មានភ្ញៀវចូលទិញពេញៗ តាំងពីព្រឹកដល់យប់ ហើយមើលទៅដូចជាកំពុងជោគជ័យខ្លាំងណាស់។", 0.25),
    ("L03_paper",      "ប៉ុន្តែនៅក្រោយហាង វិក្កយបត្រក្រដាសគរដូចភ្នំ សៀវភៅកត់ត្រាពាសពេញតុ ហើយស្តុកទំនិញក្នុងឃ្លាំង បាត់បង់មិនដឹងមូលហេតុ។", 0.28),
    ("L04_excel",      "ដល់ពាក់កណ្តាលអធ្រាត្រ គាត់នៅតែអង្គុយវាយតារាង Excel ដោយដៃ ទាំងភ្លេចបុងជំពាក់អ្នកផ្គត់ផ្គង់ ទាំងមិនដឹងថាទំនិញណាចំណេញ ឬខាត។", 0.28),
    ("L05_snap",       "ថ្ងៃមួយ ការបញ្ជាទិញដ៏ធំមួយចូលមកដល់ ប៉ុន្តែពេលគាត់បើកមើលគណនី គាត់ស្រឡាំងកាំង ព្រោះលុយបង្វិលអស់រលីង។", 0.36),
    ("L06a_luckily",   "សំណាងល្អ ការលក់របស់គាត់កើនឡើងទ្វេដង។", 0.28),
    ("L06b_unluckily", "សំណាងអាក្រក់ គាត់មិនដឹងថាប្រាក់ទាំងនោះហូរទៅណាអស់ទេ។", 0.30),
    ("L07_analogy1",   "អ្នកដឹងទេ ការដឹកនាំអាជីវកម្មដោយគ្មានប្រព័ន្ធគណនេយ្យច្បាស់លាស់ គឺដូចជាការបើកឡាននៅពេលយប់ ដោយមិនបើកភ្លើងហ្វាអញ្ចឹង។", 0.22),
    ("L08_analogy2",   "ទោះបីជាន់ហ្គែរលឿនប៉ុណ្ណាក៏ដោយ បើមើលផ្លូវខាងមុខមិនឃើញ នោះគ្រោះថ្នាក់នឹងមកដល់គ្រប់ពេល។", 0.40),
    ("L09_switch",     "នោះហើយជាមូលហេតុ ដែលម្ចាស់អាជីវកម្មឆ្លាតវៃក្នុងឆ្នាំ ២០២៦ ងាកមកប្រើ LocalizeBook។", 0.24),
    ("L10_features",   "កម្មវិធីគណនេយ្យលើ Cloud ដែលរចនាឡើងសម្រាប់អាជីវកម្មនៅកម្ពុជា មានទាំងភាសាខ្មែរ និងអង់គ្លេស អាចចេញវិក្កយបត្រ គ្រប់គ្រងស្តុក តាមដានលំហូរសាច់ប្រាក់ និងមើលរបាយការណ៍ហិរញ្ញវត្ថុភ្លាមៗ ទាំងលើកុំព្យូទ័រ និងទូរស័ព្ទដៃ។", 0.28),
    ("L11_cta",        "លែងវង្វេងជាមួយក្រដាស និងតារាងស្មុគស្មាញទៀតហើយ។ សាកល្បងប្រើ LocalizeBook ដោយឥតគិតថ្លៃរយៈពេល ៣០ ថ្ងៃ នៅថ្ងៃនេះ តាមរយៈ localizebook.com។", 0.0),
]


def load_api_key():
    key = os.environ.get("KIRITTS_API_KEY", "").strip()
    if key:
        return key
    env_path = os.path.join(REPO_ROOT, ".env")
    if os.path.exists(env_path):
        with open(env_path, encoding="utf-8") as f:
            for line in f:
                s = line.strip()
                if s.startswith("KIRITTS_API_KEY="):
                    return s.split("=", 1)[1].strip().strip("\"'")
    raise RuntimeError("KIRITTS_API_KEY not found in environment or .env")


def synth_line(api_key, text):
    os.makedirs(CACHE_DIR, exist_ok=True)
    payload = {
        "model": MODEL,
        "voice": VOICE,
        "input": text,
        "response_format": "wav",
        "speed": SPEED,
    }
    if INSTRUCTIONS and SPEED == 1.0:
        payload["instructions"] = INSTRUCTIONS
    h = hashlib.sha256(json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:16]
    raw_wav = os.path.join(CACHE_DIR, f"{h}.wav")
    if os.path.exists(raw_wav) and os.path.getsize(raw_wav) > 1000:
        return raw_wav, True

    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        API_URL,
        data=body,
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "LocalizeBookShort/1.0",
        },
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                audio = resp.read()
            with open(raw_wav, "wb") as f:
                f.write(audio)
            return raw_wav, False
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", "ignore")
            if e.code == 429 and "credit" not in err.lower() and attempt < 3:
                time.sleep(2.0 * (2 ** attempt))
                continue
            raise RuntimeError(f"KiriTTS HTTP {e.code}: {err}") from e


def load_48k_trimmed(wav_path):
    tmp_48k = wav_path + ".48k.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", wav_path, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", tmp_48k],
        check=True,
    )
    sr, x = wavfile.read(tmp_48k)
    os.remove(tmp_48k)
    assert sr == SR
    xf = x.astype(np.float64) / 32768.0
    # Trim leading/trailing near-silence while keeping 25ms breath margins
    amp = np.abs(xf)
    peak = max(float(amp.max()), 1e-6)
    nz = np.flatnonzero(amp > peak * 0.012)
    if len(nz):
        pad = int(0.025 * SR)
        a = max(0, int(nz[0]) - pad)
        b = min(len(xf), int(nz[-1]) + pad)
        xf = xf[a:b]
    # Soft 8ms edge fades so joins never click
    nf = min(int(0.008 * SR), len(xf) // 4)
    if nf > 0:
        xf[:nf] *= np.linspace(0.0, 1.0, nf)
        xf[-nf:] *= np.linspace(1.0, 0.0, nf)
    return xf


def main():
    api_key = load_api_key()
    wav_out = os.path.join(HERE, "voice.wav")

    lead_s = 0.14
    chunks = [np.zeros(int(lead_s * SR), dtype=np.float64)]
    cur_s = lead_s
    lines_meta = []
    words_meta = []

    total_chars = sum(len(t) for _, t, _ in LINES)
    print(f"Synthesizing {len(LINES)} lines ({total_chars} chars) with KiriTTS voice={VOICE} speed={SPEED}...")

    for tag, text, pause_after in LINES:
        raw_wav, cached = synth_line(api_key, text)
        xf = load_48k_trimmed(raw_wav)
        dur_s = len(xf) / SR
        s0 = cur_s
        s1 = cur_s + dur_s
        chunks.append(xf)
        lines_meta.append({
            "tag": tag,
            "s": round(s0, 3),
            "e": round(s1, 3),
            "f0": round(s0 * 30),
            "f1": round(s1 * 30),
            "text": text,
        })
        words_meta.append({"w": tag, "s": round(s0, 3), "e": round(s1, 3)})
        cur_s = s1
        if pause_after > 0:
            chunks.append(np.zeros(int(round(pause_after * SR)), dtype=np.float64))
            cur_s += pause_after
        src = "cache" if cached else "API"
        print(f"  [{src:5s}] {tag:15s} {s0:6.3f}s–{s1:6.3f}s (f{round(s0*30):4d}–f{round(s1*30):4d}) dur={dur_s:.2f}s")

    # Add 1.0s tail for end card ring-out and pad to exact 30fps frame boundary
    tail_s = 1.0
    chunks.append(np.zeros(int(tail_s * SR), dtype=np.float64))
    full = np.concatenate(chunks)

    # Normalize gently to -1.5 dBFS peak before handing to mix.py
    pk = float(np.abs(full).max())
    if pk > 1e-6:
        full = full * (10 ** (-1.5 / 20.0) / pk)

    total_frames = int(np.ceil((len(full) / SR) * 30))
    target_n = int(round((total_frames / 30.0) * SR))
    if len(full) < target_n:
        full = np.pad(full, (0, target_n - len(full)))
    else:
        full = full[:target_n]

    pcm16 = np.clip(np.round(full * 32767.0), -32768, 32767).astype(np.int16)
    wavfile.write(wav_out, SR, pcm16)

    with open(os.path.join(HERE, "lines.json"), "w", encoding="utf-8") as f:
        json.dump(
            {
                "provider": "kiritts",
                "model": MODEL,
                "voice": VOICE,
                "speed": SPEED,
                "total_frames": total_frames,
                "duration": round(total_frames / 30.0, 3),
                "lines": lines_meta,
            },
            f,
            ensure_ascii=False,
            indent=2,
        )
    with open(os.path.join(HERE, "words.json"), "w", encoding="utf-8") as f:
        json.dump(words_meta, f, indent=1)

    print(f"\nWrote {wav_out}: {total_frames / 30.0:.3f}s ({total_frames} frames @ 30fps)")


if __name__ == "__main__":
    main()
