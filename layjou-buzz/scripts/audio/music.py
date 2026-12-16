"""The music of Layjou Galaxy: one tune per planet, arranged for the day and for the night, and
the Nuage-Fusée cabin theme. Day and night share tempo, length and harmony, so the game can
cross-fade them at dusk without leaving the song."""
import numpy as np

import synth as S
from synth import Mix, midi

QUALITIES = {
    '': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11),
    'sus4': (0, 5, 7), '6': (0, 4, 7, 9), 'add9': (0, 4, 7, 14),
}


def chord(sym: str):
    """'Am7' or 'G/B' -> (pitch classes of the chord, pitch class of the bass)."""
    head, _, slash = sym.partition('/')
    root = S.NOTE[head[0]]
    rest = head[1:]
    if rest[:1] in ('#', 'b'):
        root += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    pcs = [(root + i) % 12 for i in QUALITIES[rest]]
    bass = root % 12
    if slash:
        bass = (S.NOTE[slash[0]] + {'#': 1, 'b': -1}.get(slash[1:], 0)) % 12
    return pcs, bass


def voicing(sym: str, lo: int) -> list[int]:
    """Chord tones stacked upward from `lo`: neighbouring chords share a register and move little."""
    pcs, _ = chord(sym)
    return sorted(lo + (pc - lo) % 12 for pc in pcs)


def bass_note(sym: str, lo=40) -> int:
    _, b = chord(sym)
    return lo + (b - lo) % 12


def parse_bar(bar: str, meter: float):
    out, beat = [], 0.0
    for tok in bar.split():
        name, _, d = tok.partition(':')
        out.append((None if name == '-' else midi(name), beat, float(d)))
        beat += float(d)
    if abs(beat - meter) > 1e-6:
        raise ValueError(f'bar "{bar}" lasts {beat} beats, expected {meter}')
    return out


