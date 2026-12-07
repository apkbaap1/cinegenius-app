#!/usr/bin/env python3
"""Build a photo-melt page: one self-contained HTML file with the photo and depth map inside.

Usage:
  python3 build.py --photo photo.jpg [--depth depth.png] [--config page.json] --out index.html

Images are shrunk to at most 1280 px on the long side and stored as JPEG inside the page
(needs Pillow; without it the files are embedded as they are).
Every text field is optional; see DEFAULTS below and ../SKILL.md for the config format.
"""
import argparse, base64, html, io, json, mimetypes, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(HERE, "..", "assets", "template.html")

DEFAULTS = {
    "lang": "te",
    "title": "ఫోటో కరిగిపోతుంది",
    "headline": "ఒక్క photo, అది <i>కరిగిపోతుంది</i>.",
    "subtitle": "ఒక photo, దాని depth map, లక్షల points. వేలు లేదా mouse కదిలించండి, మీరు వెళ్ళిన చోట points ఎగిరిపోయి మళ్ళీ settle అవుతాయి.",
    "accent": "#8fffc4",
    "bg": "#050806",
    "labels": {
        "loading": "Load అవుతోంది…",
        "hint": "ఇక్కడ వేలు కదిలించండి",
        "photo": "మీ photo పెట్టండి",
        "depth": "Depth map (optional)",
        "auto": "Auto walk",
        "reset": "మళ్ళీ మొదటికి",
        "wind": "గాలి",
        "points": "Points",
        "note": "Depth map లేకపోతే page తనే అంచనా వేస్తుంది (కింద = దగ్గర). అసలైన 3D కోసం depth map కూడా పెట్టండి.",
        "steps_title": "ఎలా చేశాం",
        "prompt_title": "Image prompt",
        "copy": "Copy prompt",
        "copied": "Copied",
        "copy_fail": "Select చేసి copy చేయండి",
        "photo_loaded": "Photo వచ్చేసింది. Depth ఇప్పుడు అంచనాతో ఉంది; depth map పెడితే 3D ఇంకా లోతుగా ఉంటుంది.",
        "depth_loaded": "Depth map వచ్చేసింది. ఇప్పుడు కదిలించండి.",
        "depth_flipped": "Depth map వచ్చేసింది (దగ్గర = తెలుపు map, తిప్పేశాం). ఇప్పుడు కదిలించండి.",
        "no_webgl": "WebGL పని చేయలేదు. వేరే browser లో open చేయండి.",
    },
    "steps": [
        ["1 · Photo", "AI image model తో ఒక photo, లేదా మీ సొంత photo."],
        ["2 · Depth map", "Depth Anything లాంటి tool తో: ప్రతి pixel ఎంత దూరంలో ఉందో."],
        ["3 · Points", "ప్రతి pixel ఒక point, depth ప్రకారం 3D లో పెట్టాం."],
        ["4 · గాలి", "Three.js shader లో curl-noise: వేలు వెళ్ళిన చోట points ఎగురుతాయి, తర్వాత తిరిగి వస్తాయి."],
    ],
    "prompt": "",
    "prompt_note": "",
    "footer": "",
    "depth_white_is_near": None,
    "plate": 1.08,
    "plate_tint": 0.18,
    "plate_blur": 1.5,
}


def data_url(path, max_side=1280, quality=88):
    try:
        from PIL import Image
        im = Image.open(path)
        im = im.convert("L" if im.mode in ("L", "I", "I;16", "F") else "RGB")
        im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=quality)
        return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
    except ImportError:
        mime = mimetypes.guess_type(path)[0] or "image/jpeg"
        with open(path, "rb") as f:
            return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


def white_is_near(path):
    """Guess the depth map's convention: the bottom of a photo is usually nearest."""
    try:
        from PIL import Image
        im = Image.open(path).convert("L").resize((32, 56))
        px = im.load()
        top = sum(px[x, 0] for x in range(32))
        bot = sum(px[x, 55] for x in range(32))
        return bot > top
    except ImportError:
        return True  # Depth Anything and most tools draw near = white


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--photo", required=True)
    ap.add_argument("--depth")
    ap.add_argument("--mask", help="protect mask: white = never moves")
    ap.add_argument("--config")
    ap.add_argument("--out", default="index.html")
    a = ap.parse_args()

    cfg = json.loads(json.dumps(DEFAULTS))
    if a.config:
        with open(a.config, encoding="utf-8") as f:
            user = json.load(f)
        labels = user.pop("labels", {})
        cfg.update(user)
        cfg["labels"].update(labels)
    L = cfg["labels"]
    esc = lambda s: html.escape(s or "", quote=False)

    invert = False
    if a.depth:
        w = cfg["depth_white_is_near"]
        invert = white_is_near(a.depth) if w is None else bool(w)
    # The engine reads value 1 = far; a map drawn white = near must be flipped.

    steps = cfg["steps"] or []
    steps_html = "".join(f"<li><b>{esc(t)}</b><span>{esc(d)}</span></li>" for t, d in steps)
    txt = {
        "photoLoaded": L["photo_loaded"], "depthLoaded": L["depth_loaded"], "depthFlipped": L["depth_flipped"],
        "copy": L["copy"], "copied": L["copied"], "copyFail": L["copy_fail"], "noWebgl": L["no_webgl"],
    }
    rep = {
        "LANG": cfg["lang"], "TITLE": esc(cfg["title"]),
        "HEADLINE": cfg["headline"],  # may hold <i>…</i> for the accent word
        "SUBTITLE": esc(cfg["subtitle"]), "ACCENT": cfg["accent"], "BG": cfg["bg"],
        "L_LOADING": esc(L["loading"]), "L_HINT": esc(L["hint"]), "L_PHOTO": esc(L["photo"]),
        "L_DEPTH": esc(L["depth"]), "L_AUTO": esc(L["auto"]), "L_RESET": esc(L["reset"]),
        "L_WIND": esc(L["wind"]), "L_POINTS": esc(L["points"]), "L_NOTE": esc(L["note"]),
        "L_STEPS_TITLE": esc(L["steps_title"]), "L_PROMPT_TITLE": esc(L["prompt_title"]), "L_COPY": esc(L["copy"]),
        "STEPS_HTML": steps_html, "STEPS_CLASS": "" if steps else "hide",
        "PROMPT": esc(cfg["prompt"]), "PROMPT_NOTE": esc(cfg["prompt_note"]),
        "PROMPT_CLASS": "" if cfg["prompt"] else "hide",
        "FOOTER": esc(cfg["footer"]),
        "TXT_JSON": json.dumps(txt, ensure_ascii=False),
        "DEPTH_INVERT": "true" if invert else "false",
        "PLATE": str(cfg["plate"]),
        "PLATE_TINT": str(cfg["plate_tint"]),
        "PLATE_BLUR": str(cfg["plate_blur"]),
        "COLOR_SRC": data_url(a.photo),
        "DEPTH_SRC": data_url(a.depth) if a.depth else "",
        "MASK_SRC": data_url(a.mask) if a.mask else "",
    }
    with open(TEMPLATE, encoding="utf-8") as f:
        out = f.read()
    for k, v in rep.items():
        out = out.replace("{{" + k + "}}", v)
    left = [s for s in ("{{",) if s in out]
    if left:
        sys.exit("template placeholder left unfilled")
    with open(a.out, "w", encoding="utf-8") as f:
        f.write(out)
    print(f"wrote {a.out} ({len(out) // 1024} KB), depth: {'map' if a.depth else 'guessed'}, flipped: {invert}")


if __name__ == "__main__":
    main()
