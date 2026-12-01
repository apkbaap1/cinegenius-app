# Architecture-studio reel: "17 free tools తో మీ Claude ని full architecture studio గా మార్చొచ్చు"

A ~68-second 9:16 reel for @ashokkumar.ai, aimed at architects. Ashok's clay avatar and the Claude
emoji sit in a clay architect's studio; Claude walks through the "departments" while code-drawn
illustrations of each tool play on the wall screen. No generated video: every frame is drawn by code.

- `scene.ts`: the studio as a Cel Stand scene. The 12 voice lines (Ashok + Claude) drive the lip-sync; the cels are reused from `../celstand-reel/assets/`.
- `reel.html`, `reel.ts`: the studio building itself (hook), the wall-screen demos, Telugu captions. `window.__seek(t)` draws frame `t`.
- `assets/`: studio layers (wall, screen, lamps, plant & shelf, drafting desk) painted in code in the clay style, plus `audio/` (voice lines split from the two VOs, SFX, music bed).
- `tools/record.cjs` + `tools/mix.py`: frame capture (Playwright) and FFmpeg encode + mix (music ducks under the voices).

The demos are **illustrations** of what each tool does (labelled on screen), not the tools' real interfaces.
Tools named in the VO (from the source post, not independently verified here): OpenHouse 3D, SpatialLM, Roomsmith,
ArchLang, Blender / SketchUp / AutoCAD / FreeCAD MCPs, BIMwright, IFC-Lite, BlenderGIS, Ladybug.

```bash
npx vite --port 5173
node films/architect-reel/tools/record.cjs /tmp/frames_arch
python3 films/architect-reel/tools/mix.py /tmp/frames_arch architect-reel.mp4
```