class Song:
    def __init__(self, spec: dict, seed: int):
        self.spec = spec
        self.meter = spec['meter']
        self.beat = 60 / spec['bpm']
        self.swing = spec.get('swing', 0.0)
        self.sections = []  # (letter, first bar, pass number of that letter)
        self.chords: list[list[str]] = []
        self.tune: list[list] = []
        seen: dict[str, int] = {}
        for letter in spec['form']:
            self.sections.append((letter, len(self.chords), seen.get(letter, 0)))
            seen[letter] = seen.get(letter, 0) + 1
            for sym, bar in zip(spec['chords'][letter], spec['melody'][letter], strict=True):
                self.chords.append(sym.split())
                self.tune.append(parse_bar(bar, self.meter))
        self.bars = len(self.chords)
        self.seconds = self.bars * self.meter * self.beat
        self.mix = Mix(self.seconds, seed)
        self.rng = np.random.default_rng(seed + 7)

    def at(self, bar: int, beat: float, human=0.0) -> float:
        if self.swing and abs(beat % 1 - 0.5) < 1e-6:
            beat += self.swing * 0.5
        return (bar * self.meter + beat) * self.beat + (float(self.rng.normal(0, human)) if human else 0.0)

    def chord_at(self, bar: int, beat: float) -> str:
        row = self.chords[bar]
        return row[min(len(row) - 1, int(beat / self.meter * len(row)))]

    def bars_of(self, letters: str, passes=None) -> list[int]:
        out = []
        for letter, first, nth in self.sections:
            if letter in letters and (passes is None or nth in passes):
                out += range(first, first + len(self.spec['chords'][letter]))
        return out

    # ----- layers -----
    def melody(self, bars, inst, gain, octave=0, vel=0.8, legato=0.92, strong_only=False, human=0.005, **kw):
        for b in bars:
            for m, beat, d in self.tune[b]:
                if m is None or (strong_only and (beat % 1 or (d < 1 and beat % 2))):
                    continue
                accent = 1.0 if beat == 0 else 0.9 if beat % 1 == 0 else 0.8
                v = float(np.clip(vel * accent * self.rng.uniform(0.94, 1.04), 0.1, 1))
                self.mix.note(inst, m + 12 * octave, self.at(b, beat, human), d * self.beat * legato, v, gain=gain, **kw)

    def pad(self, bars, gain, lo=55, **kw):
        for b in bars:
            row = self.chords[b]
            span = self.meter / len(row)
            for i, sym in enumerate(row):
                for m in voicing(sym, lo):
                    self.mix.note(S.pad, m, self.at(b, i * span), span * self.beat, 0.8, gain=gain, **kw)

    def bass(self, bars, inst, gain, hits, lo=40, **kw):
        """`hits`: (beat, length in beats, interval above the bass note in semitones)."""
        for b in bars:
            for beat, d, up in hits:
                m = bass_note(self.chord_at(b, beat), lo) + up
                self.mix.note(inst, m, self.at(b, beat, 0.003), d * self.beat, 0.85, gain=gain, **kw)

    def arp(self, bars, inst, gain, pattern, step, lo=60, vel=0.7, dur=None, sway=0.0, **kw):
        pan = kw.pop('pan', 0.0)
        for b in bars:
            for i, idx in enumerate(pattern):
                if idx is None:
                    continue
                beat = i * step
                v = voicing(self.chord_at(b, beat), lo)
                ladder = v + [x + 12 for x in v]
                accent = 1.0 if beat % 1 == 0 else 0.82
                where = pan + sway * np.sin(2 * np.pi * (b * self.meter + beat) / (self.meter * 4))
                self.mix.note(inst, ladder[idx % len(ladder)], self.at(b, beat, 0.004), (dur or step) * self.beat,
                              float(np.clip(vel * accent * self.rng.uniform(0.9, 1.05), 0.1, 1)), gain=gain, pan=where, **kw)

    def stabs(self, bars, inst, gain, beats, lo=58, dur=0.4, strum=0.0, vel=0.7, **kw):
        for b in bars:
            for beat in beats:
                for i, m in enumerate(voicing(self.chord_at(b, beat), lo)):
                    self.mix.note(inst, m, self.at(b, beat, 0.003) + i * strum, dur * self.beat, vel, gain=gain, **kw)

    def drums(self, bars, drum, gain, pattern: str, step=0.5, vel=0.8, **kw):
        """`pattern`: one character per step; x = hit, o = soft hit, anything else = rest."""
        for b in bars:
            for i, c in enumerate(pattern):
                if c in 'xo':
                    v = vel * (1.0 if c == 'x' else 0.5) * self.rng.uniform(0.9, 1.08)
                    self.mix.hit(drum, self.at(b, i * step, 0.003), v, gain=gain, **kw)

    def sparkles(self, bars, inst, gain, every=2, lo=84, **kw):
        for b in bars[::every]:
            beat = float(self.rng.choice(np.arange(0.5, self.meter, 0.5)))
            v = voicing(self.chord_at(b, beat), lo)
            self.mix.note(inst, int(self.rng.choice(v)), self.at(b, beat), 0.5, 0.5, gain=gain, pan=float(self.rng.uniform(-0.7, 0.7)), **kw)


# ---------------------------------------------------------------- the tunes
# Chords: one bar per entry ("Dm7 G" = two chords sharing the bar). Melody: "note:beats", - = rest.

PASTELIA = dict(
    bpm=88, meter=4, form='ABA', lead=S.musicbox,
    chords=dict(
        A=['C', 'Am7', 'F', 'G', 'C', 'Am7', 'Dm7', 'G'],
        B=['F', 'C/E', 'Dm7', 'G', 'F', 'Em7', 'Dm7 G', 'C'],
    ),
    melody=dict(
        A=['E5:1 G5:1 C6:1.5 G5:.5', 'A5:1 G5:1 E5:2', 'F5:1 A5:1 C6:1.5 A5:.5', 'B5:1 A5:1 G5:2',
           'E5:1 G5:1 C6:1.5 D6:.5', 'E6:1 D6:1 C6:2', 'F5:1 A5:1 D6:1 C6:1', 'B5:1.5 A5:.5 G5:2'],
        B=['A5:2 C6:1 A5:1', 'G5:2 E5:2', 'F5:2 A5:1 F5:1', 'D5:1 E5:1 G5:2',
           'A5:2 C6:1 D6:1', 'E6:2 B5:1 G5:1', 'F5:1 A5:1 G5:1 B5:1', 'C6:3 -:1'],
    ),
)

