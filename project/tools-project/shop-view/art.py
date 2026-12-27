"""Redraw shop graphics with Krea img2img on the local ComfyUI, from crops of private reference photos.
python tools-project/shop-view/art.py <references folder> [names]
Crops and every attempt stay in .local/shop-art. Only the chosen artwork is copied into the game (see --keep).
python tools-project/shop-view/art.py --keep name=seed ..."""
import io, json, sys, time, uuid, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '.local' / 'shop-art'
ART = ROOT / 'world/kowloon/studies/shops/art'
BASE = 'http://127.0.0.1:8188'
JOBS = json.loads(Path(__file__).with_name('art-jobs.json').read_text(encoding='utf-8'))


def post(path, data, kind):
    request = urllib.request.Request(BASE + path, data, {'Content-Type': kind})
    return json.loads(urllib.request.urlopen(request).read())


def compose(job):
    """Exact lettering set in a system font at the positions seen in the photo, for Krea to paint over."""
    plan = job['layout']
    image = Image.new('RGB', tuple(job['size']), plan['ground'])
    draw = ImageDraw.Draw(image)
    for item in plan['items']:
        if item[0] == 'poly':
            draw.polygon([tuple(p) for p in item[1]], fill=item[2])
            continue
        if item[0] == 'rect':
            draw.rectangle(item[1], fill=item[2])
            continue
        text, x, y, size, colour = item[:5]
        font = ImageFont.truetype('C:/Windows/Fonts/' + (item[5] if len(item) > 5 else 'msjhbd.ttc'), size)
        draw.text((x, y), text, font=font, fill=colour, anchor='mm')
    return image


def stamp(image, items):
    """Set lettering Krea could not spell, over the redraw."""
    draw = ImageDraw.Draw(image)
    for item in items:
        if item[0] == 'patch':
            draw.rectangle(item[1], fill=image.getpixel((item[1][0], item[1][1])))
            continue
        text, x, y, size, colour = item
        draw.text((x, y), text, font=ImageFont.truetype('C:/Windows/Fonts/msjhbd.ttc', size), fill=colour, anchor='mm')


