"""Grade the screenshots in .local/light against photographic bands. Run from the repository root."""
import sys, glob
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from measure import metrics
DAY = dict(mean=(.38, .58, 25), p95=(.78, 1., 15), crush=(0, .06, 10), detail=(.07, .12, 5), warm=(0., .08, 10), sat=(.12, .28, 10), visible=(.65, .92, 10), hot=(0, .02, 10))
NIGHT = dict(mean=(.13, .28, 25), p95=(.45, .85, 15), crush=(0, .25, 15), visible=(.5, .85, 15), warm=(.04, .25, 10), detail=(.06, .11, 5), sat=(.15, .45, 10), hot=(0, .02, 20))
def grade(m, bands):
    total = got = 0
    for k, (lo, hi, w) in bands.items():
        d = max(lo - m[k], m[k] - hi, 0)
        got += w * (1 - min(1, d / max(hi - lo, .05)))
        total += w
    return 100 * got / total
if __name__ == '__main__':
    out = {}
    for f in sorted(glob.glob('.local/light/*.jpg')):
        name = f.replace('\\', '/').split('/')[-1][:-4]
        if name.count('-') < 2: continue
        cand, start, time = name.rsplit('-', 2)
        out.setdefault(cand, {})[start + '-' + time] = grade(metrics(f), DAY if time == 'day' else NIGHT)
    for cand, v in out.items():
        night = [s for k, s in v.items() if k.endswith('night')]
        day = [s for k, s in v.items() if k.endswith('day')]
        print(cand.ljust(14), 'day %.1f' % (sum(day) / len(day)), 'night %.1f' % (sum(night) / len(night)), 'all %.1f' % (sum(v.values()) / len(v)))
