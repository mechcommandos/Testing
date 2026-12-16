"""Sound effects and planet ambiences of Layjou Galaxy, built from the same instruments as the
music so the whole game shares one sound world: small wooden and bell tones, soft air, no harsh
clicks. Effects are mono one-shots; ambiences are stereo loops."""
import numpy as np

import synth as S
from synth import SR, TAU, Mix, Noise, edges, midi, tt


def tone(f0: float, f1: float, dur: float, tau: float, harmonics=((1, 1.0),), attack=0.004) -> np.ndarray:
    """A gliding tone (f0 -> f1, exponential) with an exponential fade of time constant `tau`."""
    n = int(dur * SR)
    t = tt(n)
    f = f0 * (f1 / f0) ** (t / dur)
    phase = TAU * np.cumsum(f) / SR
    y = sum(a * np.sin(k * phase) for k, a in harmonics)
    return edges(y * np.exp(-t / tau), attack, min(0.03, dur / 3))


def whoosh(noise: Noise, dur: float, f0: float, f1: float, width=0.22, bands=14, q=0.5) -> np.ndarray:
    """Air moving: narrow noise bands lit one after the other from f0 to f1."""
    n = int(dur * SR)
    t = tt(n) / dur
    y = np.zeros(n)
    for i in range(bands):
        k = i / (bands - 1)
        fc = f0 * (f1 / f0) ** k
        y += noise.band(n, fc * (1 - q / 2), fc * (1 + q / 2)) * np.exp(-((t - (0.1 + 0.8 * k)) / width) ** 2)
    return edges(y / np.max(np.abs(y)), 0.01, 0.05)


class Fx:
    """One effect: a non-looping mix with room for the tail."""

    def __init__(self, seconds: float, seed: int):
        self.m = Mix(seconds, seed, loop=False)
        self.noise = self.m.noise
        self.rng = self.m.rng

    def notes(self, inst, names, start=0.0, gap=0.07, dur=0.3, vel=0.8, gain=0.5, octave=0, **kw):
        for i, name in enumerate(names.split()):
            self.m.note(inst, midi(name) + 12 * octave, start + i * gap, dur, vel, gain=gain, **kw)

    def add(self, sig, t=0.0, gain=1.0, **kw):
        self.m.add(sig, t, gain=gain, **kw)

    def out(self, level: float, reverb=0.0, t60=1.0, echo=0.0, echo_time=0.12, fade=0.08) -> np.ndarray:
        x = self.m.render(reverb=reverb, t60=t60, echo=echo, echo_time=echo_time).mean(axis=1)
        x = edges(x, 0.001, fade)
        return x * (level / np.max(np.abs(x)))


# ---------------------------------------------------------------- interface

def tap(seed):
    fx = Fx(0.09, seed)
    fx.add(tone(1080, 800, 0.07, 0.016, ((1, 1.0), (2.4, 0.2))), gain=0.6)
    fx.add(fx.noise.band(int(0.01 * SR), 1500, 6000) * np.exp(-tt(int(0.01 * SR)) / 0.002), gain=0.08)
    return fx.out(0.42, fade=0.02)


def menu_open(seed):
    fx = Fx(0.5, seed)
    fx.notes(S.kalimba, 'G5 D6', gap=0.075, gain=0.5, rev=0.3)
    fx.add(whoosh(fx.noise, 0.2, 700, 2600), gain=0.05)
    return fx.out(0.5, reverb=0.25, t60=0.6)


def menu_close(seed):
    fx = Fx(0.5, seed)
    fx.notes(S.kalimba, 'D6 G5', gap=0.075, gain=0.5, rev=0.3)
    fx.add(whoosh(fx.noise, 0.2, 2600, 700), gain=0.05)
    return fx.out(0.46, reverb=0.25, t60=0.6)


