#!/usr/bin/env python3
"""Effets sonores de LayJou Ball, synthétisés (aucun fichier tiers). Usage : python3 tool/build_sfx.py"""
import os, wave
import numpy as np

SR = 22050
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sfx")
rng = np.random.default_rng(3)


def t(d): return np.arange(int(SR * d)) / SR


def env(n, a=0.005, r=None, curve=4.0):
    x = np.ones(n)
    na = max(1, int(SR * a))
    x[:na] = np.linspace(0, 1, na)
    tail = np.linspace(1, 0, n - na) ** curve
    x[na:] *= tail
    return x


def tone(f0, f1, d, shape="sine", curve=4.0, a=0.004):
    tt = t(d)
    f = np.geomspace(f0, f1, len(tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    if shape == "sine": w = np.sin(ph)
    elif shape == "tri": w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif shape == "sq": w = np.tanh(3 * np.sin(ph))
    return w * env(len(tt), a, curve=curve)


def noise(d, lp=0.2, curve=3.0):
    n = rng.standard_normal(int(SR * d))
    out = np.zeros_like(n); acc = 0
    for i, v in enumerate(n):
        acc += lp * (v - acc); out[i] = acc
    return out / (np.abs(out).max() + 1e-9) * env(len(n), 0.002, curve=curve)


def seq(*parts, gap=0.0):
    res = []
    for p in parts:
        res.append(p)
        if gap: res.append(np.zeros(int(SR * gap)))
    return np.concatenate(res)


def mix(*xs):
    n = max(len(x) for x in xs)
    o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o


def save(name, x, vol=0.8):
    x = x / (np.abs(x).max() + 1e-9) * vol
    os.makedirs(OUT, exist_ok=True)
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


save("shoot", tone(900, 1500, 0.07, "tri", 3), 0.45)
save("bounce", tone(620, 540, 0.05, "sine", 5), 0.35)
save("hit", mix(tone(420, 260, 0.09, "tri", 4), 0.3 * noise(0.04, 0.5)), 0.55)
save("crit", mix(tone(1320, 1320, 0.16, "sine", 3), 0.5 * tone(1980, 1980, 0.12, "sine", 3), 0.3 * noise(0.03, 0.6)), 0.6)
save("kill", mix(tone(300, 900, 0.09, "sine", 2), seq(np.zeros(int(SR * 0.05)), tone(1500, 1500, 0.12, "sine", 4) * 0.5)), 0.7)
save("boom", mix(noise(0.45, 0.06, 2.0), tone(120, 45, 0.4, "sine", 2)), 0.9)
save("coin", seq(tone(988, 988, 0.07, "sq", 3) * 0.6, tone(1319, 1319, 0.18, "sq", 4) * 0.6), 0.5)
save("levelup", seq(*[tone(f, f, 0.09, "tri", 2) for f in (523, 659, 784, 1047)], tone(1319, 1319, 0.3, "tri", 3)), 0.6)
save("hurt", mix(tone(220, 90, 0.25, "sq", 2), 0.6 * noise(0.2, 0.15)), 0.75)
save("win", seq(*[tone(f, f, 0.12, "tri", 2) for f in (523, 659, 784)], mix(tone(1047, 1047, 0.5, "tri", 2), 0.5 * tone(1319, 1319, 0.5, "sine", 2))), 0.65)
save("lose", seq(*[tone(f, f * 0.97, 0.18, "tri", 2) for f in (523, 466, 415)], tone(349, 300, 0.45, "tri", 2)), 0.6)
save("click", tone(1200, 900, 0.035, "sine", 4), 0.4)
save("zap", mix(noise(0.16, 0.7, 2.5), 0.5 * tone(1800, 600, 0.16, "sq", 3)), 0.5)
save("freeze", mix(tone(2400, 3200, 0.2, "sine", 2) * 0.5, 0.4 * noise(0.2, 0.9)), 0.45)
print("ok", sorted(os.listdir(OUT)))
