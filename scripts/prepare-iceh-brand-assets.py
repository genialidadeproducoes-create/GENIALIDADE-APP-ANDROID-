#!/usr/bin/env python3
"""Prepara ícones e tela de abertura nativos do GENIALIDADE ICEH."""
from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BRAND_DIR = ROOT / "assets" / "brand"
MANIFEST_PATH = BRAND_DIR / "brand-assets-source.json"
MANIFEST_SCHEMA = "genialidade-iceh-brand-assets-manifest.v1"
PAYLOAD_SCHEMA = "genialidade-iceh-brand-assets.v2"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def load_brand_payload() -> tuple[dict, dict]:
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    if (
        manifest.get("schema") != MANIFEST_SCHEMA
        or manifest.get("payloadSchema") != PAYLOAD_SCHEMA
        or not isinstance(manifest.get("parts"), list)
        or len(manifest["parts"]) != 7
    ):
        raise ValueError("Manifesto da identidade visual ICEH inválido.")

    chunks: list[bytes] = []
    for name in manifest["parts"]:
        if not isinstance(name, str) or not re.fullmatch(r"brand-assets-source\.part[0-6]", name):
            raise ValueError("Nome de fragmento de identidade visual não autorizado.")
        chunks.append((BRAND_DIR / name).read_bytes())

    payload = b"".join(chunks)
    if len(payload) != manifest.get("payloadBytes") or sha256(payload) != manifest.get("payloadSha256"):
        raise ValueError("Integridade da fonte visual ICEH divergente (tamanho/SHA-256).")

    data = json.loads(payload.decode("utf-8"))
    if data.get("schema") != PAYLOAD_SCHEMA:
        raise ValueError("Esquema de payload da identidade visual ICEH desconhecido.")
    return manifest, data


def load_icon(manifest: dict, data: dict) -> Image.Image:
    payload = data.get("icon512")
    if not isinstance(payload, str) or not payload:
        raise ValueError("Payload da identidade visual ICEH ausente: icon512")
    raw = base64.b64decode(payload, validate=True)
    if (
        len(raw) != manifest.get("imageBytes")
        or sha256(raw) != manifest.get("imageSha256")
        or raw[:4] != b"RIFF"
        or raw[8:12] != b"WEBP"
    ):
        raise ValueError("Ícone oficial ICEH inválido ou com SHA-256 divergente.")
    image = Image.open(io.BytesIO(raw))
    image.load()
    expected_size = (manifest.get("imageWidth"), manifest.get("imageHeight"))
    if image.size != expected_size:
        raise ValueError(f"Dimensões inesperadas para o ícone oficial: {image.size}")
    return image.convert("RGB")


def save_webp(image: Image.Image, target: Path, quality: int = 90) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, format="WEBP", quality=quality, method=6)


def prepare_android() -> list[str]:
    manifest, data = load_brand_payload()
    icon = load_icon(manifest, data)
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
        mipmap.mkdir(parents=True, exist_ok=True)
        # Capacitor cria PNGs default com os mesmos nomes de recurso.
        # Removê-los no workspace temporário evita colisão PNG/WebP no AAPT2.
        for generated_png in mipmap.glob("ic_launcher*.png"):
            generated_png.unlink()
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

    # A mesma arte oficial forma a abertura portrait, sobre fundo cósmico escuro.
    splash = Image.new("RGB", (480, 854), (2, 8, 22))
    splash_icon = icon.resize((448, 448), Image.Resampling.LANCZOS)
    splash.paste(splash_icon, ((480 - 448) // 2, (854 - 448) // 2))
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
    print(f"Identidade visual ICEH verificada e preparada: {len(result)} recursos Android.")
