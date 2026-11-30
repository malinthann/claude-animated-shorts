import asyncio
import json
import os
import subprocess
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = "en-US-AndrewNeural"
RATE = "+28%"

LINES = [
    "In sixteen thirty-seven, a single flower bulb cost more than an entire mansion.",
    "It's winter in Holland, and rare striped tulips are the pride of every merchant in town.",
    "One prized bulb hits ten thousand guilders, enough to buy a grand canal house.",
    "Soon, traders aren't even holding real flowers.",
    "Since bulbs stay underground all winter, crowds trade paper promises instead, passing slips hand to hand.",
    "A baker buys one at breakfast, flips it to a carpenter by lunch, and by dusk the same invisible bulb has doubled again.",
    "Nobody actually wants a tulip. They just bet someone richer will buy it tomorrow.",
    "Then one February morning in Haarlem, an auctioneer holds up a bulb, and not a single hand goes up.",
    "He cuts the price. Still silence. Within days, prices drop ninety-five percent.",
    "Luckily, almost nobody had paid real cash yet.",
    "Unluckily, everyone who felt rich was now holding a worthless scrap of paper.",
    "You see, every financial bubble is just a game of musical chairs.",
    "Ever played? Nobody panics while the music plays, because every runner is sure one empty chair is waiting.",
    "Those traders were sprinting around three chairs with twenty people in the room.",
    "Courts eventually let buyers cancel their deals for three and a half percent, turning tulips into finance's oldest warning.",
    "And those prized red-and-white stripes worth a mansion? Scientists later discovered they were caused by a plant virus, meaning Holland's smartest traders went broke over a sick onion.",
]

TEXT = " ".join(LINES)


async def main():
    mp3_path = os.path.join(HERE, "voice_raw.mp3")
    wav_path = os.path.join(HERE, "voice.wav")
    words_path = os.path.join(HERE, "words.json")

    comm = edge_tts.Communicate(TEXT, VOICE, rate=RATE, boundary="WordBoundary")
    words = []
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                d = chunk["duration"] / 1e7
                words.append({"w": chunk["text"], "s": round(s, 3), "e": round(s + d, 3)})

    # Shift timestamps if first word starts late (>0.12s), keeping ~0.06s lead-in (frame 2)
    lead = max(0.0, words[0]["s"] - 0.06) if words else 0.0
    for w in words:
        w["s"] = round(max(0.0, w["s"] - lead), 3)
        w["e"] = round(max(w["s"] + 0.03, w["e"] - lead), 3)

    # Convert to 48 kHz mono 24-bit WAV, trimming the same lead
    cmd = ["ffmpeg", "-y", "-v", "error"]
    if lead > 0.001:
        cmd += ["-ss", f"{lead:.4f}"]
    cmd += ["-i", mp3_path, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", wav_path]
    subprocess.run(cmd, check=True)

    # Probe exact wav duration
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav_path],
        text=True,
    ).strip())

    with open(words_path, "w", encoding="utf-8") as f:
        json.dump(words, f, indent=1)

    print(f"Generated {wav_path}: {dur:.3f}s ({len(words)} words, {len(words)/dur:.2f} wps, trimmed lead {lead:.3f}s)")
    # Print exact sentence start/end timestamps by advancing word count per sentence
    idx = 0
    for li, line in enumerate(LINES, 1):
        # match line start sequentially
        tokens = [t.strip(".,?!'\"-") for t in line.replace("-", " ").split() if t.strip(".,?!'\"-")]
        t_start = words[idx]["s"] if idx < len(words) else dur
        # advance until we match all tokens roughly
        first = tokens[0].lower()
        while idx < len(words) and words[idx]["w"].strip(".,?!'\"-").lower() != first:
            idx += 1
        t_start = words[idx]["s"] if idx < len(words) else dur
        # move forward by approximate word count
        end_idx = min(len(words) - 1, idx + len(line.split()) - 1)
        last = tokens[-1].lower()
        for k in range(max(idx, end_idx - 3), min(len(words), end_idx + 5)):
            if words[k]["w"].strip(".,?!'\"-").lower() == last:
                end_idx = k
                break
        t_end = words[end_idx]["e"] if end_idx < len(words) else dur
        print(f"  L{li:02d} @ {t_start:6.3f}s–{t_end:6.3f}s (f{round(t_start*30):4d}–f{round(t_end*30):4d}): {line}")
        idx = end_idx + 1


if __name__ == "__main__":
    asyncio.run(main())
