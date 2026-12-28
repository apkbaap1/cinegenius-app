---
name: ai-look-remover
description: Colour grade AI-generated video or photos (Seedance, Kling, Veo, Sora, Wan, Runway, MiniMax) so they look like real camera footage - softer contrast, lifted blacks, calmer saturation, light softening and film grain - or match a clip's tones to a still from a real film. Use when the user asks to remove the AI look, make an AI clip look real, filmic or less plastic, grade AI footage, or match a clip to a film still or reference frame. Not for captions, cutting, upscaling, or fixing warped hands, faces or motion.
---

# AI Look Remover

`scripts/grade.py` does the work with ffmpeg. It needs Python 3 and ffmpeg, and nothing is uploaded. Paths below are relative to this skill's folder; give the user's files as absolute paths.

## Steps

1. **Get the clip**, and a film still if the user wants to match one. Only grade what the user asked to have graded, and never overwrite the source.
2. **Make a sheet** of the original beside the looks, and look at it:
   ```bash
   python3 scripts/grade.py sheet clip.mp4 sheet.png                       # all looks
   python3 scripts/grade.py sheet clip.mp4 sheet.png --ref still.jpg       # reference match
   python3 scripts/grade.py sheet clip.mp4 sheet.png --looks "Neutral real" --set sat=0.95 grain=3
   ```
3. **Show the sheet and recommend one look**, with the reason in a sentence. Wait for the user's pick, unless they already named a look or told you to choose.
4. **Export** with the same options:
   ```bash
   python3 scripts/grade.py export clip.mp4 clip_graded.mp4 --look "Neutral real" --set sat=0.95 grain=3
   ```
   Video comes out as H.264 with the sound kept. Run long clips in the background.
5. **Check frames of the export** before calling it done, then send the file. Say which look and settings were used.

`grade.py filter clip.mp4 --look ...` prints the ffmpeg `-vf` string for use elsewhere.

## Looks

| Look | Use for |
|---|---|
| Balanced | Default starting point |
| Subtle film | The clip is already close; lightest change |
| Neutral real | No colour tint; skin tones and products |
| Faded film | Strong fade, muted colour |
| Faded, more colour | The fade, but keeps bright costumes and sets |
| Deep blacks | Night and low-key scenes |

## Settings (`--set`)

| Key | Meaning | Range |
|---|---|---|
| exp | exposure, stops | -1.5 to 1.5 |
| con, gam | contrast, gamma | 0.7-1.2, 0.85-1.2 |
| blk, wht | black lift, white level | 0-0.12, 0.85-1 |
| s | S-curve | -0.04 to 0.06 |
| sat | saturation | 0.5-1.3 |
| shR shG shB, miR miG miB, hiR | shadow, mid, highlight colour | -0.08 to 0.08 |
| blur, grain | soften, film grain | 0-1.5, 0-16 |

## Reference matching

- Pick a still with the same kind of light as the shot: day exterior with day exterior, tube-lit interior with tube-lit interior. A dark still makes a bright scene gloomy.
- With `--ref`, no look is added on top unless you name one. Lower `--strength` (try 0.6) if the match is too heavy.
- The match also sets saturation. If a signature colour washes out, raise `sat`.
- Black bars on the still are ignored.

## Limits: tell the user when they apply

- It changes colour, softness and grain only. Warped hands, face drift, flicker and odd motion need a new generation.
- One grade covers the whole file. For an edit with several shots, grade each shot before joining them.
- Grade before adding captions or graphics, or they get softened and grained too.
- If the clip is already soft, use `--set blur=0`.
- HDR clips are refused: convert to SDR first.

## Credit

Presets, filter chain and matching method come from [promptmastery/ai-look-remover](https://github.com/promptmastery/ai-look-remover) (MIT, see `LICENSE`), ported here from its browser app to a command-line script. Saturation differs: it runs in RGB, because ffmpeg's `eq=saturation` tints whites green.
