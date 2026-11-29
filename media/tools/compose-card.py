"""Take vertical 1080x1920 a partir de capturas de tela largas (desktop): a tela aparece como um
"cartão" no meio, em escala 1:1, com a câmera andando por ela; o fundo é a própria tela desfocada.

Uso: python3 compose-card.py roteiro.json saida.mp4
roteiro.json: {"scenes": [{"image": "tela.png", "keys": [[t, x, zoom], ...]}, ...]}
  x = borda esquerda do recorte (px da captura); zoom 1 = 1:1 (cartão de 1080 x altura da captura).
"""
import json
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

W, H, FPS = 1080, 1920, 30


def ease(p):
    return 2 * p * p if p < 0.5 else 1 - (-2 * p + 2) ** 2 / 2


def rounded(img, r):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, img.width - 1, img.height - 1), r, fill=255)
    return mask


def render(scene, ff):
    src = Image.open(scene["image"]).convert("RGB")
    card_h = src.height  # 1:1 na vertical com zoom 1
    bg = src.resize((int(src.width * H / src.height), H), Image.LANCZOS)
    left = (bg.width - W) // 2
    bg = bg.crop((left, 0, left + W, H)).filter(ImageFilter.GaussianBlur(28))
    bg = Image.blend(bg, Image.new("RGB", (W, H), (20, 22, 30)), 0.45)
    mask = rounded(Image.new("RGB", (W - 48, card_h)), 30)
    y0 = (H - card_h) // 2
    keys = scene["keys"]
    for i in range(int(keys[-1][0] * FPS)):
        t = i / FPS
        k = next(j for j in range(len(keys) - 1) if t <= keys[j + 1][0])
        (t0, x0, z0), (t1, x1, z1) = keys[k], keys[k + 1]
        p = ease((t - t0) / (t1 - t0)) if t1 > t0 else 1
        x, z = x0 + (x1 - x0) * p, z0 + (z1 - z0) * p
        cw, ch = (W - 48) / z, card_h / z
        cy = (src.height - ch) / 2
        x = max(0, min(src.width - cw, x))
        card = src.resize((W - 48, card_h), Image.LANCZOS, box=(x, cy, x + cw, cy + ch))
        frame = bg.copy()
        shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(shadow).rounded_rectangle((24, y0 + 14, W - 24, y0 + card_h + 14), 30, fill=(0, 0, 0, 90))
        frame.paste(shadow.filter(ImageFilter.GaussianBlur(18)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(18)))
        frame.paste(card, (24, y0), mask)
        ff.stdin.write(frame.tobytes())


def main(spec_path, out):
    spec = json.load(open(spec_path))
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for scene in spec["scenes"]:
        render(scene, ff)
    ff.stdin.close()
    ff.wait()
    print("✓", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