def nope(seed):
    fx = Fx(0.4, seed)
    fx.notes(S.marimba, 'A3 A3', gap=0.12, gain=0.5, vel=0.7)
    return fx.out(0.5)


def confirm(seed):
    fx = Fx(0.7, seed)
    fx.notes(S.kalimba, 'C6 E6 G6', gap=0.06, gain=0.45, rev=0.3)
    return fx.out(0.55, reverb=0.3, t60=0.8)


# ---------------------------------------------------------------- player

def step(seed):
    fx = Fx(0.11, seed)
    k = fx.rng.uniform(0.9, 1.12)
    n = int(0.09 * SR)
    fx.add(fx.noise.band(n, 160 * k, 1100 * k) * np.exp(-tt(n) / 0.016), gain=0.5)
    fx.add(tone(170 * k, 95 * k, 0.09, 0.026), gain=0.6)
    return fx.out(0.34, fade=0.03)


def jump(seed):
    fx = Fx(0.26, seed)
    fx.add(tone(340, 760, 0.2, 0.085, ((1, 1.0), (2, 0.18))), gain=0.6)
    fx.add(whoosh(fx.noise, 0.18, 900, 3200), gain=0.06)
    return fx.out(0.42, fade=0.05)


def land(seed):
    fx = Fx(0.2, seed)
    n = int(0.12 * SR)
    fx.add(tone(140, 72, 0.16, 0.045), gain=0.8)
    fx.add(fx.noise.band(n, 200, 1400) * np.exp(-tt(n) / 0.022), gain=0.4)
    return fx.out(0.45, fade=0.05)


def thud(seed):
    fx = Fx(0.4, seed)
    n = int(0.22 * SR)
    fx.add(tone(120, 52, 0.3, 0.08), gain=0.9)
    fx.add(fx.noise.band(n, 150, 1800) * np.exp(-tt(n) / 0.045), gain=0.5)
    fx.m.hit(S.wood, 0.07, 0.4, gain=0.2, f=700.0)
    fx.m.hit(S.wood, 0.13, 0.25, gain=0.2, f=560.0)
    return fx.out(0.62, fade=0.08)


def wings(seed):
    fx = Fx(0.5, seed)
    w = whoosh(fx.noise, 0.42, 500, 3600)
    fx.add(w * (1 - 0.35 * (0.5 - 0.5 * np.cos(TAU * 17 * tt(len(w))))), gain=0.5)
    fx.add(tone(520, 900, 0.25, 0.1), 0.02, gain=0.08)
    return fx.out(0.4, fade=0.1)


def jet(seed):
    """Jetpack thrust, a one-second loop: fluttering air over a soft hum."""
    noise = Noise(seed)
    n = SR
    t = tt(n)
    air = noise.band(n, 220, 2600) * (1 - 0.3 * (0.5 - 0.5 * np.cos(TAU * 23 * t)))
    hiss = noise.band(n, 3000, 8000) * 0.25
    hum = 0.35 * np.sin(TAU * 92 * t) + 0.2 * np.sin(TAU * 184 * t)
    y = air + hiss + hum
    return y * (0.4 / np.max(np.abs(y)))


def warp(seed):
    """Hyperspace tunnel, a two-second loop that holds for as long as the trip lasts: rushing air,
    a low engine fifth and a slow shimmer. Every pulse fits the loop a whole number of times."""
    noise = Noise(seed)
    n = 2 * SR
    t = tt(n)
    air = noise.band(n, 260, 2400) * (0.75 + 0.25 * np.cos(TAU * 1.5 * t))
    shimmer = noise.band(n, 4200, 9000) * 0.22 * (0.6 + 0.4 * np.cos(TAU * 3.5 * t + 1.0))
    hum = 0.3 * np.sin(TAU * 55 * t) + 0.18 * np.sin(TAU * 82.5 * t) + 0.1 * np.sin(TAU * 110 * t)
    y = air + shimmer + hum * (0.85 + 0.15 * np.cos(TAU * 0.5 * t))
    return y * (0.4 / np.max(np.abs(y)))


