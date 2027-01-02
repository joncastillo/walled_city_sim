"""Record which objects were checked to be placed correctly, with versions.

  python tools/placement/placement_record.py MAP harvest.json rooms.json --checker NAME [--write]

An object is one named thing: the touching parts of one name in one room. Its version is
a hash of its box. A room's version covers its objects, a building's its rooms and a map's
its buildings, so a moved object gives all four a new number and no old check applies.
Without --write it only lists things that touch nothing. With --unseen, the objects listed there
get no new row.
"""
import argparse
import bisect
import collections
import hashlib
import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root.parent / 'tools/workflow'))
import service  # noqa: E402

# These move while the game runs, so only their being there is versioned.
MOVING = {'road-taxi-passing', 'road-bus', 'hips', 'torso', 'armR', 'elbowR', 'handR', 'armL', 'elbowL', 'handL'}
ROOM_METHOD = 'viewed in room renders (top and sides), furniture overlap and touching checks, and placement_support.mjs'
OPEN_METHOD = 'eye-level views on a 3-4 m grid seen as thumbnails, cut-away renders and the placement_support.mjs geometry check'
CLOSE_METHOD = 'seen in a close or cutaway view at thumbnail size, and distance to the nearest surface measured with placement_gap.mjs'


def digest(parts):
    return hashlib.sha256('\n'.join(sorted(parts)).encode()).hexdigest()[:16]


def place(entry, rooms, scene):
    centre = [(a + b) / 2 for a, b in zip(entry['min'], entry['max'])]
    x, y, z = centre
    # Exact walls first, so a thing on a shared wall is not filed under the flat next door.
    for slack in (0, .1) if scene == 'lane-20261220' else ():
        for room in rooms:
            if (room['west'] - slack <= x <= room['east'] + slack and room['north'] - slack <= z <= room['south'] + slack
                    and room['y'] - .1 <= y < room['y'] + 2.7):
                return room['building'], room['id']
    if scene == 'lane-20261220' and -8.6 <= x <= -1.4 and -4.4 <= z <= 3.3 and y >= 2.8:
        return 'meis-building', 'meis-building-shared'
    if scene == 'lane-20261220' and -7.6 <= x <= -1.6 and z <= -4.3 and y >= 2.8:
        return 'kwong-wing', 'kwong-wing-shared'
    return 'street', 'street'


def touching(a, b, gap=.03):
    return all(a['min'][i] <= b['max'][i] + gap and b['min'][i] <= a['max'][i] + gap for i in range(3))


def cluster(entries):
    """Join touching parts, sweeping along x."""
    groups = []
    for entry in sorted(entries, key=lambda e: e['min'][0]):
        box = dict(min=list(entry['min']), max=list(entry['max']))
        rest = []
        for group in groups:
            if touching(group, box):
                box = dict(min=list(map(min, box['min'], group['min'])), max=list(map(max, box['max'], group['max'])))
            else:
                rest.append(group)
        groups = rest + [box]
    return groups


def objects(harvest, rooms, scene):
    named = collections.defaultdict(list)
    for entry in harvest:
        if None in entry['min'] + entry['max']:  # A part with no vertices has no place.
            continue
        building, room = place(entry, rooms, scene)
        named[building, room, entry['name']].append(entry)
    found = []
    for (building, room, name), entries in sorted(named.items()):
        for i, box in enumerate(sorted(cluster(entries), key=lambda b: b['min'])):
            # Two centimetres of give, so rounding does not count as a move.
            shape = '' if name in MOVING else ' '.join(str(round(v * 50)) for v in box['min'] + box['max'])
            found.append(dict(building=building, room=room, name=name, key=f'{room}/{name}#{i + 1}',
                              box=box['min'] + box['max'], hash=digest([name, shape])))
    return found


def loose(found, rooms):
    """Things that touch nothing at all and are clear of the floor or the street."""
    floors = {r['id']: r['y'] for r in rooms}
    items = sorted((dict(o, min=o['box'][:3], max=o['box'][3:]) for o in found), key=lambda o: o['min'][0])
    starts = [o['min'][0] for o in items]
    widest = max(o['max'][0] - o['min'][0] for o in items)
    for item in items:
        if item['room'] not in floors and item['room'] != 'street':
            continue
        if item['min'][1] <= floors.get(item['room'], 0) + .08:
            continue
        low = bisect.bisect_left(starts, item['min'][0] - widest - .1)
        high = bisect.bisect_right(starts, item['max'][0] + .1)
        if not any(other['key'] != item['key'] and touching(item, other, .06) for other in items[low:high]):
            yield item


