"""Record the Tagalog narration with ElevenLabs v4 and the clone of Mei's voice. Needs APIKEY_ELEVENLABS and ffmpeg.
Set ELEVENLABS_VOICE when the key belongs to an account with its own copy of the clone.
Run from the repository root: python tools-project/voices/elevenlabs.py <file or id> [...]. A name such as lane
records every line in game/documentary/lines/lane.json; anything else is taken as an entry id.
Only lines whose words changed since the last ElevenLabs take are recorded. It stops when the credits run out."""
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

TAKE = 'XMqOQkcqhZwy9YZt0gIV'  # names the take in the stamps; the first clone of Mei, from the Fish voice in documentary.py
VOICE = os.environ.get('ELEVENLABS_VOICE', TAKE)  # the same clone on another account has its own id
MODEL = 'eleven_v4'
RESERVE = 60  # fewer credits than this cannot pay for a line
API = 'https://api.elevenlabs.io'
home = Path('game/documentary/lines')
work = Path('.local/tmp/narration-elevenlabs')
work.mkdir(parents=True, exist_ok=True)
clips = Path('public/narration')
headers = {'xi-api-key': os.environ['APIKEY_ELEVENLABS'], 'Content-Type': 'application/json'}


def credits():
    with urllib.request.urlopen(urllib.request.Request(API + '/v1/user/subscription', headers=headers), timeout=60) as answer:
        plan = json.load(answer)
    return plan['character_limit'] - plan['character_count']


def speak(text):
    body = json.dumps({'text': text, 'model_id': MODEL, 'language_code': 'fil'}).encode()
    for attempt in range(6):
        request = urllib.request.Request(API + '/v1/text-to-speech/' + VOICE + '?output_format=mp3_44100_128', body, headers)
        try:
            with urllib.request.urlopen(request, timeout=180) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            print('refused', error.code, error.read()[:160], flush=True)
            if error.code in (401, 402, 403):
                raise
        except OSError as error:
            print(error, flush=True)
        time.sleep(5 * (attempt + 1))


stop = False


def record(job):
    global stop
    name, text = job
    out, stamp = clips / (name + '.mp3'), work / (name + '.sha256')
    digest = hashlib.sha256((TAKE + MODEL + text).encode()).hexdigest()
    if stop or (out.exists() and stamp.exists() and stamp.read_text() == digest):
        return 0
    try:
        sound = speak(text)
    except urllib.error.HTTPError:
        stop = True
        return 0
    if not sound:
        print('FAILED', name, flush=True)
        return 0
    raw = work / (name + '.raw.mp3')
    raw.write_bytes(sound)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                    '-ar', '44100', '-b:a', '40k', str(out)], check=True)
    raw.unlink()
    stamp.write_text(digest)
    print('recorded', name, flush=True)
    return 1


wanted = sys.argv[1:]
if not wanted:
    sys.exit(__doc__)
jobs = []
for path in sorted(home.glob('*.json')):
    for entry in json.loads(path.read_text(encoding='utf-8')):
        if path.stem not in wanted and entry['id'] not in wanted:
            continue
        spoken = [(str(i), line) for i, line in enumerate(entry.get('lines', []))]
        spoken += [(f'near{i}', line) for i, line in enumerate(entry.get('near', []))]
        if entry.get('read'):
            spoken.insert(0, ('read', entry['read']))
        jobs += [(f"{entry['id']}-{i}-tl", line['tl']) for i, line in spoken if line.get('tl') and line.get('by', 'mei') == 'mei']
print(len(jobs), 'lines,', credits(), 'credits', flush=True)
done, fresh = 0, 1
with ThreadPoolExecutor(3) as pool:
    for start in range(0, len(jobs), 6):
        if stop or (fresh and credits() < RESERVE):
            stop = True
            print('Stopped: credits ran out.', flush=True)
            break
        fresh = sum(pool.map(record, jobs[start:start + 6]))  # nothing spent, nothing to ask about
        done += fresh
print('recorded', done, 'of', len(jobs), 'lines,', credits(), 'credits left', flush=True)
