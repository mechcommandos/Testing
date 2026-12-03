"""Check playback length and decoded loudness on the actual Vorbis loop files."""
import json
import sys
from pathlib import Path
import aud

sys.path.insert(0,str(Path(__file__).resolve().parent))
from meter import loudness

root = Path(__file__).resolve().parents[3]
music = json.loads((root / "src/data/music.json").read_text(encoding="utf-8"))
measurements = []
for track in music:
    path = root / "public/assets/audio" / (track["id"] + ".ogg")
    sound = aud.Sound(str(path))
    samples = sound.data()
    rate, channels = sound.specs
    if rate != 48000 or channels != 1 or len(samples) != track["loopSamples"][1]:
        raise ValueError(f"{path.name}: decoded sample interval differs from score")
    level = loudness(samples[:, 0])
    if abs(level + 16) > .3:
        raise ValueError(f"{path.name}: decoded loudness {level:.2f} LUFS")
    measurements.append({"id": track["id"], "decodedLUFS": round(level, 2),
                         "sampleRate": int(rate), "loopFrames": len(samples),
                         "boundaryStep": round(float(abs(samples[0, 0] - samples[-1, 0])), 5)})
report = root / "design/audio-validation.json"
report.write_text(json.dumps(measurements, indent=2) + "\n", encoding="utf-8")
print("Validated", len(measurements), "decoded Vorbis loops")