CRISTALLIS = dict(
    bpm=96, meter=3, form='AABA', lead=S.celesta,
    chords=dict(
        A=['A', 'E/G#', 'F#m', 'D', 'A', 'E/G#', 'Bm7', 'E'],
        B=['D', 'A/C#', 'Bm7', 'E', 'F#m', 'D', 'Bm7', 'E'],
    ),
    melody=dict(
        A=['C#6:1 E6:1 A6:1', 'G#6:2 E6:1', 'A5:1 C#6:1 F#6:1', 'F#6:2 D6:1',
           'C#6:1 E6:1 A6:1', 'B6:2 G#6:1', 'A6:1 F#6:1 D6:1', 'E6:3'],
        B=['F#6:2 A6:1', 'E6:2 C#6:1', 'D6:2 F#6:1', 'E6:2 B5:1',
           'C#6:1 F#6:1 A6:1', 'A6:2 F#6:1', 'D6:1 E6:1 F#6:1', 'G#6:2 E6:1'],
    ),
)

AQUARION = dict(
    bpm=80, meter=4, form='ABA', lead=S.vibes,
    chords=dict(
        A=['Dm7', 'Bbmaj7', 'F', 'C', 'Dm7', 'Bbmaj7', 'Gm7', 'A'],
        B=['Bb', 'C', 'Am7', 'Dm', 'Gm7', 'C', 'F', 'A'],
    ),
    melody=dict(
        A=['A5:1.5 F5:.5 D5:1 F5:1', 'A5:1.5 F5:.5 D5:2', 'C6:1.5 A5:.5 F5:1 A5:1', 'G5:1.5 E5:.5 G5:2',
           'A5:1.5 F5:.5 D5:1 F5:1', 'A5:1 Bb5:1 D6:2', 'D6:1 Bb5:1 G5:1 Bb5:1', 'A5:1.5 C#6:.5 E6:2'],
        B=['D6:2 F6:2', 'E6:3 G5:1', 'C6:2 E6:2', 'F6:1 E6:1 D6:2',
           'Bb5:2 D6:2', 'C6:2 E6:1 G6:1', 'F6:2 C6:1 A5:1', 'A5:1 C#6:1 E6:2'],
    ),
)

NEBULEUSE = dict(
    bpm=116, meter=4, form='AABA', swing=0.3, lead=S.musicbox,
    chords=dict(
        A=['G', 'Em', 'C', 'D', 'G', 'Em', 'Am7 D7', 'G D7'],
        B=['C', 'G/B', 'Am7', 'D', 'C', 'G/B', 'A7', 'D7'],
    ),
    melody=dict(
        A=['B5:.5 D6:.5 G6:1 D6:.5 B5:.5 D6:1', 'G6:.5 E6:.5 B5:1 E6:2', 'C6:.5 E6:.5 G6:1 E6:.5 C6:.5 E6:1', 'D6:.5 F#6:.5 A6:1 F#6:2',
           'B5:.5 D6:.5 G6:1 D6:.5 B5:.5 D6:1', 'G6:.5 E6:.5 B5:1 E6:1 G6:1', 'A6:.5 G6:.5 E6:1 F#6:.5 E6:.5 D6:1', 'G6:2 -:1 D6:1'],
        B=['E6:2 G6:1 E6:1', 'D6:2 B5:2', 'C6:2 E6:1 C6:1', 'A5:1 D6:1 F#6:2',
           'E6:2 G6:1 E6:1', 'D6:2 G6:2', 'E6:1 C#6:1 A5:1 C#6:1', 'D6:1 F#6:1 A6:1 C6:1'],
    ),
)

