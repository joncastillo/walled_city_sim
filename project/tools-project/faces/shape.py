# Shape a mesh from one picture with Hunyuan3D 2.1 in ComfyUI: python shape.py picture.png out-prefix [seed]
import json, sys, time
from pathlib import Path
sys.path.insert(0, 'tools-project/textures')
import h3
base = 'http://127.0.0.1:8188'
name = h3.upload(base, Path(sys.argv[1]))
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
g = {
    '1': ('ImageOnlyCheckpointLoader', {'ckpt_name': 'hunyuan_3d_v2.1.safetensors'}),
    '2': ('LoadImage', {'image': name}),
    '3': ('CLIPVisionEncode', {'clip_vision': ['1', 1], 'image': ['2', 0], 'crop': 'center'}),
    '4': ('Hunyuan3Dv2Conditioning', {'clip_vision_output': ['3', 0]}),
    '5': ('ModelSamplingAuraFlow', {'model': ['1', 0], 'shift': 1}),
    '6': ('EmptyLatentHunyuan3Dv2', {'resolution': 4096, 'batch_size': 1}),
    '7': ('KSampler', {'model': ['5', 0], 'positive': ['4', 0], 'negative': ['4', 1], 'latent_image': ['6', 0], 'seed': seed, 'steps': 40, 'cfg': 5, 'sampler_name': 'euler', 'scheduler': 'normal', 'denoise': 1}),
    '8': ('VAEDecodeHunyuan3D', {'samples': ['7', 0], 'vae': ['1', 2], 'num_chunks': 8000, 'octree_resolution': 384}),
    '9': ('VoxelToMesh', {'voxel': ['8', 0], 'algorithm': 'surface net', 'threshold': .6}),
    '10': ('SaveGLB', {'mesh': ['9', 0], 'filename_prefix': 'faces/' + sys.argv[2]}),
}
body = json.dumps({'prompt': {k: {'class_type': c, 'inputs': i} for k, (c, i) in g.items()}}).encode()
try:
    job = json.loads(h3.call(base + '/prompt', body))['prompt_id']
except Exception as e:
    raise SystemExit(getattr(e, 'read', lambda: str(e))()[:1500])
while True:
    entry = json.loads(h3.call(base + '/history/' + job)).get(job)
    if entry:
        print(entry['status']['status_str'], json.dumps(entry['outputs'])[:600] if entry['status']['completed'] else json.dumps(entry['status'])[-1500:])
        break
    time.sleep(3)
