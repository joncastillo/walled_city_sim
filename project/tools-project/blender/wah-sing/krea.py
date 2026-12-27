# python krea.py jobs.json outdir  -- text-to-image on the local ComfyUI (127.0.0.1:8188)
import json, sys, time, urllib.request, urllib.parse, os
BASE = 'http://127.0.0.1:8188'
def n(kind, **i): return {'class_type': kind, 'inputs': i}
def run(job, out):
    w, h = job.get('size', [1024, 1024])
    g = {'1': n('UNETLoader', unet_name='krea2_turbo_int8_convrot.safetensors', weight_dtype='default'),
         '2': n('CLIPLoader', clip_name='qwen3vl_4b_fp8_scaled.safetensors', type='krea2', device='default'),
         '3': n('VAELoader', vae_name='qwen_image_vae.safetensors'),
         '4': n('CLIPTextEncode', text=job['prompt'], clip=['2', 0]),
         '5': n('ConditioningZeroOut', conditioning=['4', 0]),
         '6': n('EmptySD3LatentImage', width=w, height=h, batch_size=1),
         '7': n('KSampler', model=['1', 0], seed=job['seed'], steps=12, cfg=1, sampler_name='euler', scheduler='simple', positive=['4', 0], negative=['5', 0], latent_image=['6', 0], denoise=1),
         '8': n('VAEDecodeTiled', samples=['7', 0], vae=['3', 0], tile_size=512, overlap=64, temporal_size=64, temporal_overlap=8),
         '9': n('SaveImage', images=['8', 0], filename_prefix='wahsing-' + job['name'])}
    r = json.load(urllib.request.urlopen(urllib.request.Request(BASE + '/prompt', json.dumps({'prompt': g}).encode(), {'Content-Type': 'application/json'})))
    pid = r['prompt_id']
    for _ in range(600):
        time.sleep(2)
        h_ = json.load(urllib.request.urlopen(BASE + '/history/' + pid))
        if pid in h_:
            e = h_[pid]
            if e.get('status', {}).get('status_str') == 'error': raise SystemExit('ComfyUI error: ' + json.dumps(e['status'])[:1500])
            im = e['outputs']['9']['images'][0]
            data = urllib.request.urlopen(BASE + '/view?' + urllib.parse.urlencode(im)).read()
            open(os.path.join(out, job['name'] + '.png'), 'wb').write(data)
            print(job['name'], 'ok', flush=True); return
    raise SystemExit('timeout ' + job['name'])
jobs = json.load(open(sys.argv[1], encoding='utf-8')); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
for j in jobs: run(j, out)
