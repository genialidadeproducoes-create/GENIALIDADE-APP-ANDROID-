#!/usr/bin/env python3
"""Prepara ícone e tela de abertura nativos do GENIALIDADE ICEH."""
from __future__ import annotations

import argparse
import base64
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "brand" / "brand-assets-source.json"
SCHEMA = "genialidade-iceh-brand-assets.v1"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def load_image(data: dict, key: str) -> Image.Image:
    payload = data.get(key)
    if not isinstance(payload, str) or not payload:
        raise ValueError(f"Payload de imagem ausente: {key}")
    raw = base64.b64decode(payload, validate=True)
    if raw[:4] != b"RIFF" or raw[8:12] != b"WEBP":
        raise ValueError(f"Payload inválido; WebP esperado: {key}")
    image = Image.open(io.BytesIO(raw))
    image.load()
    return image


def save_webp(image: Image.Image, target: Path, quality: int = 88) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, format="WEBP", quality=quality, method=6)


def prepare_android() -> list[str]:
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    if data.get("schema") != SCHEMA:
        raise ValueError("Esquema de identidade visual ICEH desconhecido.")

    icon = load_image(data, "icon512").convert("RGB")
    splash = load_image(data, "splash").convert("RGB")
    res = ROOT / "android" / "app" / "src" / "main" / "res"
    if not res.is_dir():
        raise FileNotFoundError(f"Diretório Android não encontrado: {res}")

    written: list[str] = []
    for density, scale in DENSITIES.items():
        launcher_px = round(48 * scale)
        foreground_px = round(108 * scale)
        launcher = icon.resize((launcher_px, launcher_px), Image.Resampling.LANCZOS)

        round_icon = launcher.convert("RGBA")
        mask = Image.new("L", (launcher_px, launcher_px), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, launcher_px - 1, launcher_px - 1), fill=255)
        round_icon.putalpha(mask)

        mipmap = res / f"mipmap-{density}"
        save_webp(launcher, mipmap / "ic_launcher.webp", 90)
        save_webp(round_icon, mipmap / "ic_launcher_round.webp", 90)

        # Mantém a marca dentro da área segura do ícone adaptativo Android.
        foreground = Image.new("RGBA", (foreground_px, foreground_px), (0, 0, 0, 0))
        inner_px = round(foreground_px * 0.72)
        inner = icon.resize((inner_px, inner_px), Image.Resampling.LANCZOS).convert("RGBA")
        offset = ((foreground_px - inner_px) // 2, (foreground_px - inner_px) // 2)
        foreground.alpha_composite(inner, dest=offset)
        save_webp(foreground, mipmap / "ic_launcher_foreground.webp", 92)
        written.extend([
            f"mipmap-{density}/ic_launcher.webp",
            f"mipmap-{density}/ic_launcher_round.webp",
            f"mipmap-{density}/ic_launcher_foreground.webp",
        ])

    adaptive = res / "mipmap-anydpi-v26"
    adaptive.mkdir(parents=True, exist_ok=True)
    xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
    (adaptive / "ic_launcher.xml").write_text(xml, encoding="utf-8")
    (adaptive / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
    values = res / "values"
    values.mkdir(parents=True, exist_ok=True)
    (values / "ic_launcher_background.xml").write_text(
        '''<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_background">#020816</color></resources>
''', encoding="utf-8")
    written.extend([
        "mipmap-anydpi-v26/ic_launcher.xml",
        "mipmap-anydpi-v26/ic_launcher_round.xml",
        "values/ic_launcher_background.xml",
    ])

    # Remove os splash screens genéricos/por orientação do template Capacitor,
    # para evitar que um recurso antigo tenha precedência sobre a arte oficial.
    for folder in res.glob("drawable*"):
        if folder.is_dir():
            for old in folder.glob("splash.*"):
                if old.is_file():
                    old.unlink()
    save_webp(splash, res / "drawable" / "splash.webp", 88)
    written.append("drawable/splash.webp")
    return written


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--android", action="store_true")
    args = parser.parse_args()
    if not args.android:
        parser.error("Use --android para preparar os recursos nativos Android.")
    result = prepare_android()
    print(f"Identidade visual ICEH preparada: {len(result)} recursos Android.")
