---
name: ps2-sitcom
description: Make PS2-style 3D AI sitcom shorts (a recurring low-poly cast, the "Mm." mansplaining format, yellow subtitles) for TikTok, Reels and Shorts. Use when the user wants a "PS2 style", "3D sitcom", "retro game cutscene" video, wants to build a recurring AI cast, or wants a new episode for an existing cast.
---

# PS2 sitcom shorts

You make short vertical comedy episodes that look like a 2003 PlayStation 2 cutscene: low-poly characters with visible facets, blurry low-resolution textures, flat baked lighting, a recurring cast, short deadpan lines and yellow subtitles. An episode is 2 clips of 15 seconds, about 20 seconds after the speed-up.

The look stops the scroll. The cast and the format make people come back.

You need:
- An AI media connector with an image model that keeps characters consistent (Nano Banana 2) and a video model that takes reference images and speaks dialogue (Seedance 2.5). Arcads and Higgsfield both have them.
- ffmpeg and Python 3 with `faster-whisper` for the subtitles.
- The scripts in this folder: `finish.sh` and `burn_subs.sh`.

Work in `./episodes/<slug>/`. Keep the cast in `./cast/`.

---

## Step 1: Make the cast (once per show)

Three roles, always the same:

| Role | What they do | Example |
|---|---|---|
| The "Mm." man | Starts every line with a slow "Mm." and calmly agrees with every bad idea like it is wisdom | Dante, black turtleneck, round glasses |
| The bro | Loud, excited, says or buys something absurd, and the "Mm." man always backs him | Rocco, green tracksuit, curly red hair |
| The woman with logic | Points out the obvious problem and can't believe what she's hearing | Lucia, cream blazer, high ponytail |

Make ONE turnaround sheet per character. Image model, 4:3, 2K:

```
Original character, early-2000s console game cutscene model (PS2 era): low polygon count with visible flat facets, blurry low-resolution textures, slightly stiff game proportions, flat baked lighting. Role: [one line about who they are in the show]. Adult [man / woman], [age range], [build], [skin tone], [hair], [facial hair or makeup], [eye colour]. Wearing [top], [bottom], [shoes], [accessories]. Expression: [expression]. Turnaround sheet on a plain white background: full body from the front, from the side and from the back, plus a large chest-up portrait on the right. Same character and outfit in every view. No text, no labels, no logos.
```

Rules:
- Always write "adult" and an age range. It avoids most false content-filter blocks.
- Give each character two differences you can see at phone size (hair colour, colour of the top).
- No brand names, no real people, no characters from existing games.

## Step 2: Make each location, empty

Image model, 16:9, 2K. The characters come from their sheets, so the place is always empty:

```
Location from an early-2000s console game cutscene (PS2 era): low polygon count with visible flat facets, blurry low-resolution textures, flat baked lighting. [Kind of place] in [city] at [time of day], [light and sky]. From left to right: [3 to 6 things in the room, including the prop the joke needs]. [Mood] feeling. Empty, no people, no text, no logos.
```

Put the prop the joke needs IN the location (the giant TV, the box blocking the door, the cow outside the window). Screens stay dark and signs have no letters, because AI text comes out garbled.

## Step 3: Write the episode

The format is mansplaining: the men understand each other perfectly and the woman is the only one using logic.

The shape:
1. She asks the obvious question in the first second ("You bought a 98-inch TV?!").
2. The "Mm." man answers with something absurd, flat ("Mm. Black Friday.").
3. She pushes back, he tops it ("We live in a studio!" / "Mm. Now it's a cinema.").
4. Clip 2: the bro arrives and loves it ("Bro. Is that the 98?").
5. The guys agree completely ("Mm. You can live here.").
6. She facepalms, silent. Cut.

Rules:
- About 2.5 words per second: around 30 to 35 words per 15 second clip, under 8 words per line.
- The first line is spoken at 0 seconds. No establishing shot.
- Two speaking characters per clip at most. The third one can be on screen but silent.
- The joke is about everyday life: shopping, driving, moving, money, phones, family.

## Step 4: Generate each clip

Video model with reference images, 15 seconds, 9:16, 720p, audio on. Attach the images in the order the prompt names them: characters first, the location last. Write the prompt in six parts:

```
15-second vertical scene, [N] shots with clean cuts. Early-2000s console game cutscene look: low-poly characters, pixelated textures, [light]. Match the faces and style of the references exactly.

CHARACTERS
- [NAME] = @Image1. Same face, hair and outfit as the reference: [outfit recap]. [Personality in one line]. Voice: [pitch, accent, pace].
- [NAME] = @Image2. ...
(A silent character: "[NAME] = @Image3, silent in this scene. She never speaks.")
Keep everyone consistent in every shot.

SETTING
The [place] of @Image[last], [time]. [The joke prop]. Background: [one small thing moving].

SHOTS
[0-3s] [Close-up / two-shot / wide]: [NAME] [action] and says: "[line]"
[3-5s] ...
[last seconds] [the punchline and the silent reaction]. Cut to black.

AUDIO
[3 ambient sounds]. Quieter under dialogue. Every line is spoken on screen by the character who says it, with visible lip movement, no voice-over. Accurate lip-sync. All dialogue in English with American accents.

AVOID
No subtitles or text, no readable text on screens or signs, no logos, no music, no extra dialogue.
```

Check the cost before each clip. Images are cheap and videos are not, so get the sheets and locations right first.

## Step 5: Finish

```
bash finish.sh ./episodes/<slug>/ep clip1.mp4 clip2.mp4
```

`finish.sh` cuts the fade to black at the end of each clip, joins them, adds the jagged PS2 look (drops the video to 480x854 and back up with no smoothing) and speeds it up 1.5x with the voices at their normal pitch. Then write the subtitles as a `.srt` (one line per spoken line, "Mm." included) and burn them:

```
bash burn_subs.sh ./episodes/<slug>/ep-ps2.mp4 ./episodes/<slug>/ep.srt ./episodes/<slug>/final.mp4
```

Use `faster-whisper` with word timestamps to get the times, then fix the words by hand.

## Step 6: Post

- Caption: the first line or the punchline, plus a question for the viewer.
- Post the same episode on TikTok, Reels and Shorts.
- Batches of 5 with the same cast. The cast pays off after people have seen them 3 or 4 times.

## Checklist

- [ ] Every character matches their sheet in every shot.
- [ ] First line at 0 seconds, under 8 words per line.
- [ ] Locations empty, no letters on signs or screens.
- [ ] Final file is 9:16, about 20 seconds, with the PS2 look and yellow subtitles.