def splash(seed):
    fx = Fx(0.6, seed)
    n = int(0.5 * SR)
    fx.add(fx.noise.band(n, 500, 6000) * np.exp(-tt(n) / 0.11) * np.minimum(tt(n) / 0.01, 1), gain=0.5)
    for i in range(4):
        fx.add(tone(500 + 200 * i, 1200 + 300 * i, 0.06, 0.03), 0.08 + 0.07 * i, gain=0.15)
    return fx.out(0.5, fade=0.15)


# ---------------------------------------------------------------- ship and travel

def door(seed):
    fx = Fx(0.9, seed)
    n = int(0.45 * SR)
    fx.add(fx.noise.band(n, 2200, 9000) * np.exp(-tt(n) / 0.1) * np.minimum(tt(n) / 0.015, 1), gain=0.3)
    fx.notes(S.vibes, 'E6 A6', start=0.1, gap=0.11, gain=0.3, rev=0.4)
    fx.add(tone(160, 90, 0.12, 0.04), 0.02, gain=0.3)
    return fx.out(0.5, reverb=0.25, t60=0.7)


def ignition(seed):
    fx = Fx(1.8, seed)
    n = int(1.6 * SR)
    t = tt(n)
    f = 52 * (150 / 52) ** (t / 1.6)
    phase = TAU * np.cumsum(f) / SR
    engine = sum(np.sin(k * phase) / k ** 1.3 for k in range(1, 7))
    trem = 1 - 0.25 * (0.5 - 0.5 * np.cos(TAU * np.cumsum(12 + 16 * t / 1.6) / SR))
    grow = (t / 1.6) ** 1.4
    fx.add(edges(engine * trem * grow, 0.02, 0.25), gain=0.4)
    fx.add(whoosh(fx.noise, 1.6, 300, 5000, width=0.4) * grow, gain=0.35)
    fx.notes(S.glock, 'A6 E7', start=1.25, gap=0.09, gain=0.08, rev=0.5)
    return fx.out(0.6, reverb=0.2, t60=0.9, fade=0.2)


def hyperspace(seed):
    fx = Fx(3.4, seed)
    rise = whoosh(fx.noise, 1.9, 180, 9000, width=0.15, bands=18)
    fx.add(rise * np.linspace(0.2, 1, len(rise)) ** 1.5, gain=0.5)
    for octave in (1, 2, 4):
        fx.add(tone(110 * octave, 440 * octave, 1.9, 5.0) * np.linspace(0, 1, int(1.9 * SR)) ** 2, gain=0.1 / octave ** 0.5)
    fx.add(tone(90, 38, 0.7, 0.2), 1.85, gain=0.8)
    fx.add(whoosh(fx.noise, 0.9, 7000, 500, width=0.35), 1.85, gain=0.3)
    for i in range(10):
        m = int(fx.rng.choice([81, 84, 86, 88, 91, 93, 96]))
        fx.m.note(S.glock, m, 1.95 + 0.085 * i + float(fx.rng.uniform(0, 0.03)), 0.3, 0.6, gain=0.09 * (1 - i / 14), rev=0.6)
    return fx.out(0.7, reverb=0.3, t60=1.4, fade=0.4)


def landing(seed):
    fx = Fx(1.9, seed)
    n = int(1.3 * SR)
    t = tt(n)
    f = 150 * (58 / 150) ** (t / 1.3)
    phase = TAU * np.cumsum(f) / SR
    engine = sum(np.sin(k * phase) / k ** 1.3 for k in range(1, 6))
    fall = (1 - t / 1.3) ** 0.7
    fx.add(edges(engine * fall, 0.05, 0.1), gain=0.3)
    fx.add(whoosh(fx.noise, 1.3, 4200, 280, width=0.4) * (0.4 + 0.6 * fall), gain=0.35)
    fx.add(tone(110, 48, 0.3, 0.09), 1.25, gain=0.7)
    k = int(0.3 * SR)
    fx.add(fx.noise.band(k, 1800, 8000) * np.exp(-tt(k) / 0.09), 1.3, gain=0.18)
    return fx.out(0.6, reverb=0.2, t60=0.8, fade=0.2)


