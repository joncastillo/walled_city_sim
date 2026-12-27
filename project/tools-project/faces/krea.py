"""Paint a face picture with Krea 2 (img2img) on the local ComfyUI. This is the only way faces are painted.
python tools-project/faces/krea.py in.png out.png "description" [--strength 0.35] [--seed 6]
in.png is a guide view, a flat head map or a photo crop. Low strength keeps every feature where it is."""
import argparse
import io
import json
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

from PIL import Image

BASE = 'http://127.0.0.1:8188'


def node(kind, **inputs):
    return {'class_type': kind, 'inputs': inputs}


def post(path, data, kind):
    request = urllib.request.Request(BASE + path, data, {'Content-Type': kind})
    return json.load(urllib.request.urlopen(request))


def upload(picture):
    name, edge = 'face-%s.png' % uuid.uuid4().hex, uuid.uuid4().hex
    data = io.BytesIO()
    picture.save(data, 'PNG')
    head = '--%s\r\nContent-Disposition: form-data; name="image"; filename="%s"\r\nContent-Type: image/png\r\n\r\n' % (edge, name)
    post('/upload/image', head.encode() + data.getvalue() + ('\r\n--%s--\r\n' % edge).encode(), 'multipart/form-data; boundary=' + edge)
    return name


def paint(source, out, prompt, strength=0.35, seed=6):
    picture = Image.open(source).convert('RGBA')
    white = Image.new('RGBA', picture.size, (255, 255, 255, 255))
    white.alpha_composite(picture)
    size = picture.size
    work = white.convert('RGB').resize((round(size[0] / 16) * 16, round(size[1] / 16) * 16), Image.LANCZOS)
    graph = {
        '1': node('UNETLoader', unet_name='krea2_turbo_int8_convrot.safetensors', weight_dtype='default'),
        '2': node('CLIPLoader', clip_name='qwen3vl_4b_fp8_scaled.safetensors', type='krea2', device='default'),
        '3': node('VAELoader', vae_name='qwen_image_vae.safetensors'),
        '4': node('CLIPTextEncode', text=prompt, clip=['2', 0]),
        '5': node('ConditioningZeroOut', conditioning=['4', 0]),
        '10': node('LoadImage', image=upload(work)),
        '6': node('VAEEncode', pixels=['10', 0], vae=['3', 0]),
        '7': node('KSampler', model=['1', 0], seed=seed, steps=12, cfg=1, sampler_name='euler', scheduler='simple',
                  positive=['4', 0], negative=['5', 0], latent_image=['6', 0], denoise=strength),
        '8': node('VAEDecodeTiled', samples=['7', 0], vae=['3', 0], tile_size=512, overlap=64, temporal_size=64,
                  temporal_overlap=8),
        '9': node('SaveImage', images=['8', 0], filename_prefix='faces/krea'),
    }
    job = post('/prompt', json.dumps({'prompt': graph}).encode(), 'application/json')['prompt_id']
    for _ in range(600):
        time.sleep(2)
        history = json.load(urllib.request.urlopen(BASE + '/history/' + job))
        if job not in history:
            continue
        outputs = history[job].get('outputs', {})
        if '9' not in outputs:
            raise SystemExit('ComfyUI failed: ' + json.dumps(history[job].get('status'))[:1500])
        data = urllib.request.urlopen(BASE + '/view?' + urllib.parse.urlencode(outputs['9']['images'][0])).read()
        Image.open(io.BytesIO(data)).convert('RGB').resize(size, Image.LANCZOS).save(out)
        return
    raise SystemExit('ComfyUI did not finish')


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('source', type=Path)
    args.add_argument('out', type=Path)
    args.add_argument('prompt')
    args.add_argument('--strength', type=float, default=0.35)
    args.add_argument('--seed', type=int, default=6)
    a = args.parse_args()
    paint(a.source, a.out, a.prompt, a.strength, a.seed)
    print(a.out)
