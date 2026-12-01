"""Encode frames + mix audio for the architecture-studio reel.
Voices and SFX from the cue sheet; a soft music bed under everything, ducked by the voices.
usage: python3 mix.py <framesDir> <out.mp4>"""
import json, os, re, subprocess, sys

frames, out = sys.argv[1], sys.argv[2]
AUD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio')
cues = json.load(open(os.path.join(frames, 'cues.json')))
n = len([f for f in os.listdir(frames) if f.endswith('.jpg')])
DUR = n / 30

inputs, filters, sfx, voice = [], [], [], []
for i, c in enumerate(cues):
    inputs += ['-i', os.path.join(AUD, c['file'])]
    ms = int(round(c['at'] * 1000))
    lab = f'a{i}'
    filters.append(f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={c['gain']},adelay={ms}|{ms}[{lab}]")
    (sfx if c['file'].startswith('sfx_') else voice).append(f'[{lab}]')

m = len(cues)
inputs += ['-i', os.path.join(AUD, 'music_bed.wav')]
filters.append(f"{''.join(voice)}amix=inputs={len(voice)}:normalize=0:dropout_transition=0,asplit=2[vo][key]")
filters.append(f"{''.join(sfx)}amix=inputs={len(sfx)}:normalize=0:dropout_transition=0[sfx]")
filters.append(f"[{m}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{DUR:.3f},volume=0.45,afade=t=in:d=1.2,afade=t=out:st={DUR - 2.0:.3f}:d=2.0[mus]")
filters.append("[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[duck]")
filters.append(f"[vo][sfx][duck]amix=inputs=3:normalize=0,apad,atrim=0:{DUR:.3f},alimiter=limit=0.95,loudnorm=I=-14:TP=-1.0:LRA=11[aout]")

# frames are input 0, so every audio input index shifts by one
fc = ';'.join(re.sub(r'\[(\d+):a\]', lambda mm: f'[{int(mm.group(1)) + 1}:a]', f) for f in filters)
cmd = ['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', os.path.join(frames, 'f%05d.jpg')] + inputs + [
    '-filter_complex', fc, '-map', '0:v', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-shortest', out]
subprocess.run(cmd, check=True)
print('wrote', out, round(DUR, 2), 's')