# ---------------------------------------------------------------- world

def pickup(seed, names='E6 A6'):
    fx = Fx(0.7, seed)
    fx.notes(S.kalimba, names, gap=0.07, gain=0.5, rev=0.3)
    last = names.split()[-1]
    fx.notes(S.glock, last, start=0.07, gain=0.15, octave=1, rev=0.5)
    return fx.out(0.55, reverb=0.3, t60=0.8)


def plant(seed):
    fx = Fx(0.9, seed)
    fx.add(tone(380, 820, 0.09, 0.04), gain=0.4)
    fx.notes(S.glock, 'C6 E6 G6', start=0.1, gap=0.07, gain=0.22, rev=0.5)
    return fx.out(0.5, reverb=0.3, t60=0.9)


def scan(seed):
    fx = Fx(0.8, seed)
    for i, f in enumerate((880, 1175, 1568)):
        fx.add(tone(f, f * 1.02, 0.07, 0.05, ((1, 1.0), (2, 0.12))), i * 0.085, gain=0.35, rev=0.3)
    fx.add(whoosh(fx.noise, 0.3, 3000, 7000), 0.2, gain=0.04)
    return fx.out(0.45, reverb=0.3, t60=0.7)


def gift(seed):
    fx = Fx(1.4, seed)
    fx.notes(S.epiano, 'C5 E5 G5', gap=0.07, dur=0.6, gain=0.3, rev=0.4)
    fx.notes(S.glock, 'C6 G6', start=0.2, gap=0.09, gain=0.25, rev=0.5)
    return fx.out(0.55, reverb=0.35, t60=1.1)


def craft(seed):
    fx = Fx(1.2, seed)
    for i, t0 in enumerate((0.0, 0.09, 0.17, 0.24)):
        fx.m.hit(S.wood, t0, 0.6 + 0.1 * i, gain=0.3, f=900.0 + 120 * i)
    fx.notes(S.glock, 'G6 D7', start=0.34, gap=0.08, gain=0.3, rev=0.5)
    return fx.out(0.55, reverb=0.3, t60=0.9)


def equip(seed):
    fx = Fx(0.8, seed)
    fx.add(whoosh(fx.noise, 0.22, 900, 3600, width=0.3), gain=0.3)
    fx.notes(S.glock, 'A6', start=0.14, gain=0.28, rev=0.5)
    fx.notes(S.kalimba, 'E6', start=0.14, gain=0.25, rev=0.3)
    return fx.out(0.5, reverb=0.3, t60=0.8)


def place(seed):
    fx = Fx(0.35, seed)
    fx.notes(S.marimba, 'C5', gain=0.5)
    fx.add(tone(150, 80, 0.1, 0.03), gain=0.4)
    return fx.out(0.5)


# ---------------------------------------------------------------- rewards

def sparkle(seed):
    fx = Fx(1.2, seed)
    fx.notes(S.glock, 'G6 B6 D7 G7', gap=0.055, gain=0.3, rev=0.5)
    return fx.out(0.5, reverb=0.4, t60=1.1)


def success(seed):
    fx = Fx(2.2, seed)
    fx.notes(S.kalimba, 'C5 E5 G5 C6', gap=0.085, gain=0.4, rev=0.3)
    fx.notes(S.glock, 'C6 E6 G6 C7', gap=0.085, gain=0.16, rev=0.5)
    for name in ('E6', 'G6', 'C7'):
        fx.notes(S.musicbox, name, start=0.42, gain=0.26, rev=0.5)
    fx.notes(S.epiano, 'C4 G4 E5', start=0.42, gap=0.0, dur=0.9, gain=0.14, rev=0.4)
    fx.m.hit(S.triangle, 0.42, 0.8, gain=0.25, rev=0.5)
    return fx.out(0.7, reverb=0.4, t60=1.4)