FERRAILLE = dict(
    bpm=92, meter=4, form='ABA', lead=S.epiano,
    chords=dict(
        A=['Am7', 'D7', 'Am7', 'D7', 'Fmaj7', 'G', 'Am7', 'E7'],
        B=['Fmaj7', 'G', 'Em7', 'Am7', 'Fmaj7', 'G', 'Am7', 'Am7 E7'],
    ),
    melody=dict(
        A=['A4:.5 C5:.5 E5:1 -:.5 E5:.5 G5:1', 'F#5:1 D5:1 -:1 A4:1', 'A4:.5 C5:.5 E5:1 -:.5 E5:.5 A5:1', 'A5:.5 F#5:.5 D5:1 -:2',
           'A5:1 C6:.5 A5:.5 F5:1 A5:1', 'G5:1 B5:.5 G5:.5 D5:1 G5:1', 'A5:.5 G5:.5 E5:1 C5:.5 E5:.5 A4:1', 'G#4:1 B4:1 E5:2'],
        B=['C6:1.5 A5:.5 F5:2', 'B5:1.5 G5:.5 D5:2', 'G5:1 B5:1 D6:1 B5:1', 'C6:1 A5:1 E5:2',
           'C6:1.5 A5:.5 F5:1 A5:1', 'D6:1.5 B5:.5 G5:1 B5:1', 'C6:1 E6:1 A5:2', '-:1 A5:.5 C6:.5 B5:1 G#5:1'],
    ),
)

PLAYORA = dict(
    bpm=144, meter=3, form='ABA', lead=S.musicbox,
    chords=dict(
        A=['F', 'F', 'C7', 'C7', 'C7', 'C7', 'F', 'F', 'F', 'F7', 'Bb', 'Bb', 'F/C', 'C7', 'F', 'C7'],
        B=['Bb', 'Bb', 'F', 'F', 'C7', 'C7', 'F', 'F', 'Bb', 'Bb', 'F', 'Dm', 'Gm7', 'C7', 'F', 'C7'],
    ),
    melody=dict(
        A=['C6:1 A5:1 C6:1', 'F6:2 C6:1', 'E6:1 D6:1 Bb5:1', 'G5:2 C6:1', 'Bb5:1 G5:1 Bb5:1', 'E6:2 C6:1', 'F6:1 E6:1 D6:1', 'C6:3',
           'C6:1 A5:1 C6:1', 'F6:2 Eb6:1', 'D6:1 Bb5:1 D6:1', 'F6:2 D6:1', 'C6:1 F6:1 A6:1', 'G6:2 E6:1', 'F6:3', '-:1 G5:1 Bb5:1'],
        B=['D6:2 F6:1', 'Bb6:2 F6:1', 'A6:2 F6:1', 'C6:3', 'E6:2 G6:1', 'Bb6:2 G6:1', 'A6:1 G6:1 F6:1', 'C6:2 -:1',
           'D6:2 F6:1', 'Bb6:2 A6:1', 'A6:1 F6:1 C6:1', 'D6:2 F6:1', 'G6:1 F6:1 D6:1', 'E6:2 C6:1', 'F6:3', '-:1 G5:1 Bb5:1'],
    ),
)

SHIP = dict(
    bpm=72, meter=4, form='ABA', swing=0.16,
    chords=dict(
        A=['Dmaj7', 'Bm7', 'Gmaj7', 'A7', 'F#m7', 'Bm7', 'Em7', 'A7'],
        B=['Gmaj7', 'F#m7', 'Em7', 'A7'],
    ),
    melody=dict(
        A=['F#5:1.5 A5:.5 C#6:2', 'D6:1 B5:1 F#5:2', 'B5:1.5 D6:.5 F#6:2', 'E6:1 C#6:1 A5:2',
           'A5:1.5 C#6:.5 E6:2', 'D6:1 B5:1 A5:1 F#5:1', 'G5:1 B5:1 D6:1 E6:1', 'C#6:2 E6:1 A5:1'],
        B=['B5:2 D6:2', 'A5:2 C#6:2', 'G5:2 B5:1 D6:1', 'E6:3 -:1'],
    ),
)


# ---------------------------------------------------------------- arrangements