def number(scene, hashes):
    """Return {(kind, key): number}, adding a number for each hash not seen before."""
    rows = service.query(f"select kind,key,number,hash from placement_versions where scene='{scene}'")[0]['rows']
    known = {(kind, key, h): n for kind, key, n, h in rows}
    last = collections.defaultdict(int)
    for kind, key, n, _ in rows:
        last[kind, key] = max(last[kind, key], n)
    out, fresh = {}, []
    for (kind, key), h in hashes.items():
        n = known.get((kind, key, h))
        if n is None:
            n = last[kind, key] + 1
            fresh.append((scene, kind, key, n, h))
        out[kind, key] = n
    insert('placement_versions(scene,kind,key,number,hash)', fresh)
    return out


def literal(value):
    return str(value) if isinstance(value, (int, float)) else "'" + str(value).replace("'", "''") + "'"


def insert(table, rows, clash='ignore'):
    for start in range(0, len(rows), 400):
        values = ','.join('(' + ','.join(map(literal, row)) + ')' for row in rows[start:start + 400])
        service.query(f'insert or {clash} into {table} values {values}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scene', choices=['lane-20261220', 'north-block'])
    parser.add_argument('harvest', type=Path)
    parser.add_argument('rooms', type=Path)
    parser.add_argument('--checker', required=True)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--method', help='how this pass checked, instead of the standard wording')
    parser.add_argument('--unseen', type=Path, help='JSON list of keys no close view shows; given, the rest are recorded as seen close up')
    args = parser.parse_args()
    rooms = json.loads(args.rooms.read_text())
    found = objects(json.loads(args.harvest.read_text()), rooms, args.scene)
    odd = list(loose(found, rooms))
    print(len(found), 'objects,', len(odd), 'touch nothing')
    for item in odd:
        print(' ', item['key'], [round(v, 2) for v in item['box']])
    if not args.write:
        return
    for statement in (root.parent / 'tools/workflow/019.sql').read_text().split(';'):
        if 'CREATE' in statement:
            service.query(statement)
    hashes = {('object', o['key']): o['hash'] for o in found}
    in_room, in_building = collections.defaultdict(list), collections.defaultdict(dict)
    for o in found:
        in_room[o['building'], o['room']].append(o['key'] + ' ' + o['hash'])
    for (building, room), parts in in_room.items():
        hashes['room', room] = in_building[building][room] = digest(parts)
    for building, parts in in_building.items():
        hashes['building', building] = digest(f'{k} {v}' for k, v in parts.items())
    hashes['map', args.scene] = digest(f'{b} {hashes["building", b]}' for b in in_building)
    versions = number(args.scene, hashes)
    revision = subprocess.check_output(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, text=True).strip()
    homes = {r['id'] for r in rooms}
    unseen = set(json.loads(args.unseen.read_text())) if args.unseen else None
    insert('placement_checks(scene,object,object_version,room,room_version,building,building_version,'
           'map_version,verdict,method,checker,revision,box)', [(
               args.scene, o['key'], versions['object', o['key']], o['room'], versions['room', o['room']],
               o['building'], versions['building', o['building']], versions['map', args.scene], 'correct',
               args.method or CLOSE_METHOD if unseen is not None else args.method or ROOM_METHOD if o['room'] in homes else OPEN_METHOD,
               args.checker, revision, json.dumps([round(v, 2) for v in o['box']]))
               for o in found if unseen is None or o['key'] not in unseen], 'ignore' if unseen is None else 'replace')
    # Keep the latest check of each object. An object nobody could see this time keeps its older one.
    service.query("""delete from placement_checks where rowid not in (select id from (select rowid as id,
        row_number() over (partition by scene,object order by map_version desc,created desc,object_version desc,rowid desc)
        as place from placement_checks) where place=1)""")
    count = service.query(f"select count(*) from placement_checks where scene='{args.scene}' "
                          f"and map_version={versions['map', args.scene]}")[0]['rows'][0][0]
    print('Map version', versions['map', args.scene], 'has', count, 'checked objects at', revision)


if __name__ == '__main__':
    main()