def fanfare(seed):
    """The fair's flourish (a mini-game won, the park reopened): a waltz bar and its last chord."""
    fx = Fx(3.2, seed)
    beat = 0.17
    for i, name in enumerate('C6 F6 A6 C7 Bb6 A6 G6'.split()):
        fx.notes(S.calliope, name, start=i * beat, dur=beat * 0.9, gain=0.22, octave=-1, rev=0.3)
        fx.notes(S.glock, name, start=i * beat, gain=0.2, rev=0.4)
    end = 7 * beat
    for name in ('F5', 'A5', 'C6', 'F6'):
        fx.notes(S.calliope, name, start=end, dur=0.8, gain=0.13, rev=0.4)
    fx.notes(S.glock, 'F6 A6 C7 F7', start=end, gap=0.05, gain=0.2, rev=0.5)
    fx.notes(S.bass, 'F2', start=end, dur=0.8, gain=0.35)
    for i in range(8):
        fx.m.hit(S.tambourine, i * beat * 0.5 + 3 * beat, 0.5, gain=0.25)
    fx.m.hit(S.tambourine, end, 1.0, gain=0.5)
    fx.m.hit(S.triangle, end, 1.0, gain=0.3, rev=0.5)
    return fx.out(0.72, reverb=0.35, t60=1.3)


def solved(seed):
    fx = Fx(2.0, seed)
    fx.notes(S.celesta, 'A5 C#6 E6 A6', gap=0.08, gain=0.4, rev=0.5)
    fx.notes(S.glock, 'E7', start=0.34, gain=0.25, rev=0.6)
    fx.notes(S.musicbox, 'A6', start=0.34, gain=0.2, rev=0.6)
    return fx.out(0.62, reverb=0.45, t60=1.5, echo=0.3, echo_time=0.16)


# ---------------------------------------------------------------- puzzles and the fair

def crystal_turn(seed):
    fx = Fx(0.9, seed)
    fx.notes(S.celesta, 'E6', gain=0.45, rev=0.5)
    fx.notes(S.glock, 'B7', gain=0.08, rev=0.6)
    return fx.out(0.48, reverb=0.4, t60=1.2)


def crystal_align(seed):
    fx = Fx(1.9, seed)
    fx.notes(S.glock, 'A6 C#7 E7', gap=0.045, gain=0.3, rev=0.6)
    fx.notes(S.celesta, 'A5 E6', gap=0.045, gain=0.3, rev=0.5)
    fx.add(whoosh(fx.noise, 0.6, 4000, 9000, width=0.4), 0.05, gain=0.04)
    return fx.out(0.58, reverb=0.5, t60=1.6)


def bubble(seed):
    fx = Fx(0.45, seed)
    fx.add(tone(380, 1150, 0.07, 0.04), gain=0.5)
    fx.add(tone(520, 1500, 0.06, 0.035), 0.11, gain=0.4)
    return fx.out(0.46, reverb=0.2, t60=0.5)


def water_garden(seed):
    fx = Fx(1.9, seed)
    fx.notes(S.marimba, 'D5 F5 A5 D6', gap=0.085, gain=0.45, rev=0.4)
    fx.notes(S.vibes, 'A6', start=0.36, gain=0.2, rev=0.5)
    for i in range(3):
        fx.add(tone(450 + 150 * i, 1300 + 200 * i, 0.06, 0.035), 0.5 + 0.13 * i, gain=0.12, rev=0.4)
    return fx.out(0.6, reverb=0.4, t60=1.4)


