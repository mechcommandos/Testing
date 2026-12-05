#!/usr/bin/env python3
"""Smooths the planet sky textures (D28: the sky can now be looked at overhead).

The 512 x 256 skies have a one-pixel ribbon and one-pixel stars that show as stair steps once the view
looks up. Each sky is redrawn at 1024 x 512 with a soft blur that wraps around horizontally (the texture is
an equirectangular panorama), with the stars redrawn as small round dots, then every hash and size that refers to it is updated: the planet manifest,
the pack entries of the root manifest and of universe.json (public and src/data copies), and the root
manifest's entry for universe.json. Run it once from layjou-buzz/: it refuses already smoothed skies.
"""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path('public/assets')
WIDTH, HEIGHT, BLUR, PAD = 1024, 512, 1.6, 32


def sha(path: Path) -> tuple[str, int]:
    data = path.read_bytes()
    return hashlib.sha256(data).hexdigest(), len(data)


def smooth(path: Path) -> None:
    src = Image.open(path).convert('RGB')
    if src.size != (512, 256):
        raise SystemExit(f'{path}: {src.size}, already smoothed?')
    big = src.resize((WIDTH, HEIGHT), Image.BICUBIC)
    # Wrap horizontally before blurring so that the seam stays invisible.
    wide = Image.new('RGB', (WIDTH + 2 * PAD, HEIGHT))
    wide.paste(big.crop((WIDTH - PAD, 0, WIDTH, HEIGHT)), (0, 0))
    wide.paste(big, (PAD, 0))
    wide.paste(big.crop((0, 0, PAD, HEIGHT)), (WIDTH + PAD, 0))
    wide = wide.filter(ImageFilter.GaussianBlur(BLUR))
    out = wide.crop((PAD, 0, PAD + WIDTH, HEIGHT))
    # Stars (pixels much brighter than around them) come back as small round dots over the soft sky.
    around = src.filter(ImageFilter.MedianFilter(5))
    sx, sy = WIDTH / 512, HEIGHT / 256
    dots = Image.new('L', out.size, 0)
    tint = Image.new('RGB', out.size)
    draw_dots, draw_tint = ImageDraw.Draw(dots), ImageDraw.Draw(tint)
    for y in range(256):
        for x in range(512):
            c, m = src.getpixel((x, y)), around.getpixel((x, y))
            if sum(c) - sum(m) < 90:
                continue
            cx, cy, r = (x + 0.5) * sx, (y + 0.5) * sy, 1.3
            for k in (0, WIDTH, -WIDTH):
                draw_dots.ellipse((cx + k - r, cy - r, cx + k + r, cy + r), fill=255)
                draw_tint.ellipse((cx + k - r, cy - r, cx + k + r, cy + r), fill=c)
    out.paste(tint, (0, 0), dots.filter(ImageFilter.GaussianBlur(0.5)))
    out.save(path, optimize=True)


def replace_entry(text: str, path: str, digest: str, size: int) -> str:
    """Updates the sha256 and bytes following a `"path": "<path>"` line, keeping the file's layout."""
    key = f'"path": "{path}"'
    at = text.index(key)
    end = text.index('}', at)
    block = text[at:end]
    old_sha = block.split('"sha256": "')[1].split('"')[0]
    old_bytes = block.split('"bytes": ')[1].split('\n')[0].split(',')[0].strip()
    block = block.replace(old_sha, digest).replace(f'"bytes": {old_bytes}', f'"bytes": {size}')
    return text[:at] + block + text[end:]


root_manifest = ROOT / 'manifest.json'
universes = [ROOT / 'buzz/universe.json', Path('src/data/buzz/universe.json')]
for manifest in sorted(ROOT.glob('buzz/**/manifest.json')):
    text = manifest.read_text()
    skies = [a for a in json.loads(text)['assets'] if a['id'].endswith('_sky')]
    if not skies:
        continue
    for a in skies:
        smooth(ROOT / a['path'])
        text = replace_entry(text, a['path'], *sha(ROOT / a['path']))
    manifest.write_text(text)
    rel = manifest.relative_to(ROOT).as_posix()
    digest, size = sha(manifest)
    for f in [root_manifest, *universes]:
        f.write_text(replace_entry(f.read_text(), rel, digest, size))
    print(rel, [a['id'] for a in skies])
root_manifest.write_text(replace_entry(root_manifest.read_text(), 'buzz/universe.json', *sha(universes[0])))
