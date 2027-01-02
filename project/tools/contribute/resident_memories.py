"""List what former residents sent, save their files on this computer and group what is probably junk. Used by owner.py.

Nothing is deleted for looking like junk: the owner decides. Files of a memory that its sender removed do go.
"""
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

FOLDER = Path(__file__).resolve().parents[3] / '.local' / 'memories'
MANY, SHORT, QUIET = 6, 2, -50  # Sent by one person in a day, seconds, decibels at the loudest


def sound_fault(path):
    """Say why a recording holds no speech, or return None. Without ffmpeg nothing is judged."""
    try:
        said = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-i', str(path), '-af', 'volumedetect', '-f', 'null', '-'],
                              capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=60).stderr
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None
    loudest = re.search(r'max_volume: (-?[\d.]+|-inf) dB', said)
    if not loudest:
        return 'the recording does not open'
    if float(loudest[1]) < QUIET:
        return 'silent recording'
    # Browsers leave the length out of the header, so read how far ffmpeg got.
    times = re.findall(r'time=(\d+):(\d+):([\d.]+)', said)
    if times and int(times[-1][0]) * 3600 + int(times[-1][1]) * 60 + float(times[-1][2]) < SHORT:
        return 'very short recording'
    return None


def doubts(row, senders, digests, fault=None):
    """Every reason to look at this memory last."""
    found = [fault] if fault else []
    if row['person'] == 'doubtful':
        found.append('the person check failed')
    if row['digest'] and digests[row['digest']] > 1:
        found.append('sent more than once')
    if row['sender'] and senders[row['at'][:10], row['sender']] >= MANY:
        found.append('one of %s from one sender that day' % senders[row['at'][:10], row['sender']])
    return found


def counts(rows):
    """Pictures that look right take one press, so many from one person are normal."""
    told = [row for row in rows if row['verdict'] != 'right']
    return (Counter((row['at'][:10], row['sender']) for row in told), Counter(row['digest'] for row in told if row['digest']))


def save(row, call):
    """Download the files of one memory that are not here yet and return where they are."""
    paths = []
    for name in [row['sound'], *row['photos']]:
        if name:
            path = FOLDER / name.split('/')[-1]
            if not path.exists():
                path.write_bytes(call('GET', 'memories/file?id=%s&name=%s' % (row['id'], path.name), raw=True))
            paths.append(path)
    return paths


def show(row, paths, reasons):
    print('\n%s  %s  %s  %s' % (row['id'], row['at'][:16], row['trust'], 'may be quoted' if row['quote'] else 'do not quote'))
    for reason in reasons:
        print('  doubt    ' + reason)
    if row['scene']:
        print('  picture  %s, pin at %s, %s of 1000' % (row['scene'], row['x'], row['y']))
    for name in ('place', 'period', 'name', 'contact', 'text', 'trust_note'):
        if row[name]:
            print('  %-8s %s' % (name.replace('trust_', ''), row[name]))
    for path in paths:
        photo = path.suffix == '.jpg'
        print('  %-8s %s%s' % ('photo' if photo else 'sound', path, '  (may be shown)' if photo and row['show_photos'] else ''))


def forget_removed(rows):
    """The list holds the latest 200 at most, so a full list cannot show what was removed."""
    if len(rows) >= 200:
        return
    kept = {name.split('/')[-1] for row in rows for name in [row['sound'], *row['photos']] if name}
    for old in FOLDER.glob('*-*-*-*-*.*'):
        if old.name not in kept:
            old.unlink()
            print('  removed by its sender: %s' % old.name)


def report(call):
    # Other languages than English need UTF-8, whatever the terminal uses.
    sys.stdout.reconfigure(encoding='utf-8')
    FOLDER.mkdir(parents=True, exist_ok=True)
    rows = call('GET', 'memories')['memories']
    senders, digests = counts(rows)
    good, junk, right = [], [], Counter()
    for row in rows:
        if row['verdict'] == 'right':
            right[row['scene']] += 1
            continue
        paths = save(row, call)
        fault = next(filter(None, (sound_fault(path) for path in paths if path.suffix != '.jpg')), None)
        reasons = doubts(row, senders, digests, fault)
        (junk if reasons else good).append((row, paths, reasons))
    for entry in good:
        show(*entry)
    if junk:
        print('\n--- Probably junk. Listen before removing any. ---')
    for entry in junk:
        show(*entry)
    forget_removed(rows)
    if right:
        print('\nLooks right: ' + ', '.join('%s %s' % pair for pair in right.most_common()))
    print('\n%s memories, %s probably junk' % (len(good) + len(junk), len(junk)))
