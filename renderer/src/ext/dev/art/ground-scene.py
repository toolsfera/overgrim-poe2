"""Chão de pedra da prévia do filtro de loot, desenhado por código (nada do jogo).

    python renderer/src/ext/dev/art/ground-scene.py

Grava renderer/public/images/ext/loot-filter/preview-scene.webp. Precisa de numpy e Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

W, H, SEED = 1600, 900, 7
rng = np.random.default_rng(SEED)


def noise(cells: int) -> np.ndarray:
    small = rng.random((cells * H // W + 2, cells + 2)).astype("float32")
    img = Image.fromarray((small * 255).astype("uint8")).resize((W, H), Image.BICUBIC)
    return np.asarray(img, "float32") / 255


def fbm(start: int, octaves: int) -> np.ndarray:
    parts = [noise(start * 2**i) / 2**i for i in range(octaves)]
    total = sum(parts)
    return (total - total.min()) / (total.max() - total.min())


y, x = np.mgrid[0:H, 0:W].astype("float32")
# Perspectiva leve, de quem olha o chão de cima, e bordas tortas.
squash = 1.35
wx = x + (fbm(9, 4) - 0.5) * 26
wy = y * squash + (fbm(9, 4) - 0.5) * 26

step = 118
points = []
for row in range(-1, int(H * squash / step) + 2):
    for col in range(-1, W // step + 3):
        jitter = rng.uniform(-0.3, 0.3, 2) * step
        points.append((col * step + (row % 2) * step / 2 + jitter[0], row * step + jitter[1]))
near = np.full((H, W), 1e9, "float32")
second = near.copy()
tile = np.zeros((H, W), "int32")
for index, (px, py) in enumerate(points):
    dist = np.hypot(wx - px, wy - py)
    closer = dist < near
    second = np.where(closer, near, np.minimum(second, dist))
    tile = np.where(closer, index, tile)
    near = np.minimum(near, dist)

edge = second - near
joint = np.clip((edge - 3) / 9, 0, 1)
shade = rng.uniform(0.72, 1.08, len(points)).astype("float32")[tile]
grain = 0.6 + 0.5 * fbm(20, 6)
height = np.clip(edge / 26, 0, 1) * 0.6 + fbm(24, 6) * 0.75
relief = np.gradient(height, axis=1) * 9 - np.gradient(height, axis=0) * 6
crack = 1 - 0.55 * np.exp(-(np.abs(fbm(5, 6) - 0.5) / 0.006) ** 2)

stone = np.stack([np.full((H, W), c, "float32") for c in (100, 92, 84)], -1)
stone *= (shade * grain * crack * (0.16 + 0.84 * joint) * np.clip(1 + relief, 0.45, 1.6))[..., None]

# Luz fria e fraca em tudo, e o calor de uma fogueira fora do quadro.
fire = np.exp(-(((x - W * 0.9) / (W * 0.5)) ** 2 + ((y - H * 0.35) / (H * 0.75)) ** 2))
fire *= 0.85 + 0.3 * fbm(4, 3)
light = 0.36 * np.array([0.92, 0.95, 1.05]) + fire[..., None] * np.array([1.05, 0.66, 0.42])
vignette = 1 - 0.45 * (((x / W - 0.5) * 1.5) ** 2 + ((y / H - 0.5) * 1.3) ** 2)
image = np.clip(stone * light * vignette[..., None], 0, 255).astype("uint8")

out = Path(__file__).resolve().parents[4] / "public/images/ext/loot-filter/preview-scene.webp"
Image.fromarray(image).filter(ImageFilter.GaussianBlur(0.6)).save(out, quality=82, method=6)
print(out, out.stat().st_size)