def pastelia_day(s: Song):
    every, a1, b, a2 = range(s.bars), s.bars_of('A', [0]), s.bars_of('B'), s.bars_of('A', [1])
    s.pad(every, 0.05, lo=55, rev=0.5)
    s.bass(every, S.bass, 0.19, [(0, 1.6, 0), (2, 1.6, 0)])
    s.bass(a2, S.bass, 0.13, [(3.5, 0.4, 7)])
    s.arp(a1 + a2, S.nylon, 0.24, [0, 2, 1, 2, 3, 2, 1, 2], 0.5, lo=57, pan=-0.35, rev=0.25)
    s.arp(b, S.nylon, 0.21, [0, None, 2, None, 1, None, 2, 3], 0.5, lo=57, pan=-0.35, rev=0.3)
    s.melody(a1 + a2, S.kalimba, 0.36, pan=0.12, rev=0.32, dly=0.22)
    s.melody(a2, S.glock, 0.11, octave=1, pan=0.45, rev=0.5)
    s.melody(b, S.whistle, 0.15, vel=0.7, legato=1.0, pan=0.05, rev=0.5)
    s.melody(b, S.glock, 0.08, octave=1, strong_only=True, pan=0.45, rev=0.5)
    s.drums(every, S.shaker, 0.2, 'xoxoxoxo', pan=0.3)
    s.drums(a2 + b[4:], S.kick, 0.24, 'x...x...')
    s.drums(a2, S.wood, 0.09, '..x...x.', f=1250, pan=-0.2, rev=0.2)
    return s.mix.render(reverb=0.3, t60=1.9, echo=0.5, echo_time=s.beat * 0.75)


def cristallis_day(s: Song):
    every, a1, a2, b, a3 = range(s.bars), s.bars_of('A', [0]), s.bars_of('A', [1]), s.bars_of('B'), s.bars_of('A', [2])
    s.pad(every, 0.055, lo=57, rev=0.6)
    s.bass(every, S.bass, 0.172, [(0, 2.6, 0)], lo=42)
    s.arp(every, S.harp, 0.225, [0, 1, 2, 3, 2, 1], 0.5, lo=57, pan=-0.3, rev=0.4, sway=0.25)
    s.melody(a1 + a2 + a3, S.celesta, 0.27, pan=0.15, rev=0.5, dly=0.3)
    s.melody(a2 + a3, S.glock, 0.09, octave=1, pan=0.5, rev=0.6)
    s.melody(b, S.whistle, 0.17, vel=0.7, octave=-1, legato=1.0, rev=0.55)
    s.melody(b, S.glock, 0.135, strong_only=True, pan=0.4, rev=0.6, dly=0.3)
    s.drums(every[::2], S.triangle, 0.075, 'x.....', pan=0.6, rev=0.5)
    return s.mix.render(reverb=0.42, t60=2.8, echo=0.45, echo_time=s.beat * 1.5)


def aquarion_day(s: Song):
    every, a1, b, a2 = range(s.bars), s.bars_of('A', [0]), s.bars_of('B'), s.bars_of('A', [1])
    s.pad(every, 0.06, lo=53, rev=0.6)
    s.bass(every, S.bass, 0.185, [(0, 2.4, 0), (3, 0.9, 7)], lo=41)
    s.arp(every, S.harp, 0.15, [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1], 0.25, lo=57, vel=0.6, rev=0.5, sway=0.6)
    s.melody(a1 + a2, S.marimba, 0.36, pan=0.1, rev=0.3, dly=0.25)
    s.melody(a2, S.vibes, 0.10, pan=-0.3, rev=0.5, strong_only=True)
    s.melody(b, S.whistle, 0.17, vel=0.7, octave=-1, legato=1.0, rev=0.55)
    s.drums(every, S.shaker, 0.12, 'x.xox.xo', pan=0.35)
    s.drums(a2 + b, S.kick, 0.24, 'x....x..')
    for bar in every[1::2]:
        s.mix.hit(S.wood, s.at(bar, 2.5), 0.6, gain=0.05, pan=-0.5, rev=0.6, f=float(s.rng.choice([660, 880, 990])))
    return s.mix.render(reverb=0.4, t60=2.5, echo=0.45, echo_time=s.beat * 0.75)


