#!/usr/bin/env python3
"""Protect mask for people by person segmentation (use when depth cannot separate a figure from what is behind it).
Model: curl -L -o human.onnx https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2net_human_seg.onnx
Usage: python3 segmask.py human.onnx photo.jpg mask.png x0,y0,x1,y1   (box around the person, fractions)
"""
import sys, numpy as np, onnxruntime as ort
from PIL import Image, ImageFilter
model, src, out = sys.argv[1:4]; box = [float(v) for v in sys.argv[4].split(',')]
im = Image.open(src).convert('RGB'); W, H = im.size
X0, Y0, X1, Y1 = int(box[0]*W), int(box[1]*H), int(box[2]*W), int(box[3]*H)
crop = im.crop((X0, Y0, X1, Y1))
x = np.asarray(crop.resize((320, 320), Image.LANCZOS), np.float32) / 255
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
s = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
p = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]
p = (p - p.min()) / (p.max() - p.min() + 1e-6)
m = Image.fromarray((p * 255).astype(np.uint8)).resize(crop.size, Image.BILINEAR)
full = Image.new('L', (W, H), 0); full.paste(m, (X0, Y0))
full = full.point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2))
full.save(out); print('ok')
