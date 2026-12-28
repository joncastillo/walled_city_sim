"""Print every built file in dist/ that the release would refuse, one per line as "UNEXPECTED name". Exit 1 if any.

    python tools/rented-agents/allow_check.py

It is the same test as tools/publish.mjs makes, cut out of that file so it runs without releasing.
"""
import pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def refused(root=ROOT):
    text = (root / 'tools' / 'publish.mjs').read_text(encoding='utf-8')
    start, end = text.index("for (const path of readdirSync('dist'"), text.index("throw Error('Unexpected deploy file: ' + file)")
    setup = re.sub(r'^(run\(|checkTree\(\)|if \(keepReport\)).*$', '', text[text.index('const comparisons'):start], flags=re.M)
    script = root / '.local' / 'allow-check.mjs'
    script.parent.mkdir(exist_ok=True)
    # The copy lives in .local, so the release's own imports ('./name.mjs') are pointed back at tools.
    head = text[:text.index('const releaseEvery')].replace("from './", "from '../tools/")
    script.write_text(head + '\n' + setup + text[start:end] + "console.log('UNEXPECTED ' + file)\n}\n", encoding='utf-8')
    ran = subprocess.run('node .local/allow-check.mjs', shell=True, cwd=root, capture_output=True, text=True, encoding='utf-8', errors='replace')
    return (ran.stdout + ran.stderr).strip()


if __name__ == '__main__':
    found = refused()
    if found:
        print(found)
        sys.exit(1)
