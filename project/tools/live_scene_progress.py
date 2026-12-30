"""Publish a small scene database progress feed without building the website."""
import argparse
import json
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

from daily_board import collect, rows, root

DESTINATION = 'kowloon-contributions/work/scene-progress.json'
OUTPUT = root / '.local/scene-progress.json'


def snapshot():
    days, *_ = collect()
    live = {}
    for day, count, started, finished in rows("""
        select substr(created, 1, 10), count(*),
               count(distinct case when status='working' then task end),
               count(distinct case when status='done' then task end)
        from task_events
        where created >= date('now', '-30 days')
        group by 1 order by 1;
    """):
        live[day] = {'events': count, 'started': started, 'finished': finished}
    recent = sorted(set(live) | {day for day, record in days.items() if record['grades']})[-30:]
    for day in recent:
        record = live.setdefault(day, {'events': 0, 'started': 0, 'finished': 0})
        grades = days[day]['grades'].values()
        record['scoring'] = [
            {field: grade[field] for field in ('title', 'score', 'max', 'checker', 'own') if field in grade}
            for grade in reversed(list(grades))
        ][:120]
    return {'days': {day: live[day] for day in recent}}


def publish(data):
    record = dict(data, generated=datetime.now(timezone.utc).isoformat(timespec='seconds'))
    command = 'npx.cmd' if __import__('os').name == 'nt' else 'npx'
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(record), encoding='ascii')
    subprocess.run([command, '--offline', 'wrangler', 'r2', 'object', 'put', DESTINATION,
                    '--file', str(OUTPUT), '--content-type', 'application/json', '--remote'],
                   cwd=root, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--watch', action='store_true', help='Query the database once a minute.')
    args = parser.parse_args()
    while True:
        try:
            publish(snapshot())
        except Exception as error:
            if not args.watch:
                raise
            print('Scene progress refresh failed:', type(error).__name__, flush=True)
        if not args.watch:
            return
        time.sleep(60)


if __name__ == '__main__':
    main()
