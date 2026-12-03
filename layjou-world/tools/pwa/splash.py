"""Render platform launch screens from the two offline title-screen assets."""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]


def generate():
    artwork = Image.open(ROOT / "public/icons/layjou-world-splash.jpg").convert("RGB")
    logo = Image.open(ROOT / "public/icons/layjou-world-logo.png").convert("RGBA")

    def render(size, centered=False):
        w, h = size
        frame = ImageOps.fit(artwork, size, method=Image.Resampling.LANCZOS)
        width = round(w * .13 if centered else min(w * .34, h * .24) if h > w else min(w * .16, h * .24))
        mark = logo.resize((width, round(width * logo.height / logo.width)), Image.Resampling.LANCZOS)
        x = (w-width)//2 if centered or h>w else round(w*.035)
        frame.paste(mark, (x,round(h*.045)), mark)
        return frame

    res = ROOT / "android/app/src/main/res"
    for folder,w,h in [("drawable",480,320),("drawable-land-mdpi",480,320),("drawable-land-hdpi",800,480),
                       ("drawable-land-xhdpi",1280,720),("drawable-land-xxhdpi",1600,960),("drawable-land-xxxhdpi",1920,1280),
                       ("drawable-port-mdpi",320,480),("drawable-port-hdpi",480,800),("drawable-port-xhdpi",720,1280),
                       ("drawable-port-xxhdpi",960,1600),("drawable-port-xxxhdpi",1280,1920)]:
        render((w,h)).save(res / folder / "splash.jpg",quality=88,optimize=True)
    ios = ROOT / "ios/App/App/Assets.xcassets/Splash.imageset"
    render(artwork.size, centered=True).save(ios / "launch.jpg",quality=90,optimize=True)


if __name__ == "__main__":
    generate()
