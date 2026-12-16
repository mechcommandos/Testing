"""Small offline synthesizer for Layjou Galaxy's sounds: instruments, noise, a looping mix bus
with reverb and echo, and mastering. Everything is computed from code (no samples); numpy only."""
import re
import wave

import numpy as np

SR = 44100
TAU = 2 * np.pi
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name: str) -> int:
    m = re.fullmatch(r'([A-G])([#b]?)(-?\d)', name)
    if not m:
        raise ValueError(f'bad note {name}')
    return 12 * (int(m.group(3)) + 1) + NOTE[m.group(1)] + {'#': 1, 'b': -1, '': 0}[m.group(2)]


def hz(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


def tt(n: int) -> np.ndarray:
    return np.arange(n) / SR


def edges(x: np.ndarray, attack=0.003, release=0.012) -> np.ndarray:
    """Short linear fades so no note starts or ends on a click."""
    y = np.array(x, dtype=np.float64)
    a, r = max(1, int(attack * SR)), max(1, int(release * SR))
    a, r = min(a, len(y)), min(r, len(y))
    y[:a] *= np.linspace(0, 1, a)
    y[-r:] *= np.linspace(1, 0, r)
    return y


def held(dur: float, ring: float, attack: float, release: float) -> np.ndarray:
    """Envelope of a sustained note: attack, hold until `dur`, then release."""
    n = int((dur + release) * SR)
    e = np.ones(n)
    a = max(1, int(attack * SR))
    e[:a] = np.linspace(0, 1, a) ** 1.5
    r = max(1, int(release * SR))
    e[-r:] *= np.linspace(1, 0, r) ** 2
    if ring > 0:
        e *= np.exp(-tt(n) / ring)
    return e


class Noise:
    """Band-limited noise, filtered in the frequency domain (smooth edges, no ringing)."""

    def __init__(self, seed: int):
        self.rng = np.random.default_rng(seed)

    def band(self, n: int, lo: float, hi: float, slope=0.35) -> np.ndarray:
        spec = np.fft.rfft(self.rng.standard_normal(n))
        f = np.fft.rfftfreq(n, 1 / SR)
        up = 1 / (1 + (lo / np.maximum(f, 1e-6)) ** (2 / slope)) if lo > 0 else 1.0
        down = 1 / (1 + (f / hi) ** (2 / slope)) if hi < SR / 2 else 1.0
        y = np.fft.irfft(spec * up * down, n)
        return y / (np.max(np.abs(y)) + 1e-12)


# ---------------------------------------------------------------- instruments
# Each takes a frequency, a duration in seconds and a velocity (0-1) and returns mono samples.

def kalimba(f, dur, vel, noise: Noise):
    ring = 1.5 * (440 / f) ** 0.35
    n = int(min(max(dur, 0.25) + ring, 3.2) * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / (ring * 0.42))
    y += 0.36 * np.sin(TAU * 2 * f * t) * np.exp(-t / (ring * 0.16))
    y += 0.14 * np.sin(TAU * 3 * f * t) * np.exp(-t / (ring * 0.07))
    y += (0.14 + 0.24 * vel) * np.sin(TAU * 5.42 * f * t) * np.exp(-t / 0.045)
    y += 0.05 * np.sin(TAU * 8.9 * f * t) * np.exp(-t / 0.018)
    k = int(0.012 * SR)
    y[:k] += 0.12 * vel * noise.band(k, 900, 5000) * np.exp(-tt(k) / 0.003)
    return edges(y, 0.0015, 0.05) * vel


def marimba(f, dur, vel, noise: Noise):
    ring = 0.75 * (330 / f) ** 0.45
    n = int(min(0.3 + ring * 2.2, 2.4) * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / (ring * 0.36))
    y += 0.28 * np.sin(TAU * 3.93 * f * t) * np.exp(-t / (ring * 0.08))
    y += 0.08 * np.sin(TAU * 9.2 * f * t) * np.exp(-t / 0.02)
    k = int(0.008 * SR)
    y[:k] += 0.2 * vel * noise.band(k, 500, 3500) * np.exp(-tt(k) / 0.002)
    return edges(y, 0.001, 0.04) * vel


def glock(f, dur, vel, noise: Noise):
    ring = 2.0 * (1200 / f) ** 0.4
    n = int(min(ring * 1.4 + 0.3, 3.4) * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / (ring * 0.33))
    y += 0.42 * np.sin(TAU * 2.756 * f * t) * np.exp(-t / (ring * 0.13))
    if 5.404 * f < 15000:
        y += 0.16 * vel * np.sin(TAU * 5.404 * f * t) * np.exp(-t / (ring * 0.05))
    return edges(y, 0.001, 0.08) * vel * 0.8


def musicbox(f, dur, vel, noise: Noise):
    ring = 1.7 * (880 / f) ** 0.35
    n = int(min(ring * 1.5 + 0.3, 3.4) * SR)
    t = tt(n)
    y = 0.5 * (np.sin(TAU * f * t) + np.sin(TAU * f * 1.0018 * t)) * np.exp(-t / (ring * 0.36))
    y += 0.22 * np.sin(TAU * 3.0 * f * t) * np.exp(-t / (ring * 0.09))
    if 5.8 * f < 15000:
        y += 0.08 * np.sin(TAU * 5.8 * f * t) * np.exp(-t / 0.03)
    return edges(y, 0.001, 0.08) * vel * 0.85


def celesta(f, dur, vel, noise: Noise):
    ring = 1.4 * (880 / f) ** 0.3
    n = int(min(ring * 1.5 + 0.3, 3.2) * SR)
    t = tt(n)
    index = 1.6 * vel * np.exp(-t / 0.07)
    y = np.sin(TAU * f * t + index * np.sin(TAU * 4 * f * t)) * np.exp(-t / (ring * 0.36))
    y += 0.2 * np.sin(TAU * 2 * f * t) * np.exp(-t / (ring * 0.15))
    return edges(y, 0.0015, 0.08) * vel * 0.8


def vibes(f, dur, vel, noise: Noise):
    ring = 2.2 * (440 / f) ** 0.3
    n = int(min(max(dur, 0.4) + ring, 3.6) * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / (ring * 0.4))
    y += 0.16 * np.sin(TAU * 4 * f * t) * np.exp(-t / 0.09)
    y *= 1 - 0.22 * (0.5 - 0.5 * np.cos(TAU * 4.6 * t))
    return edges(y, 0.003, 0.1) * vel * 0.9


def epiano(f, dur, vel, noise: Noise):
    ring = 1.5 * (220 / f) ** 0.3
    e = held(dur, ring, 0.004, 0.16)
    t = tt(len(e))
    index = (0.35 + 1.3 * vel) * np.exp(-t / 0.22) + 0.25
    y = np.sin(TAU * f * t + index * np.sin(TAU * f * t))
    y += 0.10 * vel * np.sin(TAU * f * t + 0.8 * np.exp(-t / 0.03) * np.sin(TAU * 14 * f * t)) * np.exp(-t / 0.35)
    return y * e * vel * 0.7


def harp(f, dur, vel, noise: Noise, ring=1.6, bright=1.0):
    """Plucked string by additive synthesis: every harmonic dies faster than the one below."""
    ring = ring * (330 / f) ** 0.3
    n = int(min(ring * 1.6 + 0.2, 3.2) * SR)
    t = tt(n)
    kmax = int(min(18, (0.42 * SR) // f))
    k = np.arange(1, kmax + 1)[:, None]
    amp = np.sin(k * np.pi * 0.21) / k ** (1.0 - 0.2 * bright * vel)
    decay = np.exp(-t[None, :] * (2.2 / ring) * (1 + 0.2 * (k - 1) ** 1.3))
    y = np.sum(amp * decay * np.sin(TAU * f * k * np.sqrt(1 + 0.00012 * k * k) * t[None, :]), axis=0)
    return edges(y / 1.3, 0.001, 0.06) * vel


def nylon(f, dur, vel, noise: Noise):
    return harp(f, dur, vel, noise, ring=0.9, bright=0.6)


def pizz(f, dur, vel, noise: Noise):
    return harp(f, dur, vel, noise, ring=0.32, bright=0.2) * 1.2


def bass(f, dur, vel, noise: Noise):
    e = held(dur, 1.6, 0.008, 0.07)
    t = tt(len(e))
    y = 0.8 * np.sin(TAU * f * t) + 0.6 * np.sin(TAU * 2 * f * t) * np.exp(-t / 1.2) + 0.28 * np.sin(TAU * 3 * f * t) * np.exp(-t / 0.5) + 0.1 * np.sin(TAU * 4 * f * t) * np.exp(-t / 0.25)
    return np.tanh(1.4 * y * e) / 1.4 * vel


def synthbass(f, dur, vel, noise: Noise):
    e = held(dur, 0.9, 0.004, 0.05)
    t = tt(len(e))
    y = np.zeros(len(e))
    for k in (1, 2, 3, 4, 5, 7):
        y += np.sin(TAU * k * f * t) / k ** 1.1 * (np.exp(-t * (k - 1) * 9.0) * 0.9 + 0.1 / k)
    return np.tanh(1.2 * y * e) / 1.2 * vel


def whistle(f, dur, vel, noise: Noise):
    e = held(dur, 0, 0.055, 0.11)
    t = tt(len(e))
    vib = 0.0045 * np.clip((t - 0.16) / 0.25, 0, 1) * np.sin(TAU * 5.1 * t)
    phase = TAU * f * np.cumsum(1 + vib) / SR
    y = np.sin(phase) + 0.10 * np.sin(2 * phase) + 0.04 * np.sin(3 * phase)
    y += 0.05 * noise.band(len(e), f * 0.9, f * 2.6)
    return y * e * vel * 0.6


def calliope(f, dur, vel, noise: Noise):
    e = held(dur, 0, 0.022, 0.07)
    t = tt(len(e))
    vib = 0.003 * np.sin(TAU * 5.8 * t)
    phase = TAU * f * np.cumsum(1 + vib) / SR
    y = np.sin(phase) + 0.42 * np.sin(2 * phase) + 0.16 * np.sin(3 * phase) + 0.07 * np.sin(4 * phase)
    y += 0.5 * np.sin(phase * 1.003)
    k = min(len(e), int(0.04 * SR))
    y[:k] += 0.35 * noise.band(k, 1500, 7000) * np.exp(-tt(k) / 0.012)
    return y * e * vel * 0.42


def softsquare(f, dur, vel, noise: Noise):
    e = held(dur, 1.2, 0.005, 0.05)
    t = tt(len(e))
    glide = 1 - 0.018 * np.exp(-t / 0.012)
    phase = TAU * f * np.cumsum(glide) / SR
    y = np.zeros(len(e))
    for k in (1, 3, 5, 7, 9):
        if k * f < 9000:
            y += np.sin(k * phase) / k ** 1.55
    return y * e * vel * 0.6


def pad(f, dur, vel, noise: Noise, rng: np.random.Generator):
    """Warm stereo pad: three slightly detuned soft voices per side, slow attack and release."""
    attack, release = min(0.9, dur * 0.4), 1.4
    n = int((dur + release) * SR)
    t = tt(n)
    e = np.ones(n)
    a, r = int(attack * SR), int(release * SR)
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    out = np.zeros((n, 2))
    for ch, cents in enumerate(((-7, 1, 8), (-9, -1, 6))):
        for c in cents:
            ff = f * 2 ** (c / 1200)
            ph = rng.uniform(0, TAU)
            for k, a_k in ((1, 1.0), (2, 0.42), (3, 0.22), (4, 0.11), (5, 0.06), (6, 0.03)):
                out[:, ch] += a_k * np.sin(TAU * ff * k * t + ph * k)
        out[:, ch] *= 1 + 0.12 * np.sin(TAU * rng.uniform(0.12, 0.3) * t + rng.uniform(0, TAU))
    return out * e[:, None] * vel * 0.16


# ---------------------------------------------------------------- percussion

def kick(vel, noise: Noise):
    n = int(0.32 * SR)
    t = tt(n)
    f = 46 + 70 * np.exp(-t / 0.028)
    return edges(np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.085), 0.002, 0.05) * vel


def rim(vel, noise: Noise):
    n = int(0.09 * SR)
    t = tt(n)
    y = np.sin(TAU * 830 * t) * np.exp(-t / 0.012) + 0.5 * np.sin(TAU * 1710 * t) * np.exp(-t / 0.008)
    y += 0.5 * noise.band(n, 1800, 6000) * np.exp(-t / 0.009)
    return edges(y, 0.0008, 0.02) * vel * 0.6


def brush(vel, noise: Noise):
    n = int(0.2 * SR)
    t = tt(n)
    return edges(noise.band(n, 1400, 7500) * np.exp(-t / 0.045), 0.006, 0.04) * vel * 0.5


def hat(vel, noise: Noise, length=0.05):
    n = int((length + 0.06) * SR)
    t = tt(n)
    return edges(noise.band(n, 7000, 14000) * np.exp(-t / (length * 0.45)), 0.001, 0.02) * vel * 0.4


def shaker(vel, noise: Noise):
    n = int(0.13 * SR)
    t = tt(n)
    e = np.minimum(t / 0.016, 1) * np.exp(-np.maximum(t - 0.016, 0) / 0.03)
    return edges(noise.band(n, 4200, 10500) * e, 0.002, 0.02) * vel * 0.45


def tambourine(vel, noise: Noise):
    n = int(0.3 * SR)
    t = tt(n)
    y = 0.7 * noise.band(n, 6000, 13000) * np.exp(-t / 0.05)
    for f in (7300, 9150, 10400):
        y += 0.12 * np.sin(TAU * f * t) * np.exp(-t / 0.07)
    return edges(y, 0.001, 0.03) * vel * 0.4


def wood(vel, noise: Noise, f=1300.0):
    n = int(0.12 * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.022) + 0.3 * np.sin(TAU * f * 2.42 * t) * np.exp(-t / 0.01)
    return edges(y, 0.0008, 0.02) * vel * 0.6


def clank(vel, noise: Noise, f=620.0):
    n = int(0.4 * SR)
    t = tt(n)
    y = np.zeros(n)
    for ratio, a, d in ((1, 1, 0.09), (1.47, 0.6, 0.07), (2.09, 0.5, 0.05), (2.56, 0.35, 0.04), (3.93, 0.2, 0.03)):
        y += a * np.sin(TAU * f * ratio * t) * np.exp(-t / d)
    y += 0.3 * noise.band(n, 2500, 9000) * np.exp(-t / 0.006)
    return edges(y, 0.0008, 0.03) * vel * 0.3


def triangle(vel, noise: Noise, f=4300.0):
    n = int(1.4 * SR)
    t = tt(n)
    y = np.sin(TAU * f * t) * np.exp(-t / 0.42) + 0.5 * np.sin(TAU * f * 1.52 * t) * np.exp(-t / 0.3) + 0.3 * np.sin(TAU * f * 2.2 * t) * np.exp(-t / 0.2)
    return edges(y, 0.001, 0.1) * vel * 0.22


# ---------------------------------------------------------------- mix bus

# Reference pitch used to level each instrument (its usual register).
REFERENCE = {'bass': 43, 'synthbass': 43, 'glock': 84, 'musicbox': 81, 'celesta': 81, 'pad': 60}

def pan_gains(pan: float):
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    return np.cos(a), np.sin(a)


class Mix:
    """A stereo bus of fixed length. Everything written past the end wraps to the start, and the
    reverb and echo are circular too, so the result loops with no seam."""

    def __init__(self, seconds: float, seed: int, loop=True):
        self.n = int(round(seconds * SR))
        self.loop = loop
        self.dry = np.zeros((self.n, 2))
        self.rev = np.zeros((self.n, 2))
        self.dly = np.zeros((self.n, 2))
        self.rng = np.random.default_rng(seed)
        self.noise = Noise(seed + 1)
        self.cache: dict = {}
        self.energy: dict[str, float] = {}

    def _write(self, bus: np.ndarray, sig: np.ndarray, start: int) -> None:
        m = len(sig)
        pos = 0
        while pos < m:
            i = (start + pos) % self.n if self.loop else start + pos
            if i >= self.n:
                return
            k = min(m - pos, self.n - i)
            bus[i:i + k] += sig[pos:pos + k]
            pos += k

    def add(self, sig: np.ndarray, t: float, gain=1.0, pan=0.0, rev=0.0, dly=0.0, tag='') -> None:
        if sig.ndim == 1:
            left, right = pan_gains(pan)
            st = np.stack([sig * left, sig * right], axis=1) * (gain * 1.4142)
        else:
            st = sig * gain
        start = int(round(t * SR))
        if tag:
            self.energy[tag] = self.energy.get(tag, 0.0) + float(np.sum(st ** 2))
        self._write(self.dry, st, start)
        if rev:
            self._write(self.rev, st * rev, start)
        if dly:
            self._write(self.dly, st * dly, start)

    def note(self, inst, m: float, t: float, dur: float, vel=0.8, **kw) -> None:
        """Plays instrument `inst` at midi pitch `m`; renders are cached per pitch and length."""
        key = (inst.__name__, round(m, 2), round(dur, 2), round(vel, 1))
        sig = self.cache.get(key)
        if sig is None:
            sig = self._play(inst, m, dur, round(vel, 1)) * self._trim(inst)
            self.cache[key] = sig
        self.add(sig, t, tag=inst.__name__, **kw)

    def _play(self, inst, m: float, dur: float, vel: float) -> np.ndarray:
        return inst(hz(m), dur, vel, self.noise, self.rng) if inst is pad else inst(hz(m), dur, vel, self.noise)

    def _trim(self, inst) -> float:
        """Every instrument peaks at 1 on a reference note, so the gains written in a score compare."""
        key = ('trim', inst.__name__)
        if key not in self.cache:
            self.cache[key] = 1 / np.max(np.abs(self._play(inst, REFERENCE.get(inst.__name__, 69), 0.6, 1.0)))
        return self.cache[key]

    def hit(self, drum, t: float, vel=0.8, variants=4, **kw) -> None:
        """Percussion with a few renders of each drum, taken in turn (no machine-gun repeats)."""
        f = kw.pop('f', None)
        pool = self.cache.setdefault(('hit', drum.__name__, f), [])
        if len(pool) < variants:
            pool.append(drum(1.0, self.noise, f) if f else drum(1.0, self.noise))
        sig = pool[int(self.rng.integers(len(pool)))]
        self.add(sig * vel, t, tag=drum.__name__, **kw)

    def render(self, reverb=0.3, t60=2.2, echo=0.0, echo_time=0.3, echo_feedback=0.35, bright=1.0) -> np.ndarray:
        out = self.dry.copy()
        if reverb:
            out += reverb * self._reverb(t60, bright)
        if echo:
            d = int(round(echo_time * SR))
            tap = self.dly
            for k in range(4):
                tap = (np.roll(tap, d, axis=0) if self.loop else self._shift(tap, d))[:, ::-1]
                out += echo * echo_feedback ** k * tap
        return out

    def _shift(self, x: np.ndarray, d: int) -> np.ndarray:
        y = np.zeros_like(x)
        if d < len(x):
            y[d:] = x[:-d]
        return y

    def _reverb(self, t60: float, bright: float) -> np.ndarray:
        """Convolution with a synthetic room: decorrelated noise per side, darker as it fades."""
        m = min(self.n, int(t60 * 1.3 * SR))
        t = tt(m)
        ir = np.zeros((self.n, 2))
        for ch in range(2):
            body = self.noise.band(m, 180, 9000 * bright) * np.exp(-6.9 * t / t60)
            air = self.noise.band(m, 3000, 14000 * bright) * np.exp(-6.9 * t / (t60 * 0.45)) * 0.6
            tail = (body + air) * np.minimum(t / 0.012, 1)
            ir[:m, ch] = tail / np.sqrt(np.sum(tail ** 2))
        spec = np.fft.rfft(self.rev, axis=0) * np.fft.rfft(ir, axis=0)
        return np.fft.irfft(spec, self.n, axis=0)


def master(x: np.ndarray, rms_db=-20.0, peak=0.89, lowcut=28.0, highcut=15000.0, air_db=0.0, air_hz=2600.0) -> np.ndarray:
    """Removes rumble and fizz, lifts the highs by `air_db` (sine-based instruments are dark), sets
    the loudness, then rounds off the few peaks above `peak`."""
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    shape = 1 / np.sqrt(1 + (lowcut / np.maximum(f, 1e-6)) ** 4) / np.sqrt(1 + (f / highcut) ** 6)
    shape = shape * (1 + (10 ** (air_db / 20) - 1) * f ** 2 / (f ** 2 + air_hz ** 2))
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * shape[:, None], n, axis=0)
    y *= 10 ** (rms_db / 20) / (loudness_rms(y) + 1e-12)
    return limit(y, peak)


def limit(x: np.ndarray, peak=0.89) -> np.ndarray:
    """Rounds off whatever rises above three quarters of `peak`; the rest is untouched."""
    y = np.array(x, dtype=np.float64)
    knee = peak * 0.75
    over = np.abs(y) > knee
    y[over] = np.sign(y[over]) * (knee + (peak - knee) * np.tanh((np.abs(y[over]) - knee) / (peak - knee)))
    return y


def loudness_rms(x: np.ndarray) -> float:
    """RMS after a rough ear weighting (less bass, a little more presence), like loudness meters."""
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    w = 1 / np.sqrt(1 + (90 / np.maximum(f, 1e-6)) ** 4) * (1 + 0.5 / (1 + (1600 / np.maximum(f, 1e-6)) ** 2))
    y = np.fft.irfft(np.fft.rfft(x, axis=0) * (w[:, None] if x.ndim == 2 else w), n, axis=0)
    return float(np.sqrt(np.mean(y ** 2)))


def write_wav(path: str, x: np.ndarray) -> None:
    data = np.clip(x, -1, 1)
    pcm = (data * 32767.0).round().astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(1 if pcm.ndim == 1 else pcm.shape[1])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
