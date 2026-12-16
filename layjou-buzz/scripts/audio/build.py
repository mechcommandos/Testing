#!/usr/bin/env python3
"""Builds Layjou Galaxy's sound pack: music, ambiences and effects, all computed by this folder's
code (no samples, nothing downloaded).

    python3 scripts/audio/build.py            # everything
    python3 scripts/audio/build.py tap jump   # only these names

Needs numpy and ffmpeg (libvorbis, aac). Writes public/assets/buzz/sound/**.ogg with their .aac
twins (iOS before 18.4 has no Ogg Vorbis) and the pack index src/data/game/buzz-sound.json.
The output only depends on this code: a rerun on the same machine gives the same files.

An AAC decoder adds or trims a few tens of milliseconds at the start of a file, and how much depends
on the phone: a looped .aac would stumble at each turn. So the twin of a loop is written with
PREROLL seconds of the loop's own end before it and of its own start after it. The game then loops
a window of the exact length inside that file (src/core/audio.ts): wherever the decoder starts,
the window holds one whole turn."""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import music  # noqa: E402
import sfx  # noqa: E402
import synth as S  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'buzz', 'sound')
INDEX = os.path.join(ROOT, 'src', 'data', 'game', 'buzz-sound.json')
MUSIC_LUFS, AMBIENCE_LUFS, SFX_GAIN = -15.0, -21.0, 1.3
PREROLL = 0.5
# AAC twin per group: bitrate, channels (music and ambiences keep their stereo image).
AAC = {'music': ('96k', '2'), 'ambience': ('64k', '2'), 'sfx': ('64k', '1')}
FFMPEG = ['ffmpeg', '-nostdin', '-loglevel', 'error', '-y']
EXACT = ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact']


def jobs() -> dict:
    """name -> (group, Ogg quality, target loudness or None)."""
    out = {name: ('music', 3, MUSIC_LUFS) for name in music.TRACKS}
    out.update({name: ('ambience', 2, AMBIENCE_LUFS) for name in sfx.AMBIENCES})
    out.update({name: ('sfx', 4, None) for name in list(sfx.EFFECTS) + list(sfx.LOOPS)})
    return out


def samples(name: str, group: str):
    if group == 'music':
        return music.render(name)
    if group == 'ambience':
        return sfx.ambience(name, sfx.AMBIENCES[name])
    fn, seed = (sfx.EFFECTS | sfx.LOOPS)[name]
    # Effects are written at conversational levels; the pack is delivered a little hotter.
    return S.limit(fn(seed) * SFX_GAIN, 0.92)


def lufs(path: str) -> float:
    log = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', log)[-1])


def build(name: str) -> dict:
    group, quality, target = jobs()[name]
    x = samples(name, group)
    folder = os.path.join(OUT, group)
    os.makedirs(folder, exist_ok=True)
    ogg = os.path.join(folder, f'{name}.ogg')
    loop = group != 'sfx' or name in sfx.LOOPS
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 'a.wav')
        S.write_wav(wav, x)
        if target is not None:
            x = S.limit(x * 10 ** ((target - lufs(wav)) / 20))
            S.write_wav(wav, x)
        subprocess.run([*FFMPEG, '-i', wav, '-c:a', 'libvorbis', '-q:a', str(quality), *EXACT, ogg], check=True)
        if loop:
            p = int(PREROLL * S.SR)
            S.write_wav(wav, np.concatenate([x[-p:], x, x[:p]]))
        rate, channels = AAC[group]
        subprocess.run([*FFMPEG, '-i', wav, '-c:a', 'aac', '-b:a', rate, '-ac', channels, *EXACT, '-f', 'adts', ogg[:-4] + '.aac'], check=True)
    data = open(ogg, 'rb').read()
    return {
        'id': 'audio_galaxy_' + ('' if group == 'sfx' else group + '_') + name.replace('-', '_'),
        'path': f'buzz/sound/{group}/{name}.ogg',
        'type': 'audio',
        'planet': 'shared',
        'sha256': hashlib.sha256(data).hexdigest(),
        'bytes': len(data),
        'triangleBudget': 0,
        'dependencies': [],
        # To the microsecond: the game loops a window of exactly this length inside the AAC twin.
        'seconds': round(len(x) / S.SR, 6),
        'loop': loop,
        **({'preroll': PREROLL} if loop else {}),
    }


def main() -> None:
    wanted = sys.argv[1:] or list(jobs())
    for problem in music.lint():
        print('melody:', problem)
    with ProcessPoolExecutor(max_workers=min(4, os.cpu_count() or 1)) as pool:
        made = {e['id']: e for e in pool.map(build, wanted)}
    known = {e['id']: e for e in json.load(open(INDEX))['assets']} if os.path.exists(INDEX) else {}
    known.update(made)
    order = ['audio_galaxy_' + ('' if g == 'sfx' else g + '_') + n.replace('-', '_') for n, (g, _, _) in jobs().items()]
    with open(INDEX, 'w') as f:
        json.dump({'version': 1, 'assets': [known[i] for i in order if i in known]}, f, indent=2)
        f.write('\n')
    total = sum(e['bytes'] for e in known.values())
    print(f'{len(made)} sounds built, pack: {len(known)} sounds, {total / 1e6:.1f} MB of Ogg')


if __name__ == '__main__':
    main()
