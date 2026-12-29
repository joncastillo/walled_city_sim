"""Write every try at an object, and where each object stands, into the scene database.

    python tools/contribute/record_tries.py [--dry]

An object is refined again and again. There is no pass mark: it is complete when its newest tries bring no gain
(the owner's setting, 3 to 10 tries). The contributor service knows every try made by a helper: who made it, with
which model, its check score of the try before ("checked NN"), its own score after its work ("score NN") and whether
its patch is on main. The tries the rented machines made before they became helpers are in
.local/fable-fleet/refine.json. This tool copies both into two tables (tools/workflow/020.sql):

  refine_tries    one row per try, numbered in order for its object
  refine_objects  one row per object: open or complete, how many tries it took, its score and the date it was complete

score is the best check score: a check is made by the maker of the next try, never by the maker itself. own_score is
what the last maker gave its own work. An object that has a record of its own in the scene database under the same
name is linked, and that record is marked complete with it.

push_loop.py runs this after every round that reached main.
"""
import json, pathlib, re, sys, time

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT.parent / 'tools' / 'workflow'))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import owner, service  # noqa: E402

FLEET = ROOT.parent / '.local' / 'fable-fleet' / 'refine.json'
SAYS = {'sonnet': 'Claude Sonnet', 'fable': 'Claude Fable', 'claude-fable-5-2': 'Claude Fable', 'astra': 'Astra', 'opus': 'Claude Opus', 'haiku': 'Claude Haiku'}
# One name for an object, whichever list it comes from: the service calls it board:worker/NAME, the fleet NAME.
name_of = lambda source: re.sub(r'^(board:|task:)', '', source).replace('worker/', '', 1)


def gather():
    """Every object with its tries in order: first the fleet's, which are older, then the helpers' by time."""
    found = {}
    fleet = json.loads(FLEET.read_text(encoding='utf-8')) if FLEET.exists() else {}
    for key, item in fleet.items():
        found[name_of(key)] = {'title': item['title'], 'model': item.get('model') or 'sonnet', 'finished': item.get('state') == 'done', 'tries': [
            {'id': 'fleet-' + one['seen'], 'at': None, 'by': 'vast-%s' % one['by'], 'model': SAYS.get(item.get('model'), 'Claude Sonnet'), 'tokens': None,
             'checked': one.get('checked'), 'score': one.get('own'), 'merged': 'yes'} for one in item['tries']]}
    told = owner.call('GET', 'tries')
    for thing in told['objects']:
        entry = found.setdefault(name_of(thing['source']), {'title': thing['title'], 'model': thing['model'], 'tries': []})
        entry.update(title=thing['title'], model=thing['model'], finished=thing['finished'])
        entry['tries'] += thing['tries']
    return found, told['tries']


def literal(value):
    return 'null' if value is None else str(value) if isinstance(value, (int, float)) else "'" + str(value).replace("'", "''") + "'"


def insert(table, rows):
    for start in range(0, len(rows), 200):
        values = ','.join('(' + ','.join(map(literal, row)) + ')' for row in rows[start:start + 200])
        service.query('insert or replace into %s values %s' % (table, values))


def main():
    found, setting = gather()
    now = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    for statement in (ROOT.parent / 'tools/workflow/020.sql').read_text(encoding='utf-8').split(';'):
        if 'CREATE' in statement and '--dry' not in sys.argv:
            service.query(statement)
    known = {row[0] for row in service.query('select id from objects')[0]['rows']}
    objects, tries = [], []
    for key, item in sorted(found.items()):
        checks = [one['checked'] for one in item['tries'] if one['checked'] is not None]
        scores = [one['score'] for one in item['tries'] if one['score'] is not None]
        done = bool(item.get('finished'))
        objects.append((key, item['title'][:200], SAYS.get(item['model'], item['model']), key if key in known else None, 'complete' if done else 'open',
                        len(item['tries']), max(checks) if checks else None, scores[-1] if scores else None,
                        (item['tries'][-1]['at'] or now) if done else None, now))
        tries += [(one['id'], key, number, one['at'], one['by'], one['model'], one['tokens'], one['checked'], one['score'], one['merged'])
                  for number, one in enumerate(item['tries'], 1)]
    complete = [row[0] for row in objects if row[4] == 'complete']
    linked = [row[3] for row in objects if row[3]]
    print('%d objects (%d complete, %d open), %d tries; complete after %d tries in a row with no gain; %d have a record of their own in the scene database' % (
        len(objects), len(complete), len(objects) - len(complete), len(tries), setting, len(linked)), flush=True)
    if '--dry' in sys.argv:
        return
    insert('refine_objects(key,title,model,object,status,tries,score,own_score,completed,updated)', objects)
    insert('refine_tries(id,key,number,at,worker,model,tokens,checked,score,merged)', tries)
    for start in range(0, len(complete), 200):
        names = ','.join(literal(key) for key in complete[start:start + 200] if key in known)
        if names:
            service.query("update objects set status='complete' where id in (%s)" % names)


if __name__ == '__main__':
    main()
