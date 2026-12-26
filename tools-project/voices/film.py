"""Record the narration of the short film for new contributors with Fish Audio, in the voice the owner chose.
Needs APIKEY_FISH_AUDIO and ffmpeg. Run from the repository root: python tools-project/voices/film.py [folder].
The words are in progress/how-to-help.json. Only changed lines are recorded. The clips go to public/help-film/."""
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# A Fish Audio library voice the owner chose for this film and the demo video (2026-12-26). The game's narrator is
# another voice. The free models are gone, so this uses paid credit.
VOICE = '9321f32f19dd4ff290b3d19317802d9e'
MODELS = ['s3-pro']
lines = Path('progress/how-to-help.json')
clips = Path(sys.argv[1] if len(sys.argv) > 1 else 'public/help-film')
work = Path('.local/tmp/help-film')


def speak(text):
    body = json.dumps({'text': text, 'reference_id': VOICE, 'format': 'mp3', 'normalize': True}).encode()
    for attempt in range(8):
        model = MODELS[attempt % len(MODELS)]
        request = urllib.request.Request('https://api.fish.audio/v1/tts', body, {
            'Authorization': 'Bearer ' + os.environ['APIKEY_FISH_AUDIO'], 'Content-Type': 'application/json', 'model': model})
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


clips.mkdir(parents=True, exist_ok=True)
work.mkdir(parents=True, exist_ok=True)
for scene in json.loads(lines.read_text(encoding='utf-8')):
    prompt = '[%s] %s' % (scene['expression'], scene['say'])
    out, stamp = clips / (scene['id'] + '.mp3'), work / (scene['id'] + '.sha256')
    digest = hashlib.sha256((VOICE + prompt).encode()).hexdigest()
    if out.exists() and stamp.exists() and stamp.read_text() == digest:
        continue
    sound = speak(prompt)
    if not sound:
        print('FAILED', scene['id'], flush=True)
        continue
    raw = work / (scene['id'] + '.raw.mp3')
    raw.write_bytes(sound)
    # The same loudness as the narration in the game.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                    '-ar', '44100', '-b:a', '64k', str(out)], check=True)
    raw.unlink()
    stamp.write_text(digest)
    print('recorded', scene['id'], flush=True)
