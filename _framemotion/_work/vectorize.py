"""Vetoriza a marca da Caldo de Cana em 3 camadas (sol, copo, folhas+canudo).

Entrada : public/assets/marca-caldo.png (142x258, 3 cores planas)
Saída   : _framemotion/_work/logo-layers.svg  (viewBox 0 0 142 258)

Camadas separadas para animar:
  #sun     círculo laranja atrás de tudo
  #cup     corpo + borda do copo
  #leaves  canudo + folhas (pivô no fundo do canudo, dentro da boca do copo)
"""
import subprocess, re, os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "public/assets/marca-caldo.png")
WORK = os.path.join(ROOT, "_framemotion/_work")
OUT = os.path.join(WORK, "logo-layers.svg")

S = 8  # supersampling
im = Image.open(SRC).convert("RGB")
W, H = im.size
big = im.resize((W * S, H * S), Image.LANCZOS)
a = np.array(big).astype(np.float32)

PAL = np.array([[255, 255, 255], [31, 110, 69], [248, 148, 50]], dtype=np.float32)
dist = np.stack([np.linalg.norm(a - c, axis=2) for c in PAL], axis=0)
cls = np.argmin(dist, axis=0).astype(np.uint8)
green = (cls == 1).astype(np.uint8)
orange = (cls == 2).astype(np.uint8)

# ---------------------------------------------------------------- sol: círculo
cnts, _ = cv2.findContours(orange, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cnts, key=cv2.contourArea).reshape(-1, 2).astype(np.float64) / S
# usa só os pontos do arco externo (longe do verde que oclusa)
kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(2.4 * S) + 1, int(2.4 * S) + 1))
green_dil = cv2.dilate(green, kern)
px = np.clip((c * S).astype(int), 0, [W * S - 1, H * S - 1])
arc = c[green_dil[px[:, 1], px[:, 0]] == 0]
A = np.c_[2 * arc[:, 0], 2 * arc[:, 1], np.ones(len(arc))]
b = (arc ** 2).sum(1)
sol, *_ = np.linalg.lstsq(A, b, rcond=None)
cx, cy = sol[0], sol[1]
r = float(np.sqrt(sol[2] + cx ** 2 + cy ** 2))
res = np.abs(np.hypot(arc[:, 0] - cx, arc[:, 1] - cy) - r)
print(f"sol: cx={cx:.3f} cy={cy:.3f} r={r:.3f}  resid max={res.max():.3f} media={res.mean():.3f}")

# --------------------------------------------------- máscaras de folhas e copo
SPLIT = 93.0        # topo da boca do copo
STRAW_X0, STRAW_X1 = 63, 81
STRAW_Y1 = 118.0    # fundo do canudo, dentro da boca (sobre verde)

yy, xx = np.mgrid[0:H * S, 0:W * S] / S
above = yy < SPLIT
straw_inside = (yy >= SPLIT) & (yy < STRAW_Y1) & (xx >= STRAW_X0) & (xx <= STRAW_X1)

leaves_m = ((green > 0) & (above | straw_inside)).astype(np.uint8)
cup_m = ((green > 0) & (yy >= SPLIT)).astype(np.uint8)

# limpa e suaviza bordas (mantém traços finos)
def clean(m, close=0):
    m = (m * 255).astype(np.uint8)
    if close:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (close, close))
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k)
    return m

leaves_m = clean(leaves_m, 0)
cup_m = clean(cup_m, 0)

for name, m in (("leaves", leaves_m), ("cup", cup_m)):
    pbm = os.path.join(WORK, f"{name}.pbm")
    Image.fromarray(255 - m).convert("1").save(pbm)
    svg = os.path.join(WORK, f"{name}.svg")
    subprocess.run(
        ["potrace", "-s", "--flat", "-O", "0.18", "-a", "1.0", "-t", "2",
         "-u", "20", "-o", svg, pbm],
        check=True,
    )


def potrace_paths(svg_file):
    txt = open(svg_file).read()
    ds = re.findall(r'<path d="([^"]+)"', txt)
    return " ".join(ds)


cup_d = potrace_paths(os.path.join(WORK, "cup.svg"))
leaves_d = potrace_paths(os.path.join(WORK, "leaves.svg"))

# círculo -> path (2 arcos)
sx, sy = cx - r, cy
sun_d = (
    f"M {sx:.3f} {cy:.3f} "
    f"a {r:.3f} {r:.3f} 0 1 0 {2*r:.3f} 0 "
    f"a {r:.3f} {r:.3f} 0 1 0 {-2*r:.3f} 0 Z"
)

# potrace escreve em unidades 10x com y invertido: traduz para o viewBox 142x258
k = 0.05 / S
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
  <g id="sun" fill="#F89432"><path d="{sun_d}"/></g>
  <g id="cup" fill="#1F6E45" transform="translate(0 {H}) scale({k} {-k})"><path d="{cup_d}"/></g>
  <g id="leaves" fill="#1F6E45" transform="translate(0 {H}) scale({k} {-k})"><path d="{leaves_d}"/></g>
</svg>
'''
open(OUT, "w").write(svg)
print("escrito", OUT, len(svg), "bytes")
print("pivo do canudo:", (STRAW_X0 + STRAW_X1) / 2, STRAW_Y1)
