---
name: photo-melt
description: Turns any photo (a movie still, poster, AI image or personal photo) into an interactive web page where the picture is a 3D point cloud that blows away like dust under the finger or mouse and settles back. Uses the photo plus an optional depth map, built as one self-contained HTML file with Three.js. Use when the user says "photo melt", "photo ko pighlao", "point cloud photo", "make my photo melt / blow away / turn to dust when I touch it", "depth map effect", "interactive photo page", or wants the touch-to-scatter photo effect for a reel or a shareable link.
---

# Photo melt

A photo becomes a 3D cloud of points (one per pixel, placed by a depth map). Moving a finger or the mouse across it sends a gust of curl-noise wind: the points under the path lift, swirl and glow, then settle back into the picture. The result is one HTML file: share it as a link or screen-record it for a reel.

Files in this skill:
- `assets/template.html`: the engine (Three.js r128 from cdnjs, GLSL simplex-noise curl field, 32 overlapping gusts, auto-walk demo, photo/depth upload, wind and density sliders, copy-prompt box).
- `scripts/depth.py`: makes the depth map from the photo (Depth Anything V2).
- `scripts/mask.py`: makes a protect mask so chosen figures (deities, the hero, a face) never melt.
- `scripts/segmask.py`: protect mask for a person by segmentation, for when the person and the wall or hut behind them are at the same depth.
- `scripts/build.py`: puts the photo, the depth map and all the text into the template and writes one self-contained `index.html`.

## Workflow

1. **Get the photo.** Ask for it, or offer to write an image prompt. If you write one:
   - Ask which model the user is using, or say which one you assumed.
   - Keep the prompt under 10,000 characters, negative prompt included.
   - Ask for vertical 9:16 for reels.
   - Pictures with strong depth melt best: a path, a road or a corridor going into the distance, things close to the lens at the bottom and sides, a dark background.
   - Faces and posters also work, but they look flatter without a real depth map.
2. **Get the depth map (optional but much better).** Make it yourself with `scripts/depth.py` (Depth Anything V2 base, ONNX, runs on CPU in about 30 s; setup lines are at the top of the script). Look at the result: near things should be white. Or the user makes it in any depth tool, for example Depth Anything V2/V3 (on Hugging Face, Magnific or ComfyUI) or Marigold. It must be the same picture at the same aspect ratio. Without one, the page guesses depth: the bottom of the picture is near and dark areas are far.
3. **Write the config** (`page.json`, every field optional). Defaults are in Telugu–English (Tenglish) written in Telugu script. Change the words for the topic, and keep them in Telugu script unless the user asks otherwise.
   ```json
   {
     "title": "…browser tab title…",
     "headline": "ఒక్క photo, అది <i>కరిగిపోతుంది</i>.",
     "subtitle": "…one or two lines…",
     "accent": "#8fffc4",
     "bg": "#050806",
     "labels": { "hint": "ఇక్కడ వేలు కదిలించండి" },
     "steps": [["1 · Photo", "…"], ["2 · Depth map", "…"]],
     "prompt": "…the image prompt, shown with a Copy button; empty hides the section…",
     "prompt_note": "Model · ratio · resolution",
     "footer": "…handle or credit…",
     "depth_white_is_near": null,
     "plate": 1.08,
     "plate_tint": 0.18,
     "plate_blur": 1.5
   }
   ```
   - `headline` may contain one `<i>…</i>`: that word is shown in the accent colour.
   - Pick `accent` to match the photo (green for a forest, amber for a fire scene, red for an action poster). It also tints the glowing points.
   - `steps: []` hides the "how it was made" section.
   - `depth_white_is_near`: `null` guesses from the map, `true`/`false` forces it. Depth Anything draws near = white. If the picture comes out inside out (sky in front), flip this.
   - Labels you can override: loading, hint, photo, depth, auto, reset, wind, points, note, steps_title, prompt_title, copy, copied, copy_fail, photo_loaded, depth_loaded, depth_flipped, no_webgl.
3b. **Protect figures (optional).** When people or deities are in the picture, ask whether they should melt or stay. For devotional scenes, keep them still by default: only the world around them blows away. Run `scripts/mask.py depth.png mask.png --box x0,y0,x1,y1 --feet Y` with a box around the figures and the line where their feet meet the ground (fractions of the picture). Overlay the mask on the photo in red and look at it. Tune until only the figures are covered, then pass `--mask mask.png` to the build. If the depth map shows the person at the same depth as what is behind them (a wall, a hut), use `scripts/segmask.py` with a box around the person instead.
4. **Build:**
   ```bash
   python3 scripts/build.py --photo photo.jpg --depth depth.png [--mask mask.png] --config page.json --out index.html
   ```
   Pillow shrinks the images to 1280 px and JPEG, which gives a page of about 0.3–1 MB. Without Pillow the files go in as they are.
5. **Check it** with Playwright: open it with Chromium using `--use-gl=swiftshader --enable-unsafe-swiftshader`, wait about 4 s while the auto walk runs, then take a screenshot. Look for points scattering, no black page and no console errors.
6. **Publish** it as an artifact (it starts private) and give the user the link. If you're asked for a file instead, send `index.html`.

## Making a reel from it

- Screen-record on a phone, in portrait. Drag one slow finger along the path or across the face. Turn the wind up to 1.5–2 for the hero shot.
- If the user wants a VO script, write it in Tenglish in Telugu script. Give the script first and ask for the VO audio before planning edits.
- Hook ideas: "ఈ photo ని touch చేస్తే కరిగిపోతుంది", or show the reveal first and explain the 4 steps after.
- When the content is about films, vary the example films across Telugu, Tamil, Hindi, Malayalam, Kannada and international cinema. Don't reuse the same few.

## Tuning (in template.html)

| What | Where | Effect |
|---|---|---|
| Point counts | `DENSE` (`[[270,480],[450,800],[720,1280]]`) | slider steps; the last one is heavy on phones |
| Depth range | `DN`, `DF`, `GAM` | near/far distance and how depth is spread |
| Gust size | `exp(-dot(d,d)/0.55)` in the vertex shader | bigger number = wider brush |
| Gust timing | `env(ag,0.15,0.9,1.8)` | rise, hold, settle in seconds |
| Lift | `vec3(0.0,0.45,0.0)` | how much points rise as they blow |
| Gust limit | `NB = 32` | gusts alive at once |

## Gotchas

- A photo has only one layer, so a point that flies away leaves a hole with nothing behind it. A copy of the photo sits behind the points, so the scene stays intact where particles lift off, with a light glow: `plate` = brightness (1.08), `plate_tint` = how much accent colour (0.18), `plate_blur` = softness in px (1.5). Keep the glow light: a strong glow washes out the scene and hides the flying particles.
- The photo's real proportions are used, so landscape posters work. Fit is "contain": the whole picture shows, with black bars if needed.
- A depth map with a different aspect ratio from the photo gets stretched. Make both from the same image.
- Only use photos the user has the right to use. For actors' stills and posters, a credit line in `footer` is a good idea.
