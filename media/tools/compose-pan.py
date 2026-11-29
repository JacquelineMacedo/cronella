"""Monta um take vertical 1080x1920 a partir de capturas de tela empilhadas, com "câmera"
que rola e aproxima (escala 1:1 sempre que possível, para não borrar).

Uso: python3 compose-pan.py roteiro.json saida.mp4
roteiro.json: {"canvas": [w, h, "#rrggbb"], "tiles": [["arquivo.png", x, y], ...],
               "keys": [[t_segundos, x, y, largura], ...]}   # altura = largura * 16/9
Cada par de keyframes é interpolado com ease-in-out; repetir o mesmo keyframe = pausa.
"""
import json
import subprocess
import sys

from PIL import Image

W, H, FPS = 1080, 1920, 30


def ease(p: float) -> float:
    return 2 * p * p if p < 0.5 else 1 - (-2 * p + 2) ** 2 / 2


def main(spec_path: str, out: str) -> None:
    spec = json.load(open(spec_path))
    cw, ch, bg = spec["canvas"]
    canvas = Image.new("RGB", (cw, ch), bg)
    for name, x, y in spec["tiles"]:
        canvas.paste(Image.open(name).convert("RGB"), (x, y))
    keys = spec["keys"]
    total = keys[-1][0]
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE)
    for i in range(int(total * FPS) + 1):
        t = i / FPS
        k = next(j for j in range(len(keys) - 1) if keys[j][0] <= t <= keys[j + 1][0] or j == len(keys) - 2)
        (t0, x0, y0, w0), (t1, x1, y1, w1) = keys[k], keys[k + 1]
        p = ease(min(1.0, max(0.0, (t - t0) / (t1 - t0)))) if t1 > t0 else 1.0
        x, y, w = x0 + (x1 - x0) * p, y0 + (y1 - y0) * p, w0 + (w1 - w0) * p
        h = w * H / W
        frame = canvas.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h))
        ff.stdin.write(frame.tobytes())
    ff.stdin.close()
    ff.wait()
    print(f"✓ {out} ({total:.1f}s)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