def nebuleuse_day(s: Song):
    every, a1, a2, b, a3 = range(s.bars), s.bars_of('A', [0]), s.bars_of('A', [1]), s.bars_of('B'), s.bars_of('A', [2])
    s.pad(every, 0.035, lo=55, rev=0.5)
    s.bass(every, S.bass, 0.198, [(0, 0.8, 0), (2, 0.8, 7), (3.5, 0.4, 0)], lo=43)
    s.stabs(every, S.pizz, 0.15, [0.5, 1.5, 2.5, 3.5], lo=59, pan=-0.3, rev=0.3)
    s.melody(a1 + a2 + a3, S.glock, 0.255, octave=0, pan=0.25, rev=0.4, dly=0.2)
    s.melody(a2 + a3, S.kalimba, 0.22, octave=-1, pan=-0.1, rev=0.3)
    s.melody(b, S.whistle, 0.19, vel=0.7, octave=-1, legato=1.0, rev=0.5)
    s.drums(every, S.kick, 0.3, 'x...x...')
    s.drums(every, S.rim, 0.15, '..x...x.', pan=0.15, rev=0.2)
    s.drums(every, S.shaker, 0.165, 'xoxoxoxo', pan=0.35)
    s.drums(a3, S.tambourine, 0.18, '......x.', pan=-0.4, rev=0.2)
    return s.mix.render(reverb=0.26, t60=1.7, echo=0.4, echo_time=s.beat * 0.75)


def ferraille_day(s: Song):
    every, a1, b, a2 = range(s.bars), s.bars_of('A', [0]), s.bars_of('B'), s.bars_of('A', [1])
    s.pad(every, 0.035, lo=55, rev=0.4)
    s.bass(a1 + a2, S.synthbass, 0.198, [(0, 0.7, 0), (1.5, 0.45, 0), (2.5, 0.45, 12), (3, 0.7, 7)], lo=40)
    s.bass(b, S.synthbass, 0.185, [(0, 1.4, 0), (2.5, 0.45, 0), (3, 0.7, 7)], lo=40)
    s.stabs(every, S.epiano, 0.085, [1, 2.5], lo=57, dur=0.45, pan=-0.3, rev=0.3)
    s.melody(a1 + a2, S.softsquare, 0.15, octave=1, legato=0.8, pan=0.15, rev=0.28, dly=0.3)
    s.melody(b, S.kalimba, 0.32, pan=0.1, rev=0.35, dly=0.2)
    s.melody(a2, S.glock, 0.075, octave=2, strong_only=True, pan=0.5, rev=0.5)
    s.drums(every, S.kick, 0.3, 'x....x..')
    s.drums(every, S.rim, 0.165, '..x...x.', pan=0.15, rev=0.2)
    s.drums(every, S.hat, 0.15, 'xoxoxoxo', pan=0.3)
    for bar in every:
        for step in (3, 6, 9, 14):
            s.mix.hit(S.clank, s.at(bar, step * 0.25, 0.003), float(s.rng.uniform(0.5, 0.9)), gain=0.1, rev=0.35,
                      pan=float(s.rng.uniform(-0.7, 0.7)), f=float(s.rng.choice([520, 620, 780, 930])))
    return s.mix.render(reverb=0.24, t60=1.6, echo=0.4, echo_time=s.beat * 0.75)


def playora_day(s: Song):
    every, a1, b, a2 = range(s.bars), s.bars_of('A', [0]), s.bars_of('B'), s.bars_of('A', [1])
    s.pad(every, 0.03, lo=55, rev=0.4)
    s.bass(every[0::2], S.bass, 0.211, [(0, 0.9, 0)], lo=41)
    s.bass(every[1::2], S.bass, 0.198, [(0, 0.9, 7)], lo=36)
    s.stabs(every, S.nylon, 0.135, [1, 2], lo=58, dur=0.5, pan=-0.25, rev=0.25)
    s.melody(a1 + a2, S.calliope, 0.15, octave=-1, legato=0.9, pan=0.1, rev=0.3)
    s.melody(a2, S.glock, 0.15, pan=0.45, rev=0.4)
    s.melody(b, S.musicbox, 0.26, pan=0.1, rev=0.45, dly=0.2)
    s.melody(b, S.glock, 0.09, octave=1, strong_only=True, pan=0.5, rev=0.5)
    s.drums(a1 + a2, S.kick, 0.24, 'x.....')
    s.drums(every, S.tambourine, 0.15, '..o.x.', pan=0.35, rev=0.15)
    s.drums(every[::4], S.triangle, 0.075, 'x.....', pan=-0.5, rev=0.4)
    return s.mix.render(reverb=0.26, t60=1.6, echo=0.35, echo_time=s.beat)


