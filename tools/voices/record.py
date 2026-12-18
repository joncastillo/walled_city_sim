"""Record story lines with invented voices and time mouth shapes to the sound.
Run: python record.py <story folder> <work folder>. Needs a CUDA GPU, ffmpeg, voxcpm, openai-whisper,
ToJyutping and cmudict. Delete a recording to make it again."""
import argparse
import json
import re
import shutil
import subprocess
from difflib import SequenceMatcher
from pathlib import Path
from scripts_for_voice import load_scenes

import cmudict
import numpy as np
import soundfile
import torch
import whisper
from ToJyutping import get_jyutping_list
from voxcpm import VoxCPM
from whisper.timing import find_alignment
from whisper.tokenizer import get_tokenizer

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('story', type=Path)
parser.add_argument('work', type=Path)
parser.add_argument('--languages', nargs='+', choices=('en','yue','tl'))
parser.add_argument('--local-tagalog', action='store_true', help='Allow local VoxCPM2 Tagalog synthesis')
args = parser.parse_args()
story, work = args.story, args.work
out = story / 'voices'
out.mkdir(exist_ok=True)
work.mkdir(parents=True, exist_ok=True)
scenes = load_scenes(story)
voices = json.loads((Path(__file__).parent / 'cast.json').read_text())
VOWEL = {'aa', 'e', 'i', 'o', 'u'}
STRENGTH = dict(aa=.85, e=.8, i=.75, o=.9, u=.9, pp=1, ff=.9, dd=.6, kk=.5, ch=.8, ss=.7, nn=.55)
INITIAL = {'b': 'pp', 'p': 'pp', 'm': 'pp', 'f': 'ff', 'd': 'dd', 't': 'dd', 'n': 'nn', 'l': 'nn', 'g': 'kk', 'k': 'kk',
           'ng': 'kk', 'gw': 'u', 'kw': 'u', 'w': 'u', 'z': 'ch', 'c': 'ch', 's': 'ss', 'j': 'i', 'h': None, '': None}
FINAL = {'aa': 'aa', 'a': 'aa', 'e': 'e', 'i': 'i', 'o': 'o', 'u': 'u', 'oe': 'o', 'eo': 'o', 'yu': 'u'}
ARPA = {'AA': 'aa', 'AE': 'aa', 'AH': 'aa', 'AO': 'o', 'AW': 'aa u', 'AY': 'aa i', 'EH': 'e', 'ER': 'o', 'EY': 'e i', 'IH': 'i',
        'IY': 'i', 'OW': 'o u', 'OY': 'o i', 'UH': 'u', 'UW': 'u', 'B': 'pp', 'P': 'pp', 'M': 'pp', 'F': 'ff', 'V': 'ff',
        'D': 'dd', 'T': 'dd', 'TH': 'dd', 'DH': 'dd', 'N': 'nn', 'L': 'nn', 'G': 'kk', 'K': 'kk', 'NG': 'kk', 'CH': 'ch',
        'JH': 'ch', 'SH': 'ch', 'ZH': 'ch', 'S': 'ss', 'Z': 'ss', 'R': 'o', 'W': 'u', 'Y': 'i', 'HH': ''}
DICTIONARY = cmudict.dict()


def cantonese(text):
    units = []
    for letter, sound in get_jyutping_list(text):
        if not sound:
            continue
        first, vowel, end = re.match(r'^(gw|kw|ng|[bpmfdtnlgkhwzcsj]?)(aa|oe|eo|yu|[aeiou]?)([a-z]*)', sound).groups()
        shapes = [INITIAL[first], FINAL.get(vowel, 'nn')]
        shapes += [{'i': 'i', 'u': 'u', 'm': 'pp', 'p': 'pp', 'n': 'nn', 't': 'dd', 'ng': None, 'k': None}.get(end)]
        units.append((letter, [s for s in shapes if s]))
    return units


def tagalog(text):
    groups = {'aa':'a', 'e':'e', 'i':'iy', 'o':'o', 'u':'uw', 'pp':'bmp', 'kk':'gkq',
              'dd':'dtr', 'nn':'ln', 'ss':'sz', 'ff':'fv', 'ch':'cj'}
    shapes = {c:shape for shape, letters in groups.items() for c in letters}
    return [(word, [shapes[c] for c in word.lower() if c in shapes])
            for word in re.findall(r"[A-Za-z']+", text)]


def english(text):
    units = []
    for word in re.findall(r"[A-Za-z']+", text):
        sounds = DICTIONARY.get(word.lower())
        shapes = ' '.join(ARPA[s.rstrip('012')] for s in sounds[0]).split() if sounds else ['aa', 'nn']
        units.append((word, shapes))
    return units


speaker = None


