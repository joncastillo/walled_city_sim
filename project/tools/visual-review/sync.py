"""Read the scene database and save a private review snapshot. Never expose the login."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import sys
import time
from PIL import Image, ImageOps
from progress import build, save, FOLDER
import shared

HOST = Path(__file__).resolve().parents[2]
WORKFLOW = HOST / "tools/workflow"
sys.path.insert(0, str(WORKFLOW if WORKFLOW.is_dir() else HOST.parent / "tools/workflow"))
import service

SQL = """
select revision from scene_revision;
select c.id,p.scene,c.description,c.status,c.asset,p.asset,c.candidate,c.tries,c.best,
 exists(select 1 from discovered_tasks d join tasks t on t.id=d.task
 where d.target=c.id and d.kind='cutout' and lower(t.status)='working')
 from cutouts c join photos p on p.id=c.photo order by p.scene,c.id;
select cutout,render,score,created,kind from scores where cutout is not null order by created,rowid;
select cutout,render,created from captures order by created,rowid;
select id,hash,path from assets where status='ready';
select id,asset,metadata from library where id like 'library/city-1993/%' and asset is not null order by id
"""


def picture(asset):
    key, digest, source = asset
    if not digest:
        return key, None
    service.file_path(digest)  # Validate before using this string as a file name.
    src = 'cloud/' + digest + '.jpg'
    thumb = 'small/' + digest + '.jpg'
    try:
        if not (FOLDER / src).exists() or not (FOLDER / thumb).exists():
            local = Path(source.replace('\\','/')).resolve()
            data = b''
            if local.is_relative_to(Path.cwd()) and local.is_file():
                data = local.read_bytes()
            if sha256(data).hexdigest() != digest:
                data = service.download(digest)
            with Image.open(BytesIO(data)) as im:
                im = ImageOps.exif_transpose(im).convert('RGB')
                for file, edge in [(src,1920), (thumb,390)]:
                    im.thumbnail((edge,edge))
                    tmp = (FOLDER / file).with_suffix('.tmp')
                    im.save(tmp,'JPEG',quality=91)
                    tmp.replace(FOLDER / file)
        return key, dict(src=src,thumb=thumb)
    except (ValueError, OSError):
        return key, None


def sync(previous):
    import json
    if previous is not None and service.query('select revision from scene_revision')[0]['rows'][0][0] == previous:
        return previous, 0
    rev, cutouts, scores, captures, assets, library = [r['rows'] for r in service.query(SQL)]
    needed = {a for c in cutouts for a in c[4:7]} | {s[1] for s in scores+captures+library}
    by_hash = {h:(a,h,p) for a,h,p in assets if a in needed and h}
    with ThreadPoolExecutor(max_workers=5) as pool:
        loaded = dict(pool.map(picture, by_hash.values()))
    images = {a:loaded[by_hash[h][0]] for a,h,p in assets if h in by_hash}
    rows = []
    for key,scene,title,state,orig,ref,candidate,tries,best,working in cutouts:
        status = 'Done' if state=='processed' else 'Processing' if working or candidate else 'Pending'
        shots = []
        if images.get(orig):
            shots.append(dict(**images[orig],view='Source cutout',stage='Original'))
        history = [(stamp,asset,score,kind) for cid,asset,score,stamp,kind in scores if cid==key]
        seen = {asset for _,asset,_,_ in history}
        history.extend((stamp,a,None,'capture') for cid,a,stamp in captures if cid==key and a not in seen)
        if candidate and candidate not in seen and not any(h[1]==candidate for h in history):
            history.append(('',candidate,None,'candidate'))
        for i,(stamp,asset,score,kind) in enumerate(sorted(history,key=lambda h:h[0] or 'z'),1):
            shots.append(dict(**(images.get(asset) or {}),stage='Pass '+str(i), view=kind.capitalize(),
                              score=round(score,2) if score is not None else None, max=100, timestamp=stamp))
        refs = [dict(**images[ref],stage='Source photograph')] if images.get(ref) else []
        rows.append(dict(key='db-'+key,title=title,group=scene,cloud=status,objects=[],shots=shots,refs=refs,
                         note=f'{key} / {state} / {tries} attempts. Times show when the database recorded each result.'))
    for key,asset,raw in library:
        meta = json.loads(raw)
        view = 'Page '+str(meta['page'])
        refs = [dict(**images[asset],stage=meta['credit'])] if images.get(asset) else []
        rows.append(dict(key='db-'+key,title=view+' / '+meta['title'],group='City of Darkness (1993)',
                         book='Done',objects=[],shots=[],refs=refs,
                         note=meta['credit']+' / '+meta['kind']+' / '+key))
    save(FOLDER/'cloud.json',rows)
    missing = sum(1 for v in loaded.values() if not v)
    print(len(rows),'objects and references,',len(loaded),'images,',missing,'unavailable',flush=True)
    return rev[0][0], missing


if __name__=='__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--watch', action='store_true')
    args.add_argument('--host', action='store_true', help='Build the whole page from shared records')
    options = args.parse_args()
    watch = options.watch
    events = None
    for directory in ['cloud','small']:
        (FOLDER/directory).mkdir(parents=True,exist_ok=True)
    revision = None
    while True:
        try:
            if options.host:
                current = shared.fetch(FOLDER)
                if current != events:
                    save(FOLDER/'attempts.json',current)
                    build(FOLDER)
                    events = current
            revision, missing = sync(revision)
            save(FOLDER/'sync.json',dict(revision=revision,missing=missing,checked=datetime.now(timezone.utc).isoformat()))
            if missing:
                revision = None
        except Exception as exc:
            if not watch:
                raise
            print('Sync failed, retrying',type(exc).__name__,flush=True)
        if not watch:
            break
        time.sleep(30)
