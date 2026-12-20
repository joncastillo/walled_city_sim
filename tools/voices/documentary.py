"""Record the narration with Fish Audio's free model. Needs APIKEY_FISH_AUDIO and ffmpeg.
Run from the repository root: python tools/voices/documentary.py [id ...]. Only changed lines are recorded."""
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

NARRATOR = 'd57b7881425a4ef492c7ff08bf99ace3'  # public library voice; the original speaker is unverified
MODELS = ['s3-pro-free', 's2.1-pro-free']
home = Path('game/documentary')
work = Path('.local/tmp/narration')
work.mkdir(parents=True, exist_ok=True)
(home / 'voices').mkdir(exist_ok=True)


def speak(text):
    body = json.dumps({'text': text, 'reference_id': NARRATOR, 'format': 'mp3', 'normalize': True}).encode()
    for attempt in range(8):
        model = MODELS[attempt % 2]
        request = urllib.request.Request('https://api.fish.audio/v1/tts', body, {
            'Authorization': 'Bearer ' + os.environ['APIKEY_FISH_AUDIO'], 'Content-Type': 'application/json',
            'model': model})
        try:
            with urllib.request.urlopen(request, timeout=180) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            print(model, 'refused', error.code, error.read()[:160], flush=True)
            if error.code in (401, 402, 403):
                raise
        except OSError as error:
            print(model, error, flush=True)
        time.sleep(5 * (attempt + 1))


def record(job, folder=home):
    name, prompt = job
    out, stamp = folder / 'voices' / (name + '.mp3'), work / (name + '.sha256')
    digest = hashlib.sha256((NARRATOR + prompt).encode()).hexdigest()
    if out.exists() and stamp.exists() and stamp.read_text() == digest:
        return
    sound = speak(prompt)
    if not sound:
        print('FAILED', name, flush=True)
        return
    raw = work / (name + '.raw.mp3')
    raw.write_bytes(sound)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                    '-ar', '44100', '-b:a', '56k', str(out)], check=True)
    raw.unlink()
    stamp.write_text(digest)
    print('recorded', name, flush=True)


jobs = []
for path in sorted((home / 'lines').glob('*.json')):
    for entry in json.loads(path.read_text(encoding='utf-8')):
        if sys.argv[1:] and entry['id'] not in sys.argv[1:]:
            continue
        for i, line in enumerate(entry['lines']):
            for code in ('en', 'yue', 'tl'):
                if line.get(code):
                    jobs.append((f"{entry['id']}-{i}-{code}", f"[{line.get('expression') or 'calm documentary narrator'}] {line[code]}"))
# The reference-photo captions are read by the same narrator, into their own folder.
photos = Path('game/location-photos')
captions = [(f"{entry['with']}-0-en", '[calm documentary narrator] ' + entry['lines'][0]['en'])
            for entry in json.loads((photos / 'lines.json').read_text(encoding='utf-8'))
            if not sys.argv[1:] or entry['with'] in sys.argv[1:]]
print(len(jobs) + len(captions), 'lines', flush=True)
with ThreadPoolExecutor(3) as pool:
    list(pool.map(record, jobs))
    list(pool.map(lambda job: record(job, photos), captions))
