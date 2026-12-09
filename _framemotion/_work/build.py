"""Gera o projeto HyperFrames e a versão standalone a partir de:
   - _framemotion/_work/logo-layers.svg  (camadas vetorizadas)
   - _framemotion/_work/scene.template.html (cena + timeline GSAP)

Saídas:
   _framemotion/logo-motion/         1080x1080 creme (master HyperFrames)
   _framemotion/logo-motion-alpha/   1080x1080 fundo transparente
   _framemotion/logo-motion-9x16/    1080x1920 creme
   _framemotion/logo-motion.html     standalone (responsivo, ?alpha=1)
"""
import json
import os
import re
import shutil

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # _framemotion
WORK = os.path.join(BASE, "_work")

layers = open(os.path.join(WORK, "logo-layers.svg")).read()


def grab(gid):
    m = re.search(r'<g id="%s"[^>]*>\s*<path d="([^"]+)"' % gid, layers, re.S)
    if not m:
        raise SystemExit("path não encontrado: " + gid)
    return re.sub(r"\s+", " ", m.group(1)).strip()


SUN_D = grab("sun")
CUP_D = grab("cup")
LEAVES_D = grab("leaves")
TEMPLATE = open(os.path.join(WORK, "scene.template.html")).read()


def scene(bg, u, logo_h, light_display, light_y):
    return (
        TEMPLATE.replace("{{SUN_D}}", SUN_D)
        .replace("{{CUP_D}}", CUP_D)
        .replace("{{LEAVES_D}}", LEAVES_D)
        .replace("{{BG}}", bg)
        .replace("{{U}}", u)
        .replace("{{LOGO_H}}", logo_h)
        .replace("{{LIGHT_DISPLAY}}", light_display)
        .replace("{{LIGHT_Y}}", light_y)
    )


INDEX = """<!doctype html>
<html lang="pt-BR" data-resolution="{{RES}}">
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
      data-duration="3.6"
      data-width="{{W}}"
      data-height="{{H}}"
    >
      <div
        id="logo-motion"
        class="scene-host"
        data-composition-id="logo-motion"
        data-composition-src="compositions/logo-motion.html"
        data-start="0"
        data-duration="3.6"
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


def index_html(w, h, bg, res):
    return (
        INDEX.replace("{{W}}", str(w))
        .replace("{{H}}", str(h))
        .replace("{{BG}}", bg)
        .replace("{{RES}}", res)
    )


PROJECTS = [
    dict(
        dir="logo-motion",
        w=1080,
        h=1080,
        res="square",
        bg="#FFF0D4",
        u="min(100vw, 100vh)",
        logo_h="0.62",
        light="block",
        light_y="29%",
    ),
    dict(
        dir="logo-motion-alpha",
        w=1080,
        h=1080,
        res="square",
        bg="transparent",
        u="min(100vw, 100vh)",
        logo_h="0.62",
        light="none",
        light_y="29%",
    ),
    dict(
        dir="logo-motion-9x16",
        w=1080,
        h=1920,
        res="portrait",
        bg="#FFF0D4",
        u="100vh",
        logo_h="0.50",
        light="block",
        light_y="33%",
    ),
]

# projeto base criado pelo `hyperframes init`
SCAFFOLD = os.path.join(BASE, "logo-motion")

for p in PROJECTS:
    d = os.path.join(BASE, p["dir"])
    os.makedirs(os.path.join(d, "compositions"), exist_ok=True)
    for f in ("hyperframes.json", "package.json", "meta.json"):
        src = os.path.join(SCAFFOLD, f)
        dst = os.path.join(d, f)
        if os.path.exists(src) and os.path.abspath(src) != os.path.abspath(dst):
            shutil.copyfile(src, dst)
    open(os.path.join(d, "index.html"), "w").write(
        index_html(p["w"], p["h"], p["bg"], p["res"])
    )
    open(os.path.join(d, "compositions/logo-motion.html"), "w").write(
        scene(p["bg"], p["u"], p["logo_h"], p["light"], p["light_y"])
    )
    print("projeto:", p["dir"], f'{p["w"]}x{p["h"]}')

# meta.json de cada projeto com nome próprio
for p in PROJECTS:
    meta_path = os.path.join(BASE, p["dir"], "meta.json")
    meta = json.load(open(meta_path))
    meta["id"] = p["dir"]
    meta["name"] = p["dir"]
    json.dump(meta, open(meta_path, "w"), indent=2)
    pkg_path = os.path.join(BASE, p["dir"], "package.json")
    pkg = json.load(open(pkg_path))
    pkg["name"] = p["dir"]
    json.dump(pkg, open(pkg_path, "w"), indent=2)

# ---------------------------------------------------------------- standalone
STANDALONE_HEAD = """<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Caldo de Cana Filmes — marca animada</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      html, body {
        margin: 0; width: 100%; height: 100%; overflow: hidden;
        background: #FFF0D4;
      }
      html.alpha, html.alpha body, html.alpha #root { background: transparent !important; }
      html.alpha #light, html.alpha #contact { display: none; }
    </style>
  </head>
  <body>
    <script>
      if (new URLSearchParams(location.search).has("alpha")) {
        document.documentElement.classList.add("alpha");
      }
    </script>
"""
standalone = scene("#FFF0D4", "min(100vw, 100vh)", "0.62", "block", "29%")
standalone = (
    STANDALONE_HEAD
    + standalone.replace("<template>\n", "").replace("</template>\n", "").replace("</template>", "")
    + "\n  </body>\n</html>\n"
)
open(os.path.join(BASE, "logo-motion.html"), "w").write(standalone)
print("standalone: _framemotion/logo-motion.html")
