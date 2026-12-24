"""Record the narration with Fish Audio's free model. Needs APIKEY_FISH_AUDIO and ffmpeg.
Run from the repository root: python tools-project/voices/documentary.py [--en] [--languages code ...] [id ...].
Only changed lines are recorded. --en records English only. A plain run records English, Cantonese, Tagalog and Hindi.
German, French and Spanish are part written and are recorded only when named: --languages de fr es.
Signs and posters are recorded first."""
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

# Public library voices; the original speakers are unverified. A line without "by" is Mei's.
VOICES = {'mei': '83c19893c4974594839bd2d101b1fd66', 'keeper': 'a752464128a9478b8c4cc3af02a92c7d',
          'barber': '47eec8ee3b7941b58ef57b1b7294202e', 'customer': '21d8216af9ad4a9a96149845ecd89850',
          'man': 'd57b7881425a4ef492c7ff08bf99ace3', 'woman': 'a92568d61cf246b99abb9d3e2fadd0fa',
          'mum': 'a92568d61cf246b99abb9d3e2fadd0fa'}
MODELS = ['s3-pro-free', 's2.1-pro-free']
# The s2.1 model slurs Hindi, so Hindi is recorded with s3 only.
MODELS_FOR = {'hi': ['s3-pro-free']}
LANGUAGES = ('en', 'yue', 'tl', 'hi', 'de', 'fr', 'es')
USUAL = ('en', 'yue', 'tl', 'hi')
home = Path('game/documentary')
work = Path('.local/tmp/narration')
work.mkdir(parents=True, exist_ok=True)
clips = Path('public/narration')
clips.mkdir(parents=True, exist_ok=True)
args = sys.argv[1:]
codes = []
if '--languages' in args:
    at = args.index('--languages')
    while at + 1 < len(args) and args[at + 1] in LANGUAGES:
        codes.append(args.pop(at + 1))
    if not codes:
        sys.exit('--languages needs one or more of: ' + ' '.join(LANGUAGES))
codes = ('en',) if '--en' in args else tuple(codes) or USUAL
only = [a for a in args if not a.startswith('--')]


def speak(text, voice, models=MODELS):
    body = json.dumps({'text': text, 'reference_id': voice, 'format': 'mp3', 'normalize': True}).encode()
    for attempt in range(8):
        model = models[attempt % len(models)]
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


def record(job, folder=clips):
    name, prompt, who = job
    voice = VOICES[who]
    out, stamp = folder / (name + '.mp3'), work / (name + '.sha256')
    digest = hashlib.sha256((voice + prompt).encode()).hexdigest()
    if out.exists() and stamp.exists() and stamp.read_text() == digest:
        return
    sound = speak(prompt, voice, MODELS_FOR.get(name.rsplit('-', 1)[1], MODELS))
    if not sound:
        print('FAILED', name, flush=True)
        return
    raw = work / (name + '.raw.mp3')
    raw.write_bytes(sound)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                    '-ar', '44100', '-b:a', '40k', str(out)], check=True)
    raw.unlink()
    stamp.write_text(digest)
    print('recorded', name, flush=True)


jobs = []
for path in sorted((home / 'lines').glob('*.json')):
    for entry in json.loads(path.read_text(encoding='utf-8')):
        if only and entry['id'] not in only:
            continue
        spoken = [(str(i), line) for i, line in enumerate(entry.get('lines', []))]
        spoken += [(f'near{i}', line) for i, line in enumerate(entry.get('near', []))]
        if entry.get('read'):
            spoken.insert(0, ('read', entry['read']))
        for i, line in spoken:
            for code in codes:
                if line.get(code):
                    jobs.append((f"{entry['id']}-{i}-{code}", f"[{line.get('expression') or 'warm and curious'}] {line[code]}", line.get('by', 'mei')))
# What people say when Mei comes up to them, and Uncle Keung's talk in the power cut.
talks = [(f"chat-{talk['id']}", talk['lines'], talk['voice'])
         for group in json.loads(Path('game/dialogue/chats.json').read_text(encoding='utf-8')).values() for talk in group]
talks.append(('keung-outage', json.loads(Path('world/kowloon/ground/kwong-ming/keung/lines.json').read_text(encoding='utf-8')), 'keeper'))
for name, spoken, voice in talks:
    if only and name not in only:
        continue
    for i, line in enumerate(spoken):
        for code in codes:
            if line.get(code):
                jobs.append((f'{name}-{i}-{code}', f"[{line.get('expression') or 'warm'}] {line[code]}", 'mei' if line['who'] == 'mei' else voice))
# The reference-photo captions are read by the same narrator, into their own folder.
photos = Path('game/location-photos')
captions = [(f"{entry['with']}-0-en", '[warm and curious] ' + entry['lines'][0]['en'], 'mei')
            for entry in json.loads((photos / 'lines.json').read_text(encoding='utf-8'))
            if 'en' in codes and (not only or entry['with'] in only)]
jobs.sort(key=lambda job: not any(word in job[0] for word in ('sign', 'poster', 'board', 'notice', 'banner')))
print(len(jobs) + len(captions), 'lines', flush=True)
with ThreadPoolExecutor(3) as pool:
    list(pool.map(record, jobs))
    list(pool.map(lambda job: record(job, photos / 'voices'), captions))
