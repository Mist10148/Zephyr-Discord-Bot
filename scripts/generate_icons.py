"""Generate the PWA icon set for the Zephyr website.

Committed alongside the PNGs it produces so the icons are reproducible rather than
opaque binaries: change a colour here, re-run, and the whole set stays consistent.

The artwork is the site's own woven Z (``Mark`` in
``website/frontend/src/components/icons.tsx``) in the Warm palette from
``website/frontend/src/styles/theme.css``, so the installed icon matches the app.

    python -m scripts.generate_icons

Prefer a photographic icon (the bot avatar, say)?  Pass a source image:

    python -m scripts.generate_icons --source roxy.jpg

Requires Pillow, which is already an optional dependency in requirements.txt.
"""

import argparse
from pathlib import Path

from PIL import Image, ImageDraw

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_ROOT / "website" / "frontend" / "public" / "icons"

# theme.css, Warm light: --accent, --w3, --w1.
CLAY = "#A53B1E"
CREAM = "#FFE9C4"
GOLD = "#F1B64B"

# The mark on its 40-unit grid: two bars, and the diagonal laid over them.
BARS = (
    ((10, 10), (30, 10), (30, 16), (10, 16)),
    ((10, 24), (30, 24), (30, 30), (10, 30)),
)
DIAGONAL = ((22.5, 10), (30, 10), (17.5, 30), (10, 30))
MARK_SPAN = 20

# A maskable icon may be cropped to a circle of 80% diameter, so the mark has to sit
# well inside that.  0.48 keeps the Z's corners clear of the crop.
MASKABLE_SCALE = 0.48
STANDARD_SCALE = 0.60

# Pillow does not anti-alias polygons, so draw large and scale down.
OVERSAMPLE = 8


def _render(size: int, *, scale: float, source: Image.Image | None = None) -> Image.Image:
    if source is not None:
        image = source.convert("RGB").resize((size, size), Image.LANCZOS)
        if scale >= STANDARD_SCALE:
            return image
        # Maskable: inset the photo so nothing important is cropped away by the
        # platform's mask.
        canvas = Image.new("RGB", (size, size), CLAY)
        inset = int(size * scale)
        canvas.paste(image.resize((inset, inset), Image.LANCZOS),
                     ((size - inset) // 2, (size - inset) // 2))
        return canvas

    side = size * OVERSAMPLE
    image = Image.new("RGB", (side, side), CLAY)
    draw = ImageDraw.Draw(image)
    unit = side * scale / MARK_SPAN

    def place(points):
        return [((x - 20) * unit + side / 2, (y - 20) * unit + side / 2) for x, y in points]

    for bar in BARS:
        draw.polygon(place(bar), fill=CREAM)
    draw.polygon(place(DIAGONAL), fill=GOLD)
    return image.resize((size, size), Image.LANCZOS)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", help="optional image to use instead of the generated mark")
    args = parser.parse_args()

    source = Image.open(PROJECT_ROOT / args.source) if args.source else None
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    written = []
    for size in (192, 512):
        path = OUTPUT_DIR / f"icon-{size}.png"
        _render(size, scale=STANDARD_SCALE, source=source).save(path, optimize=True)
        written.append(path)

    for size in (192, 512):
        path = OUTPUT_DIR / f"maskable-{size}.png"
        _render(size, scale=MASKABLE_SCALE, source=source).save(path, optimize=True)
        written.append(path)

    # iOS ignores the manifest and reads apple-touch-icon; it also applies its own
    # rounding, so this uses the standard (un-inset) artwork.
    apple = OUTPUT_DIR / "apple-touch-icon.png"
    _render(180, scale=STANDARD_SCALE, source=source).save(apple, optimize=True)
    written.append(apple)

    # A browser tab has 16 pixels to spend, so the mark fills more of it there.
    favicon = OUTPUT_DIR / "favicon.ico"
    _render(256, scale=0.72, source=source).save(
        favicon, sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    written.append(favicon)

    for path in written:
        print(f"{path.relative_to(PROJECT_ROOT)}  {path.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
