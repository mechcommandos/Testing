import json
import struct
import zlib
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public/assets"
CACHE = ROOT / ".cache"
SEED = 170422
PALETTE = json.loads((ROOT / "tools/assets/palette.json").read_text())
RGB = {k: tuple(bytes.fromhex(v[1:])) for k, v in PALETTE.items()}
TILES = list(PALETTE) + "sand-grain grass soil rock timber fabric rust tile water moss".split()

def save_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

def png(path, pixels):
    pixels = np.ascontiguousarray(pixels)
    h, w = pixels.shape[:2]
    depth = pixels.dtype.itemsize * 8
    channels = pixels.shape[2] if pixels.ndim == 3 else 1
    rows = pixels.astype(">u2" if depth == 16 else "u1").reshape(h, -1)
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag+data))
    header = struct.pack(">IIBBBBB", w, h, depth, {1:0,3:2,4:6}[channels], 0, 0, 0)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(b"".join(b"\0"+row.tobytes() for row in rows),9)) + chunk(b"IEND", b""))

def fbm(size, rng):
    y, x = np.indices((size,size)) / size
    field = np.zeros_like(x)
    for scale, amp in [(3,.50),(6,.25),(12,.125),(24,.0625),(48,.03125)]:
        grid = rng.uniform(-1,1,(scale+1,scale+1))
        i,j = (x*scale).astype(int),(y*scale).astype(int)
        u,v = x*scale-i,y*scale-j
        u,v = u*u*(3-2*u),v*v*(3-2*v)
        field += amp*((1-v)*((1-u)*grid[j,i]+u*grid[j,i+1])+v*((1-u)*grid[j+1,i]+u*grid[j+1,i+1]))
    return field
