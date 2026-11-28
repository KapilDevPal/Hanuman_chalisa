#!/usr/bin/env python3
"""Synthesise the Mandir sound effects (bell, aarti) as original WAVs.

The shankh sound (assets/sounds/shankh.mp3) is an ElevenLabs sound effect, not generated here.

Standard library only. Usage:  python3 scripts/gen_sounds.py assets/sounds
"""
import math
import os
import random
import struct
import sys
import wave

RATE = 22050


def write_wav(path, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    scale = 0.89 / peak
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s * scale * 32767)) for s in samples))


def bell_strike(duration, base=880.0, start=0.0, total=None, gain=1.0, out=None):
    """Inharmonic struck-bell partials with exponential decay."""
    n_total = int((total or duration) * RATE)
    out = out if out is not None else [0.0] * n_total
    partials = [(0.5, 0.6, 1.4), (1.0, 1.0, 2.2), (1.19, 0.5, 2.8), (1.56, 0.45, 3.5),
                (2.0, 0.35, 4.5), (2.74, 0.25, 6.0), (3.76, 0.15, 8.0)]
    s0 = int(start * RATE)
    for i in range(int(duration * RATE)):
        idx = s0 + i
        if idx >= len(out):
            break
        t = i / RATE
        attack = min(1.0, t / 0.004)
        v = 0.0
        for ratio, amp, decay in partials:
            f = base * ratio
            # slight beating between two close modes makes it shimmer
            v += amp * math.exp(-decay * t) * (math.sin(2 * math.pi * f * t)
                                               + 0.3 * math.sin(2 * math.pi * (f + 1.7) * t))
        out[idx] += gain * attack * v
    return out


def gen_bell():
    return bell_strike(3.2, base=820.0)


def gen_shankh():
    dur = 3.0
    out = []
    f0 = 233.0
    for i in range(int(dur * RATE)):
        t = i / RATE
        env = min(1.0, t / 0.45) * (1.0 if t < 2.3 else max(0.0, 1 - (t - 2.3) / 0.7))
        bend = 1 + 0.03 * min(1.0, t / 0.6)  # pitch rises as breath builds
        vib = 1 + 0.006 * math.sin(2 * math.pi * 5.2 * t)
        f = f0 * bend * vib
        v = (math.sin(2 * math.pi * f * t) + 0.55 * math.sin(4 * math.pi * f * t)
             + 0.3 * math.sin(6 * math.pi * f * t) + 0.12 * math.sin(8 * math.pi * f * t))
        v += 0.04 * (random.random() * 2 - 1)  # breath noise
        out.append(env * v)
    return out


def gen_aarti():
    dur = 7.5
    n = int(dur * RATE)
    out = [0.0] * n
    # warm drone (Sa + Pa)
    for i in range(n):
        t = i / RATE
        env = min(1.0, t / 0.8) * (1.0 if t < 6.6 else max(0.0, 1 - (t - 6.6) / 0.9))
        v = (math.sin(2 * math.pi * 146.8 * t) + 0.5 * math.sin(2 * math.pi * 220.0 * t)
             + 0.25 * math.sin(2 * math.pi * 293.6 * t))
        out[i] += 0.35 * env * v
    # small aarti ghanti rung in a steady rhythm
    t = 0.2
    k = 0
    while t < 6.9:
        bell_strike(1.2, base=1250.0 if k % 2 == 0 else 1180.0, start=t, total=dur,
                    gain=0.55, out=out)
        t += 0.42
        k += 1
    return out


def main():
    dest = sys.argv[1] if len(sys.argv) > 1 else "assets/sounds"
    os.makedirs(dest, exist_ok=True)
    random.seed(7)
    write_wav(os.path.join(dest, "bell.wav"), gen_bell())
    write_wav(os.path.join(dest, "aarti.wav"), gen_aarti())
    print("wrote bell.wav, aarti.wav to", dest)


if __name__ == "__main__":
    main()