def windup(seed):
    fx = Fx(0.6, seed)
    t0 = 0.0
    for i in range(7):
        fx.m.hit(S.wood, t0, 0.5 + 0.06 * i, gain=0.3, f=1000.0 + 90 * i)
        t0 += 0.075 * 0.88 ** i
    fx.m.hit(S.clank, t0, 0.7, gain=0.5, f=780.0)
    return fx.out(0.48, reverb=0.15, t60=0.5)


def sprinkle(seed):
    fx = Fx(1.8, seed)
    for i, f in enumerate((620, 780, 930)):
        fx.m.hit(S.clank, 0.06 * i, 0.7, gain=0.4, f=float(f), rev=0.3)
    fx.notes(S.glock, 'A6 C7 E7 A7', start=0.2, gap=0.06, gain=0.25, rev=0.5)
    return fx.out(0.58, reverb=0.35, t60=1.2)


def air_glide(seed):
    fx = Fx(0.8, seed)
    fx.add(whoosh(fx.noise, 0.4, 600, 3000), gain=0.35)
    fx.notes(S.musicbox, 'D6', start=0.18, gain=0.25, rev=0.5)
    return fx.out(0.44, reverb=0.3, t60=0.9)


def sugar(seed):
    fx = Fx(1.9, seed)
    n = int(0.2 * SR)
    fx.add(fx.noise.band(n, 400, 3000) * np.exp(-tt(n) / 0.05) * np.minimum(tt(n) / 0.01, 1), gain=0.25)
    fx.notes(S.musicbox, 'G5 B5 D6 G6', start=0.06, gain=0.4, gap=0.08, rev=0.5)
    fx.notes(S.glock, 'D7', start=0.4, gain=0.2, rev=0.6)
    return fx.out(0.6, reverb=0.4, t60=1.4)


def catch(seed):
    fx = Fx(0.6, seed)
    fx.notes(S.kalimba, 'G6', gain=0.5, rev=0.3)
    fx.notes(S.glock, 'D7', start=0.04, gain=0.2, rev=0.5)
    return fx.out(0.5, reverb=0.25, t60=0.6)


def beat(seed):
    fx = Fx(0.16, seed)
    fx.m.hit(S.wood, 0.0, 0.9, gain=0.5, f=1400.0)
    fx.add(tone(150, 70, 0.1, 0.03), gain=0.4)
    return fx.out(0.45, fade=0.03)


def miss(seed):
    fx = Fx(0.3, seed)
    fx.add(tone(420, 250, 0.18, 0.07, ((1, 1.0), (2, 0.1))), gain=0.5)
    return fx.out(0.3)


def ticket(seed):
    fx = Fx(1.5, seed)
    for i in range(5):
        fx.m.hit(S.wood, 0.06 * i, 0.5 + 0.1 * i, gain=0.3, f=1100.0 + 60 * i)
    fx.notes(S.glock, 'C7', start=0.34, gain=0.4, rev=0.5)
    fx.m.hit(S.triangle, 0.34, 0.9, gain=0.3, rev=0.5)
    return fx.out(0.58, reverb=0.3, t60=1.1)


# ---------------------------------------------------------------- friends' voices

def babble(seed, pitches, shape='sine', length=0.09, gap=0.11, bend=1.12, vibrato=0.0, level=0.46):
    """A few sung syllables: each friend has its own pitch, contour and grain."""
    fx = Fx(len(pitches) * gap + 0.4, seed)
    harmonics = {'sine': ((1, 1.0), (2, 0.2)), 'square': ((1, 1.0), (3, 0.3), (5, 0.12)), 'glass': ((1, 1.0), (2.76, 0.3)), 'reed': ((1, 1.0), (2, 0.45), (3, 0.2), (4, 0.08))}[shape]
    for i, f in enumerate(pitches):
        up = bend if i % 2 == 0 else 1 / bend
        y = tone(f, f * up, length, length * 0.7, harmonics, attack=0.012)
        if vibrato:
            y = y * (1 - vibrato * (0.5 - 0.5 * np.cos(TAU * 28 * tt(len(y)))))
        fx.add(y, i * gap, gain=0.4, rev=0.25)
    return fx.out(level, reverb=0.2, t60=0.5)