def record(path, text, who, tongue, take=0):
    """Design a voice from words once, then keep it for every line in both languages."""
    global speaker
    speaker = speaker or VoxCPM.from_pretrained('openbmb/VoxCPM2', load_denoiser=False)
    rate = speaker.tts_model.sample_rate
    sample = work / (who + '.wav')
    if not sample.exists():
        torch.manual_seed(voices[who].get('design', 7))
        soundfile.write(sample, speaker.generate(text=f"({voices[who]['voice']}){voices[who]['sample']}", cfg_value=2.0,
                                                 inference_timesteps=20), rate)
    torch.manual_seed(voices[who].get('seed', 11) + take * 13)
    style = 'Speaks conversational Tagalog, natural Manila pronunciation' if tongue == 'tl' else voices[who]['style'][tongue]
    sound = speaker.generate(text=f'({style}){text}', reference_wav_path=str(sample), cfg_value=2.0, inference_timesteps=20)
    loud = np.flatnonzero(np.abs(sound) > .02 * np.abs(sound).max())
    sound = sound[max(0, loud[0] - int(.06 * rate)):loud[-1] + int(.18 * rate)]
    raw = work / (path.stem + '.wav')
    soundfile.write(raw, sound, rate)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', 'loudnorm=I=-18:TP=-2', '-ac', '1', '-ar', '44100', '-b:a', '80k',
                    str(path)], check=True)


ears = whisper.load_model('turbo')


def time_lips(path, text, tongue):
    """Align known words to the recording, then spread each word's shapes over its time."""
    sound = whisper.load_audio(str(path))
    seconds = len(sound) / 16000
    tokens = get_tokenizer(True, num_languages=ears.num_languages, language=tongue, task='transcribe')
    mel = whisper.log_mel_spectrogram(whisper.pad_or_trim(sound), ears.dims.n_mels).to(ears.device)
    spans = []
    for word in find_alignment(ears, tokens, tokens.encode((' ' if tongue != 'yue' else '') + text), mel, int(seconds * 100)):
        letters = re.sub(r"[^\w']", '', word.word)
        for i in range(len(letters) if tongue == 'yue' else bool(letters)):
            size = (word.end - word.start) / (len(letters) if tongue == 'yue' else 1)
            spans.append((word.start + i * size, word.start + (i + 1) * size))
    units = {'yue': cantonese, 'en': english, 'tl': tagalog}[tongue](text)
    if len(spans) != len(units):
        print('  counts differ', len(spans), len(units))
    level = np.sqrt(np.convolve(sound ** 2, np.ones(800) / 800, mode='same'))
    top = np.percentile(level, 95)
    cues, last = [[0, '', 0]], 0
    for (_, shapes), (start, end) in zip(units, spans):
        if start - last > .16:
            cues.append([round(last + .05, 3), '', 0])
        shares = np.cumsum([0] + [2.2 if s in VOWEL else 1 for s in shapes], dtype=float)
        for shape, share in zip(shapes, shares / max(1, shares[-1])):
            at = start + share * (end - start)
            force = np.clip(level[min(len(level) - 1, int((at + .04) * 16000))] / top * 1.3, .6, 1) if shape in VOWEL else 1
            cues.append([round(float(at), 3), shape, round(float(STRENGTH[shape] * force), 2)])
        last = end
    cues.append([round(float(min(seconds, last + .06)), 3), '', 0])
    heard = ears.transcribe(str(path), language=tongue)['text'].strip()
    return dict(seconds=round(seconds, 2), cues=sorted(cues, key=lambda c: c[0])), heard


def sounds(text, tongue):
    if tongue != 'yue':
        return re.sub(r'[^a-z ]', '', text.lower())
    return ' '.join(re.sub(r'\d', '', sound) for _, sound in get_jyutping_list(text) if sound)


existing = out / 'timing.json'
timing = json.loads(existing.read_text()) if existing.exists() and args.languages else {}
for scene in scenes:
    for i, line in enumerate(scene['lines']):
        for tongue in (args.languages or ('yue', 'en', 'tl')):
            if tongue not in line:
                continue
            key = f"{scene['with']}-{i}-{tongue}"
            path = out / (key + '.mp3')
            if path.exists():
                timing[key], heard = time_lips(path, line[tongue], tongue)
            else:
                if tongue == 'tl' and not args.local_tagalog:
                    raise SystemExit('Generate the Tagalog take with fish.py first: ' + key)
                # Keep the take whose transcript sounds closest to the line.
                best = -1
                for take in range(6):
                    trial = work / f'{key}-take.mp3'
                    record(trial, line[tongue], line['by'], tongue, take)
                    cues, said = time_lips(trial, line[tongue], tongue)
                    match = SequenceMatcher(None, sounds(line[tongue], tongue), sounds(said, tongue)).ratio()
                    if match > best:
                        best, timing[key], heard = match, cues, said
                        shutil.copyfile(trial, path)
                    if best > .86:
                        break
                print(key, 'match', round(best, 2))
            print(key, timing[key]['seconds'], 's | wanted', line[tongue], '| heard', heard, flush=True)
(out / 'timing.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in timing.items()) + '\n}\n')