def lift(refs, job):
    """Take brush lettering shapes straight from the photo and repaint them in flat colour."""
    how = job['lift']
    photo = Image.open(Path(refs) / job['photo'] / 'original.jpg').convert('RGB')
    size = tuple(job['size'])
    tl, tr, br, bl = how['quad']
    flat = photo.transform(size, Image.QUAD, [*tl, *bl, *br, *tr], Image.BICUBIC).filter(ImageFilter.GaussianBlur(how['blur']))
    red, green, _ = flat.split()
    ratio = Image.new('L', size)
    ratio.putdata([min(255, 255 * g // max(1, r)) for r, g in zip(red.tobytes(), green.tobytes())])
    # A lamp tints the wall, so compare each pixel with the wall around it.
    wall = ratio.filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(24))
    mask = Image.new('L', size)
    mask.putdata([255 if r > 40 and p < how['cut'] * max(1, w) else 0
                  for r, p, w in zip(red.tobytes(), ratio.tobytes(), wall.tobytes())])
    mask = mask.filter(ImageFilter.MedianFilter(how['median']))
    draw = ImageDraw.Draw(mask)
    for box in how.get('clear', []):
        draw.rectangle(box, fill=0)
    image = Image.new('RGB', size, how['ground'])
    if 'edge' in how:
        image.paste(Image.new('RGB', size, how['edge']), mask=mask.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(.8)))
    image.paste(Image.new('RGB', size, how['paint']), mask=mask.filter(ImageFilter.GaussianBlur(.8)))
    return image


def specks(mask, least):
    """Drop blobs smaller than a stroke."""
    width, height = mask.size
    pixels = bytearray(mask.tobytes())
    seen = bytearray(len(pixels))
    for start, value in enumerate(pixels):
        if not value or seen[start]:
            continue
        blob, todo = [], [start]
        seen[start] = 1
        while todo:
            at = todo.pop()
            blob.append(at)
            for near in (at - 1, at + 1, at - width, at + width):
                if 0 <= near < len(pixels) and pixels[near] and not seen[near]:
                    seen[near] = 1
                    todo.append(near)
        if len(blob) < least:
            for at in blob:
                pixels[at] = 0
    return Image.frombytes('L', mask.size, bytes(pixels))


def outline(refs, job):
    """The door post: pale brush outlines round red characters on black lacquer."""
    how = job['outline']
    photo = Image.open(Path(refs) / job['photo'] / 'original.jpg').convert('RGB')
    size = tuple(job['size'])
    tl, tr, br, bl = how['quad']
    flat = photo.transform(size, Image.QUAD, [*tl, *bl, *br, *tr], Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
    grey = flat.convert('L')
    base = grey.filter(ImageFilter.GaussianBlur(10))
    edge = Image.frombytes('L', size, bytes(255 if (a - b) * 12 + 40 > 90 else 0 for a, b in zip(grey.tobytes(), base.tobytes())))
    red, green, _ = flat.split()
    fill = Image.frombytes('L', size, bytes(255 if r > 16 and g < r * .8 and r - g > 6 else 0 for r, g in zip(red.tobytes(), green.tobytes())))
    image = Image.new('RGB', size, '#17191a')
    for mask, colour in ((specks(fill.filter(ImageFilter.MedianFilter(5)), 250), '#7e1a1c'), (specks(edge.filter(ImageFilter.MedianFilter(3)), 120), '#9b998c')):
        image.paste(Image.new('RGB', size, colour), mask=mask.filter(ImageFilter.GaussianBlur(.8)))
    return image


def ink(refs, job):
    """Black brush lettering on a pale board: keep the stroke shapes only and repaint them and the board."""
    how = job['ink']
    photo = Image.open(Path(refs) / job['photo'] / 'original.jpg').convert('L')
    size = tuple(job['size'])
    flat = photo.crop(how['box']).resize(size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(how['blur']))
    wall = flat.filter(ImageFilter.MaxFilter(61)).filter(ImageFilter.GaussianBlur(30))
    mask = Image.frombytes('L', size, bytes(255 if p < how['cut'] * w else 0 for p, w in zip(flat.tobytes(), wall.tobytes())))
    mask = specks(mask.filter(ImageFilter.MedianFilter(5)), how.get('least', 400))
    draw = ImageDraw.Draw(mask)
    for box in how.get('clear', []):
        draw.rectangle(box, fill=0)
    image = Image.new('RGB', size, how['ground'])
    image.paste(Image.new('RGB', size, how['paint']), mask=mask.filter(ImageFilter.GaussianBlur(1)))
    return image


def crop(refs, job):
    if 'ink' in job:
        return ink(refs, job)
    if 'outline' in job:
        return outline(refs, job)
    if 'lift' in job:
        return lift(refs, job)
    if 'layout' in job:
        return compose(job)
    image = Image.open(Path(refs) / job['photo'] / 'original.jpg').convert('RGB')
    size = tuple(job['size'])
    if 'quad' in job:
        tl, tr, br, bl = job['quad']
        return image.transform(size, Image.QUAD, [*tl, *bl, *br, *tr], Image.BICUBIC)
    return image.crop(job['box']).resize(size, Image.LANCZOS)


def upload(image, name):
    buffer = io.BytesIO()
    image.save(buffer, 'PNG')
    edge = uuid.uuid4().hex
    head = f'--{edge}\r\nContent-Disposition: form-data; name="image"; filename="{name}.png"\r\nContent-Type: image/png\r\n\r\n'
    body = head.encode() + buffer.getvalue() + f'\r\n--{edge}--\r\n'.encode()
    return post('/upload/image', body, 'multipart/form-data; boundary=' + edge)['name']


def queue(job, name, source, seed):
    n = lambda kind, **inputs: {'class_type': kind, 'inputs': inputs}
    graph = {
        '1': n('UNETLoader', unet_name='krea2_turbo_int8_convrot.safetensors', weight_dtype='default'),
        '2': n('CLIPLoader', clip_name='qwen3vl_4b_fp8_scaled.safetensors', type='krea2', device='default'),
        '3': n('VAELoader', vae_name='qwen_image_vae.safetensors'),
        '4': n('CLIPTextEncode', text=job['prompt'], clip=['2', 0]),
        '5': n('ConditioningZeroOut', conditioning=['4', 0]),
        '10': n('LoadImage', image=source),
        '6': n('VAEEncode', pixels=['10', 0], vae=['3', 0]),
        '7': n('KSampler', model=['1', 0], seed=seed, steps=12, cfg=1, sampler_name='euler', scheduler='simple',
               positive=['4', 0], negative=['5', 0], latent_image=['6', 0], denoise=job['strength']),
        '8': n('VAEDecodeTiled', samples=['7', 0], vae=['3', 0], tile_size=512, overlap=64, temporal_size=64, temporal_overlap=8),
        '9': n('SaveImage', images=['8', 0], filename_prefix=f'shops-{name}-{seed}'),
    }
    return post('/prompt', json.dumps({'prompt': graph}).encode(), 'application/json')['prompt_id']


def fetch(prompt):
    for _ in range(600):
        time.sleep(1)
        history = json.loads(urllib.request.urlopen(f'{BASE}/history/{prompt}').read())
        if prompt in history:
            entry = history[prompt]
            if entry.get('status', {}).get('status_str') == 'error':
                raise SystemExit('ComfyUI error: ' + json.dumps(entry['status'])[:1500])
            found = entry['outputs']['9']['images'][0]
            return urllib.request.urlopen(f'{BASE}/view?{urllib.parse.urlencode(found)}').read()
    raise SystemExit('timeout')


def main():
    args = sys.argv[1:]
    if args and args[0] == '--keep':
        ART.mkdir(parents=True, exist_ok=True)
        for pick in args[1:]:
            name, seed = pick.split('=')
            image = Image.open(WORK / f'{name}-{seed}.png').convert('RGB')
            stamp(image, JOBS[name].get('stamp', []))
            image.thumbnail((768, 768))
            image.save(ART / f'{name}.webp', quality=88)
        return
    refs, names = args[0], args[1:] or list(JOBS)
    WORK.mkdir(parents=True, exist_ok=True)
    for name in names:
        job = JOBS[name]
        image = crop(refs, job)
        image.save(WORK / f'{name}-source.png')
        if not job['strength']:
            image.save(WORK / f'{name}-0.png')
            continue
        source = upload(image, 'shops-' + name)
        for seed in job.get('seeds', [3]):
            (WORK / f'{name}-{seed}.png').write_bytes(fetch(queue(job, name, source, seed)))
            print(name, seed, flush=True)


main()
