"""
Genera iconos Android desde public/logo.jpeg (sello Benfra del login).
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
LOGO = ROOT / "public" / "logo.jpeg"
RES = ROOT / "android" / "app" / "src" / "main" / "res"

LEGACY_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

# Adaptive icon foreground (108dp base)
FOREGROUND_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}

BG_COLOR = (255, 255, 255)


def square_logo(img: Image.Image) -> Image.Image:
    w, h = img.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    return img.crop((left, top, left + side, top + side))


def fit_on_canvas(logo: Image.Image, size: int, fill_ratio: float = 0.88) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (*BG_COLOR, 255))
    target = int(size * fill_ratio)
    resized = logo.resize((target, target), Image.Resampling.LANCZOS)
    offset = (size - target) // 2
    canvas.paste(resized, (offset, offset), resized if resized.mode == "RGBA" else None)
    return canvas


def round_icon(img: Image.Image) -> Image.Image:
    size = img.size[0]
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    rounded = Image.new("RGBA", (size, size), (*BG_COLOR, 255))
    rounded.paste(img, (0, 0), mask)
    return rounded.convert("RGB")


def main() -> None:
    if not LOGO.exists():
        raise SystemExit(f"No se encontró el logo: {LOGO}")

    logo = Image.open(LOGO).convert("RGBA")
    logo = square_logo(logo)

    for folder, size in LEGACY_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        icon = fit_on_canvas(logo, size)
        round_img = round_icon(icon)
        icon.save(out_dir / "ic_launcher.png", "PNG")
        round_img.save(out_dir / "ic_launcher_round.png", "PNG")
        print(f"OK {folder}/ic_launcher.png ({size}px)")

    for folder, size in FOREGROUND_SIZES.items():
        out_dir = RES / folder
        out_dir.mkdir(parents=True, exist_ok=True)
        fg = fit_on_canvas(logo, size, fill_ratio=0.82)
        fg.save(out_dir / "ic_launcher_foreground.png", "PNG")
        print(f"OK {folder}/ic_launcher_foreground.png ({size}px)")

    print("Iconos Android generados desde logo.jpeg")


if __name__ == "__main__":
    main()