# ---------------------------------------------------------------- ambiences (stereo loops)

def swell(n: int, cycles: int, phase: float, floor=0.35) -> np.ndarray:
    """A slow breath that fits the loop exactly (`cycles` waves over its length)."""
    return floor + (1 - floor) * (0.5 - 0.5 * np.cos(TAU * cycles * np.arange(n) / n + phase))


def air(m: Mix, lo: float, hi: float, gain: float, cycles=(3, 5)) -> None:
    for ch, c in enumerate(cycles):
        side = np.zeros((m.n, 2))
        side[:, ch] = m.noise.band(m.n, lo, hi) * swell(m.n, c, float(m.rng.uniform(0, TAU)))
        side[:, 1 - ch] = side[:, ch] * 0.35
        m.add(side, 0.0, gain=gain)


def ambience(kind: str, seed: int) -> np.ndarray:
    m = Mix(20.0, seed)
    rng = m.rng
    spots = lambda count: sorted(rng.uniform(0.5, 19.0, count))
    if kind == 'pastelia':
        air(m, 350, 2400, 0.3)
        for t0 in spots(7):
            f = float(rng.uniform(2400, 3600))
            for j in range(int(rng.integers(2, 4))):
                m.add(tone(f, f * rng.uniform(1.15, 1.4), 0.07, 0.05), t0 + j * 0.11, gain=0.05, pan=float(rng.uniform(-0.8, 0.8)), rev=0.6)
    elif kind == 'cristallis':
        air(m, 90, 600, 0.35)
        for t0 in spots(8):
            m.add(tone(float(rng.uniform(1500, 2600)), 1300, 0.05, 0.02), t0, gain=0.07, pan=float(rng.uniform(-0.8, 0.8)), rev=0.8, dly=0.6)
        for t0 in spots(4):
            m.note(S.glock, int(rng.choice([88, 93, 95, 100])), t0, 0.4, 0.4, gain=0.035, pan=float(rng.uniform(-0.8, 0.8)), rev=0.9)
    elif kind == 'aquarion':
        air(m, 250, 1500, 0.3, cycles=(4, 4))
        air(m, 1500, 5000, 0.08, cycles=(4, 6))
        for t0 in spots(12):
            f = float(rng.uniform(350, 700))
            m.add(tone(f, f * 2.6, 0.06, 0.035), t0, gain=0.05, pan=float(rng.uniform(-0.8, 0.8)), rev=0.5)
    elif kind == 'nebuleuse':
        air(m, 1800, 7000, 0.16)
        air(m, 300, 900, 0.14, cycles=(2, 3))
        for t0 in spots(9):
            m.note(S.musicbox, int(rng.choice([86, 91, 93, 98])), t0, 0.4, 0.4, gain=0.03, pan=float(rng.uniform(-0.8, 0.8)), rev=0.9, dly=0.5)
    elif kind == 'ferraille':
        air(m, 80, 500, 0.3, cycles=(2, 3))
        t = tt(m.n)
        hum = (0.5 * np.sin(TAU * 60 * t) + 0.3 * np.sin(TAU * 120 * t) + 0.12 * np.sin(TAU * 180 * t)) * swell(m.n, 2, 0.0, 0.6)
        m.add(hum, 0.0, gain=0.07)
        for t0 in spots(6):
            m.hit(S.clank, t0, float(rng.uniform(0.4, 0.8)), gain=0.05, pan=float(rng.uniform(-0.8, 0.8)), rev=0.8, f=float(rng.choice([420, 560, 700])))
        for t0 in spots(3):
            m.add(tone(300, 520, 0.35, 0.3, ((1, 1.0), (2, 0.4), (3, 0.2))), t0, gain=0.025, pan=float(rng.uniform(-0.8, 0.8)), rev=0.6)
    elif kind == 'playora':
        air(m, 300, 2200, 0.24)
        for t0 in spots(6):
            m.note(S.glock, int(rng.choice([84, 89, 93, 96])), t0, 0.4, 0.4, gain=0.03, pan=float(rng.uniform(-0.8, 0.8)), rev=0.9, dly=0.4)
        for t0 in spots(5):
            m.add(tone(500, 900, 0.04, 0.02), t0, gain=0.03, pan=float(rng.uniform(-0.8, 0.8)), rev=0.6)
    else:
        raise ValueError(kind)
    return S.master(m.render(reverb=0.5, t60=2.4, echo=0.3, echo_time=0.37), rms_db=-27.0, air_db=2.0)


