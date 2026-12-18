"""Record the story lines with Fish Audio's free model, keeping each character's invented voice
by sending one of their earlier recordings as the reference. Needs APIKEY_FISH_AUDIO and ffmpeg.
Run: python fish.py <story folder> <work folder>, then record.py to time the mouths again."""
import hashlib
import json
import os
import struct
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

story, work = Path(sys.argv[1]), Path(sys.argv[2])
work.mkdir(parents=True, exist_ok=True)
scenes = json.loads((story / 'lines.json').read_text(encoding='utf-8'))
MODELS = ['s3-pro-free', 's2.1-pro-free']
# Library voices picked by hand. Other characters keep their own invented voice by reference.
PICKED = {'mei': '83c19893c4974594839bd2d101b1fd66', 'keeper': 'a752464128a9478b8c4cc3af02a92c7d',
          'customer': '21d8216af9ad4a9a96149845ecd89850', 'barber': '47eec8ee3b7941b58ef57b1b7294202e'}


def pack(value):
    """The little of MessagePack the request needs."""
    if isinstance(value, bool):
        return b'\xc3' if value else b'\xc2'
    if isinstance(value, int):
        return b'\xd2' + struct.pack('>i', value)
    if isinstance(value, str):
        data = value.encode()
        return b'\xdb' + struct.pack('>I', len(data)) + data
    if isinstance(value, bytes):
        return b'\xc6' + struct.pack('>I', len(value)) + value
    if isinstance(value, list):
        return b'\xdd' + struct.pack('>I', len(value)) + b''.join(map(pack, value))
    return b'\xdf' + struct.pack('>I', len(value)) + b''.join(pack(k) + pack(v) for k, v in value.items())


def speak(text, voice):
    body = pack(dict(voice, text=text, format='mp3', mp3_bitrate=128, normalize=True))
    for model in MODELS:
        for attempt in range(4):
            request = urllib.request.Request('https://api.fish.audio/v1/tts', body, {
                'Authorization': 'Bearer ' + os.environ['APIKEY_FISH_AUDIO'],
                'Content-Type': 'application/msgpack', 'model': model})
            try:
                with urllib.request.urlopen(request, timeout=180) as answer:
                    return answer.read(), model
            except urllib.error.HTTPError as error:
                print(model, 'refused', error.code, error.read()[:200], flush=True)
                if error.code != 429:
                    break
                time.sleep(15 * (attempt + 1))
    raise SystemExit('no free model accepted the line')


lines = [(f"{scene['with']}-{i}", line) for scene in scenes for i, line in enumerate(scene['lines'])]
for key, line in lines:
    cue = line.get('expression', '')
    if not cue.strip() or any(c in cue for c in '[]<>\r\n'):
        raise SystemExit(f'{key}: provide a plain expression in lines.json')

# The reference is each character's longest earlier line in that language.
longest = {}
for key, line in lines:
    for tongue in ('yue', 'en', 'tl'):
        if tongue not in line:
            continue
        who = (line['by'], tongue)
        if who not in longest or len(line[tongue]) > len(longest[who][1]):
            longest[who] = (story / 'voices' / f'{key}-{tongue}.mp3', line[tongue])
only = sys.argv[3:]
for key, line in lines:
    for tongue in ('yue', 'en', 'tl'):
        if tongue not in line:
            continue
        name = f'{key}-{tongue}'
        out = work / (name + '.mp3')
        prompt = f"[{line['expression']}] {line[tongue]}"
        stamp = work / (name + '.prompt.sha256')
        digest = hashlib.sha256(prompt.encode()).hexdigest()
        if only and name not in only:
            continue
        if out.exists() and stamp.exists() and stamp.read_text() == digest:
            continue
        sample, words = longest[(line['by'], tongue)]
        voice = ({'reference_id': PICKED[line['by']]} if line['by'] in PICKED else
                 {'references': [{'audio': sample.read_bytes(), 'text': words}]})
        sound, model = speak(prompt, voice)
        raw = work / (name + '.raw.mp3')
        raw.write_bytes(sound)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1',
                        '-ar', '44100', '-b:a', '80k', str(out)], check=True)
        raw.unlink()
        stamp.write_text(digest)
        print('recorded', name, model, out.stat().st_size, flush=True)
