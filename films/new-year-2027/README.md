# New Year 2027: arrow film

A 20.4 s vertical film (1080×1920, 24 fps). At night, a gold arrow smashes through a cold blue 2026, bends, hangs in slow motion, launches, and lights up a gold 2027 in the surf. It ends on the ACV Studio logo.

Version 1 (dusk, Telugu captions, no logo) is this folder's first commit in git history.

The scene is [Arrow over Black Sand](https://github.com/arsrelate/arrow-over-black-sand) by Relate Studio (MIT, licence in `scene/`), at commit `af77678`. The years, embers, fireworks, final camera move, captions and soundtrack are added here.

## Rebuild

1. Clone the scene at that commit. In `source/`, run `npm install` and `node tools/air.mjs`.
2. Apply `scene/new-year.patch` with `patch -p1` and copy `scene/newyear.js` into `src/`.
3. Run `npx vite build --outDir <work>/dist` and copy `render/*` into `<work>`.
4. In `<work>`, install the fonts: `npm i --prefix fonts @fontsource-variable/archivo`.
5. Serve `dist` on port 5190, for example `python3 -m http.server 5190 -d dist`.
6. Render the frames: `node render.cjs A 0 489 1080 1 fr`. Arguments are worker name, first frame, end frame, width, exposure samples and output folder. Finished frames are skipped, so it can resume.
7. Render the captions with `node titles.cjs text` (into `tt/`) and the sound with `python3 audio.py` (into `track.wav`, needs numpy and scipy).
8. Join them:

```
ffmpeg -framerate 24 -i fr/%04d.jpg -framerate 24 -i tt-text/%04d.png -i track.wav \
  -filter_complex "[0][1]overlay=format=auto,fade=t=out:st=20.05:d=0.32,format=yuv420p[v]" \
  -map "[v]" -map 2:a -af loudnorm=I=-14:TP=-1.5 -ar 48000 \
  -c:v libx264 -crf 16 -preset slow -c:a aac -b:a 256k -movflags +faststart new-year-2027.mp4
```

## What to edit

- Caption text and timing: the list `L` in `render/titles.html`
- Logo: the `#logo` block in `render/titles.html`, timed by `LOGO`. `node titles.cjs text` gives the name only (`tt-text/`); `node titles.cjs badge` adds `render/badge.png` beside it (`tt-badge/`)
- Weather and grade: the `New Year` entry in `src/knobs.js`
- Arrow light: `uLamp` in `render/lib.cjs`, surface colours in `src/arrow.js`
- Year sizes, places, fireworks: `PLACE` and `F` in `scene/newyear.js`
- Final camera move: the last block of `scene/new-year.patch` (`src/coast/shot.js`)
- Film time against scene time: `render/edl.cjs`
