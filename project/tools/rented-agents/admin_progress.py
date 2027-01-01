"""Follow the existing build log, including milestones older than the displayed tail."""
import re
import time


# Starting estimates in seconds. Scenery timings come from a full local export.
# A marker means the step started. Only a later step or a clean exit completes it.
LIGHTS = ('Bake lighting', 480, r'build-stage\.mjs browser|node tools/bake-surfaces\.mjs|run build$')
BROWSER = ('Build browser game', 120, r'run check:modules|vite .*building for production|--ignore-scripts run build')
PACKS = [
    ('Phone scenery', 765, r'build-stage\.mjs scenery|Reused checkpoint: low|run ready:all|make-ready\.mjs --tier=low'),
    ('Mid scenery', 2171, r'Reused checkpoint: mid|make-ready\.mjs --tier=mid'),
    ('Ultra scenery', 2406, r'Reused checkpoint: high|make-ready\.mjs --tier=high'),
]
CHECKS = [
    ('Validate world', 745, r'run check:seams'),
    ('Generate report', 12, r'run report$'),
    ('Update daily tracker', 5, r'python tools/daily_board\.py'),
]
BOARD = ('Prepare public board', 15, r'node tools/public-board\.mjs')
VERIFY = ('Verify live game', 60, r'check-ready\.mjs --match-dist=')
CLIENT = [('Check existing packs', 60, r'check-ready\.mjs --match-dist$'), *CHECKS, BROWSER, BOARD]
SITE = [
    ('Build website', 25, r'vite build --config vite.site'),
    ('Calculate usage', 10, r'python ../tools/usage.py'),
    ('Prepare website report', 20, r'python tools/public_report.py'),
    CHECKS[-1], BOARD,
]
WINDOWS = ('Package Windows', 180, r'BuildCookRun .*?-targetplatform=Win64')
LINUX = ('Package Linux', 180, r'BuildCookRun .*?-targetplatform=Linux')
UPLOAD = ('Upload game', 300, r'wrangler deploy ')
PLANS = {
    'build': [LIGHTS, BROWSER],
    'ready:all': PACKS,
    'release:prepared': [('Check existing build', 8, r'run release:prepared'), CHECKS[0], CHECKS[-1], BOARD, UPLOAD, VERIFY],
    'release': [*CHECKS, LIGHTS, BROWSER, *PACKS, BOARD, UPLOAD, VERIFY],
    'release:client': [*CLIENT, UPLOAD, VERIFY],
    'release:client:check': [*CLIENT, ('Check game package', 45, r'wrangler deploy ')],
    'release:site': [*SITE, ('Upload website', 90, r'wrangler deploy ')],
    'release:site:check': [*SITE, ('Check website package', 30, r'wrangler deploy ')],
    'build:windows-x64': [WINDOWS],
    'build:linux-x64': [LINUX],
    'build:windows': [WINDOWS, LINUX],
    'build:mac-arm': [('Package Mac', 180, r'BuildCookRun .*?-targetplatform=Mac')],
}


class Progress:
    def __init__(self, scripts, started=None):
        self.steps = [(name, seconds, re.compile(pattern))
                      for script in scripts for name, seconds, pattern in PLANS[script]]
        self.started = time.time() if started is None else started
        self.since = self.started
        self.index = self.offset = 0
        self.detail = ''
        self.finished = None
        self.units = None
        self.reused = set()

    def _line(self, line, now):
        # publish.mjs includes its own elapsed clock on each command.
        marker = re.match(r'^\[[#.]+\] Step \d+ of \d+: (.*) \((\d+)m(\d+)s so far\)$', line)
        if marker:
            command, minutes, seconds = marker.groups()
            line = command
            now = min(now, self.started + int(minutes) * 60 + int(seconds))
        for index in range(self.index + 1, len(self.steps)):
            if self.steps[index][2].search(line):
                self.index, self.since = index, max(now, self.since)
                self.detail = ''
                self.units = None
                break
        if line.startswith('Reused checkpoint: '):
            stage = line.split(': ')[-1]
            names = {'browser': [LIGHTS[0], BROWSER[0]], 'low': [PACKS[0][0]],
                     'mid': [PACKS[1][0]], 'high': [PACKS[2][0]]}
            self.reused.update(names.get(stage, []))
        # Pack timers continue while the Admin tab is closed or in the background.
        timer = re.match(r'^(\d+) s: ', line)
        if timer and self.steps[self.index][0].endswith(' scenery'):
            self.since = max(self.started, min(self.since, now - int(timer[1])))
        upload = re.search(r'Uploaded (\d+) of (\d+) (?:assets|files)', line)
        if upload and self.steps[self.index][0].startswith('Upload'):
            done, count = map(int, upload.groups())
            if 0 <= done < count:
                self.units = (done, count)
                self.detail = upload[0]
                return
        room = re.match(r'^\[(\d+)/(\d+)\] world/', line)
        if room and self.steps[self.index][0] == LIGHTS[0]:
            number, count = map(int, room.groups())
            if 0 < number <= count:
                self.units = (number - 1, count)
                self.detail = f'Room {number} of {count} - ' + line.split('world/', 1)[1][:110]
                return
        if re.match(r'^\[\d+/\d+\] |^\d+ s: |^\d+m\d+s |^Uploaded \d+', line):
            self.detail = line[:160]

    def read(self, log, code):
        now = time.time()
        if self.finished is None:
            with log.open('rb') as stream:
                stream.seek(self.offset)
                for raw in stream:
                    if code is None and not raw.endswith(b'\n'):
                        break
                    self.offset += len(raw)
                    self._line(raw.decode('utf8', errors='replace').strip(), now)
            if code is not None:
                self.finished = now
        now = self.finished or now
        elapsed = max(0, round(now - self.started))
        current = max(0, round(now - self.since))
        durations = [seconds for _, seconds, _ in self.steps]
        budget = durations[self.index]
        # Overruns remain estimates. Never show completion before the worker exits.
        fraction = min(.95, current / budget)
        left = max(1, round(budget * (1 - fraction)))
        if self.units:
            done, count = self.units
            fraction = done / count
            if done:
                left = max(1, round(current * (count - done) / done))
        remaining = left + sum(durations[self.index + 1:])
        share = (sum(durations[:self.index]) + budget * fraction) / sum(durations)
        return {
            'steps': [name for name, _, _ in self.steps], 'index': self.index, 'reused': sorted(self.reused),
            'elapsed': elapsed, 'stepElapsed': current, 'detail': self.detail,
            'remaining': remaining if code is None else None,
            'overdue': not self.units and current >= budget, 'stepPercent': min(99, round(fraction * 100)),
            'percent': 100 if code == 0 else min(99, round(100 * share)),
        }