EFFECTS = {
    'tap': (tap, 101), 'open': (menu_open, 102), 'close': (menu_close, 103), 'nope': (nope, 104), 'confirm': (confirm, 105),
    'step-1': (step, 111), 'step-2': (step, 112), 'step-3': (step, 113), 'step-4': (step, 114),
    'jump': (jump, 121), 'land': (land, 122), 'thud': (thud, 123), 'wings': (wings, 124), 'splash': (splash, 126),
    'door': (door, 131), 'ignition': (ignition, 132), 'hyperspace': (hyperspace, 133), 'landing': (landing, 134),
    'pickup-1': (lambda s: pickup(s, 'E6 A6'), 141), 'pickup-2': (lambda s: pickup(s, 'D6 G6'), 142), 'pickup-3': (lambda s: pickup(s, 'G6 C7'), 143),
    'plant': (plant, 144), 'scan': (scan, 145), 'gift': (gift, 146), 'craft': (craft, 147), 'equip': (equip, 148), 'place': (place, 149),
    'sparkle': (sparkle, 151), 'success': (success, 152), 'fanfare': (fanfare, 153), 'solved': (solved, 154),
    'crystal-turn': (crystal_turn, 161), 'crystal-align': (crystal_align, 162), 'bubble': (bubble, 163), 'water-garden': (water_garden, 164),
    'windup': (windup, 165), 'sprinkle': (sprinkle, 166), 'air-glide': (air_glide, 167), 'sugar': (sugar, 168),
    'catch': (catch, 171), 'beat': (beat, 172), 'miss': (miss, 173), 'ticket': (ticket, 174),
    'voice-bulbine': (lambda s: babble(s, (330, 392, 294), 'reed', 0.13, 0.15, 1.18), 181),
    'voice-tournelle': (lambda s: babble(s, (587, 698, 784, 698), 'sine', 0.07, 0.085, 1.1), 182),
    'voice-cristallis': (lambda s: babble(s, (988, 1319, 1175), 'glass', 0.1, 0.12, 1.04), 183),
    'voice-aquarion': (lambda s: babble(s, (392, 523, 440, 587), 'sine', 0.08, 0.1, 1.45), 184),
    'voice-nebuleuse': (lambda s: babble(s, (698, 880, 784), 'sine', 0.14, 0.16, 1.06, vibrato=0.3), 185),
    'voice-ferraille': (lambda s: babble(s, (262, 392, 262, 330), 'square', 0.07, 0.1, 1.0, level=0.36), 186),
    'voice-cleodie': (lambda s: babble(s, (659, 784, 880, 1047), 'reed', 0.07, 0.09, 1.08, level=0.4), 187),
    'voice-pomplin': (lambda s: babble(s, (294, 370, 440), 'reed', 0.12, 0.14, 1.22), 188),
}
LOOPS = {'jet': (jet, 125), 'warp': (warp, 126)}
AMBIENCES = {name: 300 + i for i, name in enumerate(('pastelia', 'cristallis', 'aquarion', 'nebuleuse', 'ferraille', 'playora'))}