def ship(s: Song):
    every = range(s.bars)
    s.pad(every, 0.05, lo=54, rev=0.5)
    s.bass(every, S.bass, 0.185, [(0, 1.5, 0), (2.5, 1.2, 0)], lo=40)
    s.stabs(every, S.epiano, 0.11, [0], lo=54, dur=2.4, strum=0.022, pan=-0.2, rev=0.35)
    s.stabs(every, S.epiano, 0.07, [2.5], lo=54, dur=1.3, strum=0.018, vel=0.5, pan=-0.2, rev=0.35)
    s.melody(every, S.vibes, 0.24, pan=0.2, rev=0.45, dly=0.3)
    s.drums(every, S.kick, 0.26, 'x....x..')
    s.drums(every, S.brush, 0.24, '..x...x.', pan=0.15, rev=0.25)
    s.drums(every, S.shaker, 0.2, 'xoxoxoxo', pan=0.35)
    s.melody(s.bars_of('A', [1]), S.glock, 0.07, octave=1, strong_only=True, pan=0.5, rev=0.6)
    return s.mix.render(reverb=0.34, t60=2.1, echo=0.4, echo_time=s.beat * 0.75)


def night(s: Song):
    """The same tune asleep: a music box (or the planet's own night voice) over pad and slow harp."""
    every = range(s.bars)
    lead = s.spec['lead']
    four = s.meter == 4
    s.pad(every, 0.085, lo=52, rev=0.6)
    s.bass(every, S.bass, 0.145, [(0, s.meter - 0.4, 0)], lo=40)
    s.arp(every, S.harp, 0.15, [0, 2, 1, 2] if four else [0, 1, 2], 1.0, lo=57, vel=0.55, dur=2.0, pan=-0.3, rev=0.5, sway=0.3)
    s.melody(every, lead, 0.24, vel=0.62, strong_only=True, legato=1.0, human=0.008, pan=0.15, rev=0.6, dly=0.35)
    s.sparkles(list(every), S.glock, 0.11, every=2, rev=0.8, dly=0.4)
    return s.mix.render(reverb=0.5, t60=3.0, echo=0.45, echo_time=s.beat * (1.5 if four else 1.0), bright=0.8)


TRACKS = {
    'pastelia-day': (PASTELIA, pastelia_day, 11), 'pastelia-night': (PASTELIA, night, 12),
    'cristallis-day': (CRISTALLIS, cristallis_day, 21), 'cristallis-night': (CRISTALLIS, night, 22),
    'aquarion-day': (AQUARION, aquarion_day, 31), 'aquarion-night': (AQUARION, night, 32),
    'nebuleuse-day': (NEBULEUSE, nebuleuse_day, 41), 'nebuleuse-night': (NEBULEUSE, night, 42),
    'ferraille-day': (FERRAILLE, ferraille_day, 51), 'ferraille-night': (FERRAILLE, night, 52),
    'playora-day': (PLAYORA, playora_day, 61), 'playora-night': (PLAYORA, night, 62),
    'ship': (SHIP, ship, 71),
}


AIR = 5.0


def render(name: str) -> np.ndarray:
    spec, arrange, seed = TRACKS[name]
    return S.master(arrange(Song(spec, seed)), rms_db=-21.0, air_db=AIR)


def lint() -> list[str]:
    """Each melody note that lands on a bar's first beat should belong to the chord (or be its ninth)."""
    out = []
    for name, (spec, _, seed) in TRACKS.items():
        if name.endswith('-night'):
            continue
        s = Song(spec, seed)
        for b in range(s.bars):
            for m, beat, d in s.tune[b]:
                if m is None or beat % 1:
                    continue
                pcs, _ = chord(s.chord_at(b, beat))
                ok = m % 12 in pcs or (beat != 0 and d <= 1) or (m % 12 == (pcs[0] + 2) % 12)
                if not ok:
                    out.append(f'{name} bar {b + 1} beat {beat + 1}: {m} not in {s.chord_at(b, beat)}')
    return out
