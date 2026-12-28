#!/usr/bin/env python3
"""Grade AI-generated video or photos towards a real-camera look, with ffmpeg.

  grade.py sheet  IN OUT.png [--looks "Balanced,Neutral real"] [--ref STILL] [--at 25,50,75]
  grade.py export IN OUT     [--look NAME] [--ref STILL] [--strength 0-1] [--set sat=0.9 grain=3]
  grade.py filter IN         (same options as export; prints the ffmpeg -vf string)

Needs Python 3.8+ and ffmpeg/ffprobe only. Presets, filter chain and reference
matching are ported from https://github.com/promptmastery/ai-look-remover (MIT),
except saturation, which runs in RGB to keep whites neutral.
"""
import argparse, json, subprocess, sys
from collections import Counter
from pathlib import Path

KEYS = "con gam blk wht s sat shR shG shB miR miG miB hiR blur grain".split()
PRESETS = {name: dict(zip(KEYS, vals)) for name, vals in {
    "Original":           (1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    "Faded film":         (.86, 1.04, .06, .93, 0, .78, -.03, .02, .02, -.02, .01, 0, -.01, .6, 7),
    "Subtle film":        (.94, 1.01, .03, .96, .02, .88, -.02, .012, .015, -.012, .006, 0, 0, .5, 6),
    "Balanced":           (.9, 1.03, .045, .945, .01, .82, -.026, .016, .018, -.016, .008, 0, -.006, .55, 6.5),
    "Faded, more colour": (.87, 1.03, .055, .94, .01, .9, -.025, .015, .02, -.01, .005, 0, -.008, .6, 7),
    "Neutral real":       (.9, 1.02, .04, .95, .01, .84, 0, .006, 0, 0, .004, 0, 0, .5, 6),
    "Deep blacks":        (.9, 1.02, .025, .94, .025, .8, -.03, .02, .02, -.02, .01, 0, -.01, .6, 7),
}.items()}
LIMITS = {"exp": (-1.5, 1.5), "con": (.7, 1.2), "gam": (.85, 1.2), "blk": (0, .12), "wht": (.85, 1),
          "s": (-.04, .06), "sat": (.5, 1.3), "blur": (0, 1.5), "grain": (0, 16),
          **{k: (-.08, .08) for k in "shR shG shB miR miG miB hiR".split()}}
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"}
WIDTH = 480  # analysis width


def run(cmd):
    try:
        r = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True)
    except FileNotFoundError:
        sys.exit(f"{cmd[0]} not found: install ffmpeg first")
    if r.returncode:
        sys.exit(f"{cmd[0]} failed:\n{r.stderr.decode(errors='replace')[-1200:]}")
    return r.stdout


def probe(path):
    if not Path(path).is_file():
        sys.exit(f"no such file: {path}")
    d = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)]))
    v = next((s for s in d["streams"] if s["codec_type"] == "video"
              and not s.get("disposition", {}).get("attached_pic")), None)
    if not v:
        sys.exit(f"no picture in {path}")
    a = next((s for s in d["streams"] if s["codec_type"] == "audio"), None)
    return {"image": Path(path).suffix.lower() in IMAGES, "dur": float(d["format"].get("duration") or 0),
            "hdr": v.get("color_transfer") in ("smpte2084", "arib-std-b67"),
            "audio": a and a["codec_name"], "size": (v["width"], v["height"])}


def seek(info, pct):
    return [] if info["image"] else ["-ss", f"{info['dur'] * pct / 100:.3f}"]


