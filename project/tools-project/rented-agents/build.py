"""Build and check a commit on the rented build machine, so this PC's graphics card and memory stay free.

    python tools-project/rented-agents/build.py REF            check and build REF; exit 0 only if every step passes
    python tools-project/rented-agents/build.py REF --dist DIR  then bring the built site back into DIR
    python tools-project/rented-agents/build.py REF --bakes     then bring the re-baked light maps into this checkout
    python tools-project/rented-agents/build.py --setup         prepare the machine (once, or after changing build-server.sh)
    python tools-project/rented-agents/build.py --status        the last results kept on the machine

REF is a branch or commit that origin already has: push your work first, to any branch (for example check/my-session).
Steps, in order: tsc, check:modules, check:seams, npm run build (bakes the light maps first), the release's
allowed-file test. Builds queue up one behind another. Research photos are never on the machine.
Bringing files back is billed by the machine's host per gigabyte, so ask for --dist only when you release from it.
Needs APIKEY_VAST_AI in the environment and this PC's SSH key, as the other rented-agent tools do.
"""
import json, os, pathlib, subprocess, sys, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
# The Vast instance that builds (British Columbia: 56 cores, 125 GB, RTX 4060). Change it here when it is replaced.
MACHINE = os.environ.get('BUILD_MACHINE', '67668618')
REPO = 'https://github.com/joncastillo/walled_city_sim'
SSH = ['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15', '-o', 'StrictHostKeyChecking=accept-new']
SETUP = r'''
mkdir -p /workspace/build/results && cd /workspace/build && cat > build.sh && chmod +x build.sh
# The project's checks start "python"; this image has only python3.
command -v python > /dev/null || ln -s "$(command -v python3)" /usr/local/bin/python
# Headless Chrome draws on the graphics card only when told to use Vulkan; the checks start it through this.
printf '#!/bin/bash\nexec /usr/bin/google-chrome --use-angle=vulkan --enable-features=Vulkan --ignore-gpu-blocklist "$@"\n' > chrome-gpu && chmod +x chrome-gpu
pgrep -f "[b]uild-keeper" > /dev/null || nohup sh -c ': build-keeper; while true; do : > /workspace/busy; sleep 30; done' > /dev/null 2>&1 &
if [ ! -d game/.git ]; then
  git clone -q --filter=blob:none --no-checkout --depth 1 __REPO__ game && cd game && git sparse-checkout init --no-cone
  printf '/*\n!/docs-project/research/photos/\n!/project/docs-project/research/photos/\n' > .git/info/sparse-checkout
  git checkout -q
fi
echo "build machine ready: $(nproc) cores, $(free -g | awk '/Mem/{print $2}') GB"
'''


def target():
    ask = urllib.request.Request('https://console.vast.ai/api/v1/instances/', headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI']})
    found = [i for i in json.load(urllib.request.urlopen(ask, timeout=60)).get('instances', []) if str(i['id']) == MACHINE]
    if not found:
        sys.exit('The build machine %s is gone. Rent or choose another and set MACHINE in build.py.' % MACHINE)
    return SSH + ['-p', str(found[0]['ssh_port']), 'root@' + found[0]['ssh_host']]


def git(*words):
    return subprocess.run(['git', *words], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    ssh = target()
    if args[0] == '--setup':
        script = (HERE / 'build-server.sh').read_bytes().replace(b'\r', b'')
        return subprocess.run(ssh + [SETUP.replace('__REPO__', REPO)], input=script, timeout=1800).returncode
    if args[0] == '--status':
        return subprocess.run(ssh + ['cd /workspace/build/results && for f in $(ls -t *.log | head -8); do echo "$f $(grep -c "" $f) lines, ended: $(tail -n 1 $f | cut -c1-90)"; done'], timeout=120).returncode
    ref = args[0]
    commit = git('rev-parse', '--verify', '-q', ref + '^{commit}')
    if commit:
        git('fetch', '-q', 'origin')
        if not git('branch', '-r', '--contains', commit):
            sys.exit('Origin does not have %s yet. Push it first, to any branch: git push origin %s:refs/heads/check/NAME' % (commit[:9], commit[:9]))
    ran = subprocess.run(ssh + ['bash /workspace/build/build.sh ' + (commit or ref)], stdout=subprocess.PIPE, text=True, encoding='utf-8', errors='replace', timeout=3 * 3600)
    print(ran.stdout, end='')
    result = [line for line in ran.stdout.splitlines() if line.startswith('RESULT ')]
    if not result or not result[-1].startswith('RESULT ok'):
        return 1
    short = result[-1].split()[2]
    same = 'cd /workspace/build/game && [ "$(git rev-parse --short=9 HEAD)" = %s ] && ' % short
    if '--bakes' in args:
        packed = subprocess.run(ssh + [same + 'git status --porcelain | grep surface-light | cut -c4- | tar -czf - -T -'], stdout=subprocess.PIPE, timeout=1800).stdout
        if packed:
            subprocess.run(['tar', '-xzf', '-'], input=packed, cwd=ROOT.parent, check=True)
            print('light maps brought back:', git('status', '--porcelain').count('surface-light'))
    if '--dist' in args:
        place = pathlib.Path(args[args.index('--dist') + 1]).resolve()
        place.mkdir(parents=True, exist_ok=True)
        packed = subprocess.run(ssh + [same + 'if [ -d project/dist ]; then tar -C project -czf - dist; else tar -czf - dist; fi'], stdout=subprocess.PIPE, timeout=3600).stdout
        subprocess.run(['tar', '-xzf', '-', '--strip-components=1'], input=packed, cwd=place, check=True)
        print('built site brought back to', place, '(%.0f MB sent)' % (len(packed) / 1e6))
    return 0


if __name__ == '__main__':
    sys.exit(main())
