"""Time each word of the spectrum oaths for the on-screen captions.

    python tools/oath_timing.py

Reads the raw voice recordings in audio-src/voice/ring_<name>.wav, finds where
the voice speaks and where it pauses, and lines the pauses up with the
punctuation of the script below. Within each phrase, words are spread across
the speech in proportion to their length. Writes oath-captions.js.

The mixed tracks start the voice LEAD seconds in (see tools/mix_oath.mjs), so
that is added to every time. Re-run this after replacing a recording.
"""

import json
import re
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
VOICE_DIR = ROOT / "audio-src" / "voice"
OUT = ROOT / "oath-captions.js"
LEAD = 1.6  # mix_oath.mjs --lead

# The scripts as spoken. Line breaks are the caption cards; words in CAPS-free
# brackets are not used. Emphasised words get the ring's colour.
SCRIPTS = {
    "ring_rage": {
        "lines": [
            "With blood and rage of crimson red,",
            "we fill men's souls with darkest dread.",
            "Together with our hellish hate,",
            "we'll burn you all... that is your fate!",
        ],
        "key": ["blood", "rage", "red", "dread", "hate", "burn", "fate"],
    },
    "ring_avarice": {
        "lines": [
            "What's mine is mine,",
            "and mine, and mine.",
            "And mine, and mine, and mine!",
            "Not yours!",
        ],
        "key": ["mine", "yours"],
    },
    "ring_fear": {
        "lines": [
            "In blackest day, in brightest night,",
            "beware your fears made into light.",
            "Let those who try to stop what's right,",
            "burn like my power... Sinestro's might!",
        ],
        "key": ["fears", "light", "burn", "sinestro's", "might"],
    },
    "ring_hope": {
        "lines": [
            "In fearful day, in raging night,",
            "with strong hearts full, our souls ignite.",
            "When all seems lost in the War of Light,",
            "look to the stars... for hope burns bright!",
        ],
        "key": ["ignite", "light", "stars", "hope", "bright"],
    },
    "ring_compassion": {
        "lines": [
            "Tor Lorek San, Bor Nakka Mur.",
            "Natromo Faan Tornek Wot Ur.",
            "Ter Lantern Ker Lo Abin Sur,",
            "Taan Lek Lek Nok... Formorrow Sur!",
        ],
        "key": ["abin", "sur", "formorrow"],
    },
    "ring_love": {
        "lines": [
            "For hearts long lost and full of fright,",
            "for those alone in blackest night.",
            "Accept our ring and join our fight,",
            "love conquers all with Violet's light!",
        ],
        "key": ["hearts", "love", "violet's", "light"],
    },
    "ring_life": {
        "lines": [
            "In brightest day there will be light,",
            "to cleanse the soul and set wrongs right.",
            "When darkness falls, look to the skies.",
            "A new dawn comes... let there be light!",
        ],
        "key": ["light", "skies", "dawn"],
    },
    "ring_death": {
        "lines": [
            "The blackest night falls from the skies.",
            "The darkness grows as all light dies.",
            "We crave your hearts and your demise.",
            "By my black hand... the dead shall rise!",
        ],
        "key": ["blackest", "dies", "demise", "dead", "rise"],
    },
}

# Willpower is the owner's own recording; its timing was measured by hand in
# oath.js (TRACK_CUES). Parts are [start, end, words].
WILLPOWER = {
    "lines": [
        ("In brightest day, in blackest night,", [[0.35, 1.5, 3], [2.95, 4.1, 3]]),
        ("No evil shall escape my sight.", [[5.0, 7.3, 6]]),
        ("Let those who worship evil's might,", [[9.1, 11.7, 6]]),
        ("Beware my power... Green Lantern's light!", [[13.15, 14.25, 3], [15.55, 16.85, 3]]),
    ],
    "key": ["brightest", "blackest", "night", "evil", "sight", "might", "power", "green", "lantern's", "light"],
}

FRAME = 0.02


def read_mono(path):
    with wave.open(str(path), "rb") as w:
        rate, ch, width = w.getframerate(), w.getnchannels(), w.getsampwidth()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype={2: np.int16, 4: np.int32}[width])
    data = data.reshape(-1, ch).mean(axis=1).astype(np.float64)
    return data / float(np.iinfo({2: np.int16, 4: np.int32}[width]).max), rate


def speech_regions(samples, rate):
    """[(start, end)] in seconds where the voice is speaking."""
    hop = int(rate * FRAME)
    n = len(samples) // hop
    rms = np.sqrt(np.mean(samples[: n * hop].reshape(n, hop) ** 2, axis=1))
    threshold = max(rms.max() * 0.06, 1e-4)
    active = rms > threshold

    regions, start = [], None
    for i, on in enumerate(active):
        if on and start is None:
            start = i
        elif not on and start is not None:
            regions.append([start * FRAME, i * FRAME])
            start = None
    if start is not None:
        regions.append([start * FRAME, n * FRAME])

    # Bridge tiny gaps inside words; drop clicks.
    merged = []
    for r in regions:
        if merged and r[0] - merged[-1][1] < 0.09:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    return [r for r in merged if r[1] - r[0] > 0.06]


