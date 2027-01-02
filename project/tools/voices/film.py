"""Record narration for the public pages with Fish Audio. Needs APIKEY_FISH_AUDIO and ffmpeg.
Run from the project folder: python tools/voices/film.py help|build [--model NAME] [--voice ID] [--to FOLDER].
help is the film for new contributors, with its words in progress/how-to-help.json.
build is How we build the city, with its words in progress/build-voice.json.
Only changed lines are recorded. drama-3 and s3-pro use paid API credit, s3-pro-free does not."""
import argparse
import hashlib
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

# Library voices. The owner chose the first for the film and the demo video (2026-12-26).
# The game's narrator is another voice.
SETS = {
    'help': ('progress/how-to-help.json', 'public/help-film', '9321f32f19dd4ff290b3d19317802d9e', 's3-pro'),
    'build': ('progress/build-voice.json', 'progress/build-study/narration', '871ca1f6cfe84fa28cfd389f4a3d41ed', 'drama-3'),
}
ask = argparse.ArgumentParser()
ask.add_argument('set', choices=SETS)
for name in ('model', 'voice', 'to'):
    ask.add_argument('--' + name)
ask = ask.parse_args()
source, folder, VOICE, MODEL = SETS[ask.set]
VOICE, MODEL = ask.voice or VOICE, ask.model or MODEL
clips, work = Path(ask.to or folder), Path('.local/tmp/narration-' + ask.set)


def speak(text):
    body = json.dumps({'text': text, 'reference_id': VOICE, 'format': 'mp3', 'normalize': True}).encode()
    for attempt in range(8):
        request = urllib.request.Request('https://api.fish.audio/v1/tts', body, {
            'Authorization': 'Bearer ' + os.environ['APIKEY_FISH_AUDIO'], 'Content-Type': 'application/json', 'model': MODEL})
        try:
            with urllib.request.urlopen(request, timeout=180) as answer:
                return answer.read()
        except urllib.error.HTTPError as error:
            print(MODEL, 'refused', error.code, error.read()[:160], flush=True)
            if error.code in (401, 402, 403):
                raise
        except OSError as error:
            print(MODEL, error, flush=True)
        time.sleep(5 * (attempt + 1))


clips.mkdir(parents=True, exist_ok=True)
work.mkdir(parents=True, exist_ok=True)
scenes = json.loads(Path(source).read_text(encoding='utf-8'))
if isinstance(scenes, list):
    scenes = {scene['id']: '[%s] %s' % (scene['expression'], scene['say']) for scene in scenes}
for name, prompt in scenes.items():
    out, stamp = clips / (name + '.mp3'), work / (name + '.sha256')
    digest = hashlib.sha256((MODEL + VOICE + prompt).encode()).hexdigest()
    if out.exists() and stamp.exists() and stamp.read_text() == digest:
        continue
    sound = speak(prompt)
    if not sound:
        print('FAILED', name, flush=True)
        continue
    raw = work / (name + '.raw.mp3')
    raw.write_bytes(sound)
    # The same loudness as the narration in the game.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                    '-ar', '44100', '-b:a', '64k', str(out)], check=True)
    raw.unlink()
    stamp.write_text(digest)
    print('recorded', name, flush=True)
