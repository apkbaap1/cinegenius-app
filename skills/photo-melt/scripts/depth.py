#!/usr/bin/env python3
"""Make a depth map (white = near) with Depth Anything V2 (ONNX, CPU).
Setup: pip install onnxruntime pillow numpy
Model: curl -L -o da2.onnx https://huggingface.co/onnx-community/depth-anything-v2-base/resolve/main/onnx/model.onnx
Usage: python3 depth.py da2.onnx photo.jpg depth.png
"""
import sys, numpy as np, onnxruntime as ort
from PIL import Image
model, src, out = sys.argv[1:4]
im = Image.open(src).convert('RGB'); W, H = im.size
h = 784; w = int(round(h * W / H / 14)) * 14
x = np.asarray(im.resize((w, h), Image.BICUBIC), dtype=np.float32) / 255
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
s = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
d = s.run(None, {s.get_inputs()[0].name: x})[0].squeeze()
d = (d - d.min()) / (d.max() - d.min())  # 1 = near (white)
Image.fromarray((d * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC).save(out)
print('ok', d.shape)
