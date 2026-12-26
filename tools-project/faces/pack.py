"""One new person: Krea portrait, painted on the cast head, saved as a small picture and the moved points.
python tools-project/faces/pack.py list.tsv      lines of id|cast|who this is; made faces are skipped
python tools-project/faces/pack.py id cast "who this is" [seed]

Set FACE_LANDMARKER to MediaPipe's face_landmarker.task, and FACE_GUIDE to any front portrait (only its eyes and
mouth are used, to draw each cast head from the front once). Portraits and checks stay under .local/pack/."""
import os,sys,json,struct,subprocess,pathlib,cv2,numpy as np
sys.path.insert(0,'tools-project/faces'); import krea
if len(sys.argv)==2:
    for line in open(sys.argv[1],encoding='utf8'):
        row=line.strip().split('|')
        if len(row)==3 and not pathlib.Path('components/characters/faces/face-%s.webp'%row[0]).exists():
            done=subprocess.run([sys.executable,__file__,*row]); print('ok' if not done.returncode else 'FAIL',row[0],flush=True)
    raise SystemExit
who_id,cast,desc=sys.argv[1:4]; seed=int(sys.argv[4]) if len(sys.argv)>4 else 6
TASK=os.environ.get('FACE_LANDMARKER','face_landmarker.task')
P=pathlib.Path('components/characters/people'); W=pathlib.Path('.local/pack')/who_id; W.mkdir(parents=True,exist_ok=True)
def has(f):
    d=(P/f).read_bytes(); j=json.loads(d[20:20+struct.unpack('<I',d[12:16])[0]]); return any(n.get('name')==cast for n in j['nodes'])
src=next(f for f in ('people.glb','mum.glb','crowd.glb','clinic.glb') if has(f))
py=sys.executable
def run(*a): subprocess.run([py,*map(str,a)],check=True,capture_output=True)
run('tools-project/faces/own_head.py',P/src,W/'stock.glb',cast)
guide=pathlib.Path('.local/pack')/('guide-%s.png'%cast)
if not guide.exists():
    run('tools-project/faces/front.py',W/'stock.glb',W/'first.glb',cast,os.environ['FACE_GUIDE'],TASK)
    guide.write_bytes((W/'first.glb.stock.png').read_bytes())
if not (W/'portrait.png').exists(): krea.paint(guide,W/'portrait.png','Unretouched studio photograph of a good-looking person, attractive well-proportioned face, head and shoulders, facing the camera straight on, neutral closed mouth, eyes open and looking at the camera, no glasses, no hat, plain white background, wearing a plain shirt with a collar, flat even light, matte skin with visible pores. '+desc+', Hong Kong, 1980s.',.82,seed)
run('tools-project/faces/front.py',W/'stock.glb',W/'head.glb',cast,W/'portrait.png',TASK)
d=(W/'head.glb').read_bytes(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); b=d[28+n:]
def prim(part): return j['meshes'][next(x for x in j['nodes'] if x.get('name')==cast+part)['mesh']]['primitives'][0]
def positions(part):
    a=j['accessors'][prim(part)['attributes']['POSITION']]; v=j['bufferViews'][a['bufferView']]
    return np.frombuffer(b,np.float32,a['count']*3,v.get('byteOffset',0)+a.get('byteOffset',0))
out=pathlib.Path('components/characters/faces'); out.mkdir(exist_ok=True)
(out/('face-%s.bin'%who_id)).write_bytes(np.concatenate([positions(p) for p in ('Head','Eyes','Mouth')]).tobytes())
cv2.imwrite(str(out/('face-%s.webp'%who_id)),cv2.resize(cv2.imread(str(W/'head.glb.map.png')),(1024,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])
print(who_id,src,(out/('face-%s.webp'%who_id)).stat().st_size)
