"""Gera os projetos HyperFrames e o standalone do splash da Banca Diamante.

Entradas:
   public/assets/banca-diamante.png          (imagem oficial)
   _framemotion/splash-work/scene.template.html

Saídas:
   _framemotion/splash-banca-diamante/        1080x1920 fundo escuro (master)
   _framemotion/splash-banca-diamante-alpha/  1080x1920 fundo transparente (overlay)
   _framemotion/splash-banca-diamante.html    standalone responsivo (?alpha=1)
"""
import base64
import json
import os
import shutil

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # _framemotion
ROOT = os.path.dirname(BASE)  # raiz do projeto
WORK = os.path.join(BASE, "splash-work")
IMG = os.path.join(ROOT, "public/assets/banca-diamante.png")

from PIL import Image as PILImage

_img = PILImage.open(IMG)
IMG_W, IMG_H = _img.size

TEMPLATE = open(os.path.join(WORK, "scene.template.html")).read()

DURATION = "4.6"
DURATION_END = "4.599"

# regiões de texto no pôster (inset top right bottom left, %)
TXT_MAIN_FINAL = "40% 6% 22% 6%"
TXT_MAIN_START = "40% 94% 22% 6%"
TXT_RIBBON_FINAL = "79.5% 5% 10% 5%"
TXT_RIBBON_START = "79.5% 95% 10% 5%"


def scene(bg, poster_w, img_src, alpha):
    return (
        TEMPLATE.replace("{{POSTER_W}}", poster_w)
        .replace("{{IMG_SRC}}", img_src)
        .replace("{{IMG_W}}", str(IMG_W))
        .replace("{{IMG_H}}", str(IMG_H))
        .replace("{{BG}}", bg)
        .replace("{{ALPHA_ATTR}}", ' data-alpha="1"' if alpha else "")
        .replace("{{DURATION}}", DURATION)
        .replace("{{DURATION_END}}", DURATION_END)
        .replace("{{TXT_MAIN_FINAL}}", TXT_MAIN_FINAL)
        .replace("{{TXT_MAIN_START}}", TXT_MAIN_START)
        .replace("{{TXT_RIBBON_FINAL}}", TXT_RIBBON_FINAL)
        .replace("{{TXT_RIBBON_START}}", TXT_RIBBON_START)
    )


INDEX = """<!doctype html>
<html lang="pt-BR" data-resolution="portrait">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={{W}}, height={{H}}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: {{W}}px; height: {{H}}px; overflow: hidden;
        background: {{BG}};
      }
      #root { width: 100%; height: 100%; position: relative; overflow: hidden; }
      .scene-host { position: absolute; inset: 0; }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="{{DUR}}"
      data-width="{{W}}"
      data-height="{{H}}"
    >
      <div
        id="splash"
        class="scene-host"
        data-composition-id="splash"
        data-composition-src="compositions/splash.html"
        data-start="0"
        data-duration="{{DUR}}"
        data-track-index="1"
        data-track-kind="graphics"
        data-width="{{W}}"
        data-height="{{H}}"
      ></div>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
"""


def index_html(w, h, bg):
    return (
        INDEX.replace("{{W}}", str(w))
        .replace("{{H}}", str(h))
        .replace("{{BG}}", bg)
        .replace("{{DUR}}", DURATION)
    )


PROJECTS = [
    dict(dir="splash-banca-diamante", w=1080, h=1920, bg="#04081a", poster_w="86vw", alpha=False),
    dict(dir="splash-banca-diamante-alpha", w=1080, h=1920, bg="transparent", poster_w="86vw", alpha=True),
]

# projeto base criado pelo `hyperframes init`
SCAFFOLD = os.path.join(BASE, "splash-banca-diamante")

for p in PROJECTS:
    d = os.path.join(BASE, p["dir"])
    os.makedirs(os.path.join(d, "compositions"), exist_ok=True)
    os.makedirs(os.path.join(d, "assets"), exist_ok=True)
    for f in ("hyperframes.json", "package.json", "meta.json"):
        src = os.path.join(SCAFFOLD, f)
        dst = os.path.join(d, f)
        if os.path.exists(src) and os.path.abspath(src) != os.path.abspath(dst):
            shutil.copyfile(src, dst)
    shutil.copyfile(IMG, os.path.join(d, "assets/banca-diamante.png"))
    open(os.path.join(d, "index.html"), "w").write(index_html(p["w"], p["h"], p["bg"]))
    open(os.path.join(d, "compositions/splash.html"), "w").write(
        scene(p["bg"], p["poster_w"], "assets/banca-diamante.png", p["alpha"])
    )
    print("projeto:", p["dir"], f'{p["w"]}x{p["h"]}', "alpha" if p["alpha"] else "escuro")

# meta.json / package.json com nome próprio
for p in PROJECTS:
    for f, key in (("meta.json", None), ("package.json", "name")):
        path = os.path.join(BASE, p["dir"], f)
        data = json.load(open(path))
        if f == "meta.json":
            data["id"] = p["dir"]
            data["name"] = p["dir"]
        else:
            data["name"] = p["dir"]
        json.dump(data, open(path, "w"), indent=2)

# ---------------------------------------------------------------- standalone
data_uri = "data:image/png;base64," + base64.b64encode(open(IMG, "rb").read()).decode("ascii")

STANDALONE_HEAD = """<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Banca Diamante — vitória</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      html, body {
        margin: 0; width: 100%; height: 100%; overflow: hidden;
        background: #04081a;
      }
      html.alpha, html.alpha body { background: transparent !important; }
    </style>
  </head>
  <body>
    <script>
      if (new URLSearchParams(location.search).has("alpha")) {
        document.documentElement.classList.add("alpha");
      }
    </script>
"""

standalone = scene("#04081a", "min(86vw, 57vh)", data_uri, True)
standalone = (
    STANDALONE_HEAD
    + standalone.replace("<template>\n", "").replace("</template>\n", "").replace("</template>", "")
    + "\n  </body>\n</html>\n"
)
open(os.path.join(BASE, "splash-banca-diamante.html"), "w").write(standalone)
print("standalone: _framemotion/splash-banca-diamante.html")
