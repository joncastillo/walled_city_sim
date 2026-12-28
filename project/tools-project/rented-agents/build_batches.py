"""Turn the joined list of a photo into build batches for the rented workers.

    python tools-project/rented-agents/build_batches.py NAME [NAME ...]     put the batches at the front of the queue
    python tools-project/rented-agents/build_batches.py --dry NAME [...]    only print them

cutouts.py writes .local/reviews/cutouts/NAME.json: everything a public reference photo shows. A batch here gives a
worker about fifty of those entries, by the place in the photo they belong to, to compare with the game: leave what
is right, improve what is poorer, build what is missing. The list file is sent to the machine with the batch.
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LISTS = ROOT / '.local' / 'reviews' / 'cutouts'
QUEUE = ROOT.parent / '.local' / 'fable-fleet' / 'queue.json'
SIZE = 50
INTRO = '''These are build jobs from a photo list. The list is the project's record of what one reference photo shows, and the
photo itself is on this machine: public/references, the file named after the photo. The list is
/workspace/fable/lists/PHOTO.json. Each entry has id, kind, box (left, top, width, height as shares of the photo),
what, detail and room (the place in the photo). A job names the photo and the entry ids it covers.

1. Find where the game shows this place. Search the code and the docs for the photo's name and for the words of the
   place. docs-project/research/tung-tau-tsuen-road.md and progress/reconstruction/street.md map the road; the lane is in
   world/kowloon/ground/kwong-ming; the shops are in world/kowloon/shops and world/kowloon/studies/shops. Work in the
   original scene, never in world/kowloon/north-block (paused). If the game has no such place, say so in the status
   line and end that job: never invent a place.
2. For each entry of the job, look in the game from where the photo was taken. If it is there and right, leave it. If
   it is there but poorer than the photo, improve it. If it is missing, build it as a component and put it where the
   photo shows it. Skip entries that are the print's margin or outside the walled city scene.
3. Nothing new may stand where Mei walks, and nothing may pass through another thing.
4. Write /workspace/fable/out/built/PHOTO-N.json: for every entry id one of "present", "improved", "built" or
   "skipped", each with a few words of reason. Give the counts in your status line.
'''


def batches(name):
    entries = json.loads((LISTS / (name + '.json')).read_text(encoding='utf-8'))['entries']
    rooms = {}
    for entry in entries:
        rooms.setdefault(str(entry.get('room') or 'unplaced'), []).append(entry['id'])
    groups, group = [], []
    # Whole places stay together where they fit; a big place fills batches of its own.
    for room, ids in sorted(rooms.items(), key=lambda item: -len(item[1])):
        for at in range(0, len(ids), SIZE):
            part = [(room, i) for i in ids[at:at + SIZE]]
            if len(group) + len(part) > SIZE:
                groups.append(group)
                group = []
            group += part
    groups += [group] if group else []
    if len(groups) > 1 and len(groups[-1]) < 10:      # a few left over: they join the batch before
        few = groups.pop()
        groups[-1] += few
    made = []
    for n, group in enumerate(groups, 1):
        key = 'photo/%s/%d' % (name, n)
        places = sorted({room for room, _ in group})
        line = '- %s: photo %s, places: %s. Entry ids: %s' % (key, name, '; '.join(places), ', '.join(i for _, i in group))
        made.append({'model': 'sonnet', 'keys': [key], 'entries': len(group), 'lines': [INTRO.replace('PHOTO', name), line],
                     'titles': {key: 'what the photo %s shows in %s' % (name, places[0])},
                     'files': [['.local/reviews/cutouts/%s.json' % name, '/workspace/fable/lists/%s.json' % name]]})
    return made


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a != '--dry']
    new = [b for name in names for b in batches(name)]
    for b in new:
        print(b['keys'][0], '|', b['entries'], 'entries |', b['titles'][b['keys'][0]][:70])
    if '--dry' not in sys.argv:
        queue = json.loads(QUEUE.read_text(encoding='utf-8'))
        have = {key for b in queue for key in b['keys']}
        QUEUE.write_text(json.dumps([b for b in new if b['keys'][0] not in have] + queue, indent=1), encoding='utf-8')
        print(len(new), 'batches at the front of the queue')
