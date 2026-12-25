"""Print every built file in dist/ that the release would refuse, one per line as "UNEXPECTED name". Exit 1 if any.

    python tools-project/rented-agents/allow_check.py

It is the same test as tools-project/publish.mjs makes, cut out of that file so it runs without releasing.
"""
import pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def refused():
    text = (ROOT / 'tools-project' / 'publish.mjs').read_text(encoding='utf-8')
    start, end = text.index("for (const path of readdirSync('dist'"), text.index("throw Error('Unexpected deploy file: ' + file)")
    setup = re.sub(r'^(run\(|checkTree\(\)|if \(keepReport\)).*$', '', text[text.index('const comparisons'):start], flags=re.M)
    script = ROOT / '.local' / 'allow-check.mjs'
    script.parent.mkdir(exist_ok=True)
    # The copy lives in .local, so the release's own imports ('./name.mjs') are pointed back at tools-project.
    head = text[:text.index('const releaseEvery')].replace("from './", "from '../tools-project/")
    script.write_text(head + '\n' + setup + text[start:end] + "console.log('UNEXPECTED ' + file)\n}\n", encoding='utf-8')
    ran = subprocess.run('node .local/allow-check.mjs', shell=True, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    return (ran.stdout + ran.stderr).strip()


if __name__ == '__main__':
    found = refused()
    if found:
        print(found)
        sys.exit(1)