def phrases_of(lines):
    """Split the script at punctuation into phrases of words."""
    phrases = []
    for li, line in enumerate(lines):
        words = line.split()
        current = []
        for wi, word in enumerate(words):
            current.append((li, wi, word))
            if re.search(r"[,.!?;:]$|\.\.\.$", word):
                phrases.append(current)
                current = []
        if current:
            phrases.append(current)
    return phrases


def weight(word):
    return len(re.sub(r"[^A-Za-z']", "", word)) + 2


def spread(words, segments):
    """Start time for each word, spread over the speech segments by length."""
    total_speech = sum(e - s for s, e in segments)
    total_weight = sum(weight(w) for w in words)
    times, acc = [], 0.0
    for w in words:
        pos = acc / total_weight * total_speech
        for s, e in segments:
            if pos <= e - s + 1e-9:
                times.append(s + pos)
                break
            pos -= e - s
        acc += weight(w)
    return times


def align(regions, phrases):
    """Choose which pauses are phrase breaks.

    Dramatic pauses inside a line can be longer than the breath between lines,
    so the longest pauses alone are not enough. Each phrase should take about
    its share of the speaking time (by word length), and breaks prefer long
    pauses. Dynamic programming finds the split that best fits both.
    Returns region indexes where each phrase starts (plus the end), or None.
    """
    R, P = len(regions), len(phrases)
    if R < P:
        return None
    dur = [e - s for s, e in regions]
    prefix = np.concatenate([[0.0], np.cumsum(dur)])
    total = prefix[-1]
    weights = [sum(weight(w) for _, _, w in p) for p in phrases]
    W = float(sum(weights))
    gap = [0.0] + [regions[i][0] - regions[i - 1][1] for i in range(1, R)]

    INF = float("inf")
    cost = np.full((P + 1, R + 1), INF)
    back = np.zeros((P + 1, R + 1), dtype=int)
    cost[0][0] = 0.0
    for p in range(1, P + 1):
        for j in range(p, R + 1):
            for i in range(p - 1, j):
                if cost[p - 1][i] == INF:
                    continue
                share = (prefix[j] - prefix[i]) / total - weights[p - 1] / W
                c = cost[p - 1][i] + 40 * share * share
                if i > 0:
                    c -= min(gap[i], 1.2)  # reward breaking at a long pause
                if c < cost[p][j]:
                    cost[p][j] = c
                    back[p][j] = i
    bounds, j = [R], R
    for p in range(P, 0, -1):
        j = back[p][j]
        bounds.append(j)
    return bounds[::-1]


def time_script(name, script):
    samples, rate = read_mono(VOICE_DIR / f"{name}.wav")
    regions = speech_regions(samples, rate)
    phrases = phrases_of(script["lines"])

    bounds = align(regions, phrases)
    if bounds is None:
        # Fewer pauses than phrases: time the whole oath as one phrase.
        groups = [[w for p in phrases for w in p]]
        chunks = [regions]
    else:
        chunks = [regions[bounds[i]: bounds[i + 1]] for i in range(len(phrases))]
        groups = phrases

    lines = [[None] * len(l.split()) for l in script["lines"]]
    for group, chunk in zip(groups, chunks):
        for (li, wi, word), t in zip(group, spread([w for _, _, w in group], chunk)):
            lines[li][wi] = [word, round(t + LEAD, 2)]
    end = round(regions[-1][1] + LEAD, 2)
    return {"lines": lines, "key": script["key"], "end": end}


def time_willpower():
    lines = []
    for text, parts in WILLPOWER["lines"]:
        words = text.split()
        out, i = [], 0
        for start, end, count in parts:
            chunk = words[i: i + count]
            for word, t in zip(chunk, spread(chunk, [(start, end)])):
                out.append([word, round(t, 2)])
            i += count
        lines.append(out)
    return {"lines": lines, "key": WILLPOWER["key"], "end": 17.3}


def main():
    captions = {"oath_track": time_willpower()}
    for name, script in SCRIPTS.items():
        captions[name] = time_script(name, script)
        first = captions[name]["lines"][0][0][1]
        print(f"{name}: voice {first:.2f}s to {captions[name]['end']:.2f}s")

    OUT.write_text(
        "// Word timings for the spectrum oaths, in seconds from the start of each\n"
        "// track. Generated by tools/oath_timing.py; edit the script there and re-run.\n"
        "export const CAPTIONS = " + json.dumps(captions, indent=1) + ";\n",
        encoding="utf-8",
    )
    print(f"wrote {OUT.name}")


if __name__ == "__main__":
    main()