# --- reference match -------------------------------------------------------
def pixels(path, info, pct=50):
    """One frame, WIDTH wide, as (rgb24 bytes, height)."""
    b = run(["ffmpeg", "-v", "error", *seek(info, pct), "-i", str(path), "-frames:v", "1",
             "-vf", f"scale={WIDTH}:-1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
    if not b:
        sys.exit(f"could not read a frame at {pct}% of {path}")
    return b, len(b) // (WIDTH * 3)


def crop_bars(b, h):
    """Drop letterbox / pillarbox bars so they don't drag the black point down."""
    w, stride = WIDTH, WIDTH * 3

    def dark(px):
        n = len(px) // 3
        return (.299 * sum(px[0::3]) + .587 * sum(px[1::3]) + .114 * sum(px[2::3])) / n < 10

    rows = [b[y * stride:(y + 1) * stride] for y in range(h)]

    def col(x):
        return b"".join(r[x * 3:x * 3 + 3] for r in rows)

    t, bot, l, r = 0, h - 1, 0, w - 1
    while t < h * .3 and dark(rows[t]): t += 1
    while bot > h * .7 and dark(rows[bot]): bot -= 1
    while l < w * .3 and dark(col(l)): l += 1
    while r > w * .7 and dark(col(r)): r -= 1
    # bar edges are blended by the downscale: step one pixel further in
    t, bot, l, r = t + (t > 0), bot - (bot < h - 1), l + (l > 0), r - (r < w - 1)
    return b"".join(row[l * 3:(r + 1) * 3] for row in rows[t:bot + 1])


def quantile(hist, p):
    target, acc = sum(hist.values()) * p / 100, 0
    for i in range(256):
        acc += hist[i]
        if acc >= target:
            return i / 255
    return 1.0


def pwl(v, pts):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if v <= x1:
            return y0 + (y1 - y0) * min(1, max(0, (v - x0) / max(x1 - x0, 1e-4)))
    return pts[-1][1]


def chroma(b, pts=None):
    luts = [[pwl(i / 255, pts[c]) if pts else i / 255 for i in range(256)] for c in range(3)]
    s = n = 0
    for i in range(0, len(b) - 2, 12):
        px = (luts[0][b[i]], luts[1][b[i + 1]], luts[2][b[i + 2]])
        s += max(px) - min(px)
        n += 1
    return s / n


def match(path, info, ref):
    frames = [pixels(path, info, 50)[0]] if info["image"] else \
             [pixels(path, info, (k + .5) / 8 * 100)[0] for k in range(8)]
    still = crop_bars(*pixels(ref, {**probe(ref), "image": True}))
    clamp = lambda v: min(1.0, max(0.0, v))
    pts = []
    for c in range(3):
        hv, hr = Counter(), Counter(still[c::3])
        for fr in frames:
            hv.update(fr[c::3])
        qs = (2, 25, 50, 75, 98)
        x, y = [quantile(hv, p) for p in qs], [quantile(hr, p) for p in qs]
        lo = clamp(y[0] - x[0] * (y[1] - y[0]) / max(x[1] - x[0], 1e-3))
        hi = clamp(y[4] + (1 - x[4]) * (y[4] - y[3]) / max(x[4] - x[3], 1e-3))
        p = [(0, lo), *zip(x, y), (1, hi)]
        pts.append([q for i, q in enumerate(p) if i == 0 or q[0] - p[i - 1][0] > .01])
    got = sum(chroma(fr, pts) for fr in frames) / len(frames)
    return pts, min(1.6, max(.5, chroma(still) / max(got, 1e-3)))


# --- filter chain ----------------------------------------------------------
def n(x, d=3):
    s = f"{x:.{d}f}".rstrip("0").rstrip(".")
    return "0" if s in ("", "-0") else s


def saturate(t):
    """Saturation in RGB. ffmpeg's eq=saturation rounds 8-bit chroma down, which tints whites green."""
    luma = {"r": .2126, "g": .7152, "b": .0722}
    return "format=gbrp,colorchannelmixer=" + ":".join(
        f"{o}{c}={n((1 - t) * luma[c] + (t if o == c else 0), 4)}" for o in "rgb" for c in "rgb")


def build(v, m=None, strength=1.0):
    out = []
    if m:
        pts, msat = m
        chans = []
        for p in pts:
            p = [(x, x + (y - x) * strength) for x, y in p]
            e = n(p[-1][1] * 255, 2)
            for (x0, y0), (x1, y1) in reversed(list(zip(p, p[1:]))):
                e = (f"if(lt(val,{n(x1 * 255, 2)}),{n(y0 * 255, 2)}+(val-{n(x0 * 255, 2)})"
                     f"*{n((y1 - y0) / max(x1 - x0, 1e-4), 4)},{e})")
            chans.append(f"'clip({e},0,255)'")
        # 8-bit first: lutrgb's val runs to 1023 on 10-bit sources
        out += ["format=gbrp", "lutrgb=r={}:g={}:b={}".format(*chans)]
        sat = 1 + (msat - 1) * strength
        if abs(sat - 1) > .005:
            out.append(saturate(sat))
    if v.get("exp"):
        g = n(2 ** v["exp"], 4)
        out.append(f"colorchannelmixer=rr={g}:gg={g}:bb={g}")
    if (v["con"], v["gam"]) != (1, 1):
        out.append(f"eq=contrast={n(v['con'])}:gamma={n(v['gam'])}")
    if v["sat"] != 1:
        out.append(saturate(v["sat"]))
    b, w, s = v["blk"], v["wht"], v["s"]
    if (b, w, s) != (0, 1, 0):
        out.append(f"curves=all='0/{n(b)} 0.25/{n(.25 - s + b * .75, 4)} 0.5/{n(.5 * (w - b) + b, 4)} "
                   f"0.75/{n(min(1, .75 + s) * (w - b) + b, 4)} 1/{n(w)}'")
    cb = [f"{k}={n(v[p])}" for k, p in zip("rs gs bs rm gm bm rh".split(),
                                           "shR shG shB miR miG miB hiR".split()) if v[p]]
    if cb:
        out.append("colorbalance=" + ":".join(cb))
    if v["blur"] > 0:
        out.append(f"gblur=sigma={n(v['blur'], 2)}")
    if v["grain"] > 0:
        out.append(f"noise=alls={n(v['grain'], 1)}:allf=t")
    return ",".join(out) or "null"


def look(name, sets=()):
    key = next((k for k in PRESETS if k.lower() == name.strip().lower()), None)
    if not key:
        sys.exit(f"unknown look '{name}'. Looks: {' | '.join(PRESETS)}")
    v = {"exp": 0, **PRESETS[key]}
    for item in sets:
        k, _, val = item.partition("=")
        if k not in LIMITS:
            sys.exit(f"unknown setting '{k}'. Settings: {' '.join(LIMITS)}")
        try:
            v[k] = float(val)
        except ValueError:
            sys.exit(f"'{item}': expected {k}=NUMBER")
        lo, hi = LIMITS[k]
        if not lo <= v[k] <= hi:
            sys.exit(f"{k}={val} is outside {lo} to {hi}")
    return key, v


# --- commands --------------------------------------------------------------
def sheet(a, info, m):
    # names contain commas ("Faded, more colour"), so ';' also separates
    names = [x for x in a.looks.split(";" if ";" in a.looks or a.looks.lower() in
             (k.lower() for k in PRESETS) else ",") if x.strip()] if a.looks else \
            ["Original"] if m else [k for k in PRESETS if k != "Original"]
    cells = [("ORIGINAL", "null")]
    for name in names:
        key, v = look(name, a.set)
        label = ("match" if key == "Original" else f"match + {key}") if m else key
        cells.append((label, build(v, m, a.strength)))
    pcts = [50] if info["image"] else [float(x) for x in a.at.split(",")]
    cmd, graph, k = ["ffmpeg", "-y", "-v", "error"], [], len(cells)
    text = b" drawtext " in run(["ffmpeg", "-v", "error", "-filters"])
    for r, pct in enumerate(pcts):
        cmd += [*seek(info, pct), "-i", str(a.input)]
        graph.append(f"[{r}:v]trim=end_frame=1,split={k}" + "".join(f"[i{r}_{c}]" for c in range(k)))
        for c, (label, filt) in enumerate(cells):
            # grade at full size, then shrink, so soften and grain are to scale
            tag = f",drawtext=text='{label.replace(',', chr(92) + ',')}':x=10:y=10:fontsize=20:" \
                  "fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6" if text else ""
            graph.append(f"[i{r}_{c}]{filt},scale={a.width}:-2,format=rgb24,setsar=1{tag}[o{r}_{c}]")
        graph.append("".join(f"[o{r}_{c}]" for c in range(k)) + f"hstack={k}[r{r}]")
    rows = "".join(f"[r{r}]" for r in range(len(pcts)))
    graph.append(f"{rows}vstack={len(pcts)}[out]" if len(pcts) > 1 else "[r0]null[out]")
    run(cmd + ["-filter_complex", ";".join(graph), "-map", "[out]", "-frames:v", "1", str(a.output)])
    print(f"{a.output}: columns = {' | '.join(c[0] for c in cells)}; rows = {pcts}% of the clip")


def export(a, info, filt):
    out = Path(a.output)
    if out.exists():
        sys.exit(f"{out} already exists: choose another name")
    if info["image"]:
        run(["ffmpeg", "-n", "-v", "error", "-i", str(a.input), "-vf", filt, "-frames:v", "1", str(out)])
    else:
        # sound is copied untouched where mp4 can hold it
        ac = ["-c:a", "copy"] if info["audio"] in ("aac", "mp3", "ac3") else ["-c:a", "aac", "-b:a", "192k"]
        run(["ffmpeg", "-n", "-v", "error", "-i", str(a.input), "-map", "0:v:0", "-map", "0:a:0?",
             "-vf", filt + ",scale=trunc(iw/2)*2:trunc(ih/2)*2", "-c:v", "libx264", "-crf", "18",
             "-preset", "medium", "-pix_fmt", "yuv420p", *ac, "-movflags", "+faststart", str(out)])
    got = probe(out)
    print(f"{out}: {got['size'][0]}x{got['size'][1]}, {got['dur']:.2f}s (source {info['dur']:.2f}s), "
          f"audio: {got['audio'] or 'none'}")
    if not info["image"] and abs(got["dur"] - info["dur"]) > .2:
        sys.exit("WARNING: length differs from the source, check the file")
    if bool(got["audio"]) != bool(info["audio"]):
        sys.exit("WARNING: the sound track was lost")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("sheet", "export", "filter"):
        p = sub.add_parser(name)
        p.add_argument("input")
        if name != "filter":
            p.add_argument("output")
        p.add_argument("--ref", help="film still to match")
        p.add_argument("--strength", type=float, default=1.0, help="reference match strength, 0-1")
        p.add_argument("--set", nargs="+", default=[], metavar="KEY=VALUE")
        if name == "sheet":
            p.add_argument("--looks", help="comma list (use ; if a name has a comma)")
            p.add_argument("--at", default="25,50,75", help="percent positions in the clip")
            p.add_argument("--width", type=int, default=360)
        else:
            p.add_argument("--look", help="default: Balanced, or Original with --ref")
    a = ap.parse_args()
    if not 0 <= a.strength <= 1:
        sys.exit("--strength must be 0 to 1")
    info = probe(a.input)
    if info["hdr"]:
        sys.exit("this clip is HDR; convert it to SDR (Rec.709) first, or the grade will be wrong")
    m = match(a.input, info, a.ref) if a.ref else None
    if a.cmd == "sheet":
        return sheet(a, info, m)
    filt = build(look(a.look or ("Original" if m else "Balanced"), a.set)[1], m, a.strength)
    print(filt) if a.cmd == "filter" else export(a, info, filt)


if __name__ == "__main__":
    main()
