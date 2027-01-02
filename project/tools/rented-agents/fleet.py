"""Rented agents: machines labelled walledcity-fable, each running Claude Code with one model on its own objects.
See docs/scene-workflow.md, "Splitting work across rented agents". Keys come from the environment only.
  fleet.py status              what each machine is doing
  fleet.py setup               install tools and the checkout on machines that have none (runs in the background there)
  fleet.py start ID TASKFILE [MODEL]   give one machine its task and start Claude (token from CLAUDE_OAUTH_TOKEN, sent on
                               stdin, not stored). MODEL defaults to Fable; name sonnet for ordinary queue work
  fleet.py helper ID [off]     run the project's contributor helper on one machine in place of feeder batches: it takes
                               tasks from the job queue by itself. 'off' gives the machine back to the feeder
  fleet.py collect             copy every machine's commits, uncommitted work, status and shots to D:/dev/vast-backup/fable
  fleet.py tx2 [ID ...]        have machines send every finished task to the TX2 by themselves (send-patches.sh);
                               start does this too, so new machines need nothing
The checkout leaves out docs/research/photos: research photos never go to rented machines."""
import json, os, pathlib, subprocess, sys, tarfile, time, urllib.request, concurrent.futures, shlex
sys.stdout.reconfigure(encoding='utf-8', errors='replace')   # status lines from the machines may hold Chinese text
HERE = pathlib.Path(__file__).resolve().parent
ARCHIVED = "Original lane queue is archived. Use project/tools/city/areas/run.py status."

def lane_enabled():
    return os.environ.get("KOWLOON_LEGACY_QUEUE") == "lane-20261220"

STATE = next(p for p in HERE.parents if (p / 'package.json').exists()) / '.local' / 'fable-fleet'
BACKUP = pathlib.Path('D:/dev/vast-backup/fable')
REPO, LABEL, MODEL = 'https://github.com/joncastillo/walled_city_sim', 'walledcity-fable', 'claude-fable-5-2'
SSH = ['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15', '-o', 'StrictHostKeyChecking=accept-new']
CODEX_ENV = 'unset OPENAI_API_KEY CODEX_API_KEY; export CODEX_HOME=/workspace/codex PATH=/workspace/codex-cli/bin:$PATH; '
CODEX_SIGNED_IN = CODEX_ENV + 'test -s "$CODEX_HOME/auth.json" && timeout 8 codex login status 2>&1 | grep -qi "logged in using chatgpt"'

# Machines that run the contributor helper. They send their work through the service, so the feeder, the backup and
# pull.py leave them alone.
HELPERS = STATE / 'helpers.json'

def on_helper():
    return set(json.loads(HELPERS.read_text())) if HELPERS.exists() else set()

# These stems and endings also name helpers that were already running when
# the contributor service was updated. Keep the order in sync with api.js.
CREATURES = json.loads((HERE / 'creatures.json').read_text(encoding='ascii'))
WORDS = [stem for group in ('microbes', 'monsters', 'animals') for stem in CREATURES[group].values()]
TAILS = CREATURES['tails']
NAMES = HELPERS.with_name('names.json')

def country_code(i):
    import re
    code = str(i.get('geolocation') or '').split(',')[-1].strip().lower()
    return code if re.fullmatch('[a-z]{2}', code) else 'xx'


def known_names():
    return json.loads(NAMES.read_text(encoding='utf-8')) if NAMES.exists() else {}


def nickname(i, model, *, rotate=False, roster=None):
    """A stable mixed creature name, even if this PC has not seen the rental before."""
    import tempfile
    model = model.lower()
    key = '%s:%s' % (i['id'], model)
    prefix = '(vast-%s-%s) ' % (model, country_code(i))
    names = known_names() if roster is None else roster
    if not rotate and names.get(key, '').startswith(prefix):
        return names[key]
    # Scatter neighbouring rental numbers through the table. Try the next
    # combination if another PC or an older helper has taken the same name.
    start = (int(i['id']) * 0x9e3779b1) & 0xffffffff
    used = set(names.values())
    for offset in range(len(WORDS) * len(TAILS)):
        tail, word = divmod(start + offset, len(WORDS))
        name = prefix + WORDS[word] + TAILS[tail % len(TAILS)]
        if name not in used:
            break
    else:
        raise RuntimeError('All creature names are in use for this country and model.')
    names[key] = name
    if roster is None:
        NAMES.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode='w', dir=NAMES.parent, delete=False, encoding='utf-8') as out:
            json.dump(names, out, indent=1)
        pathlib.Path(out.name).replace(NAMES)
    return name


def machines():
    r = urllib.request.Request('https://console.vast.ai/api/v1/instances/', headers={'Authorization': 'Bearer ' + os.environ['APIKEY_VAST_AI']})
    return [i for i in json.load(urllib.request.urlopen(r, timeout=60)).get('instances', []) if i.get('label') == LABEL]

def ssh(i, cmd, data=None, timeout=300):
    target = SSH + ['-p', str(i['ssh_port']), 'root@' + i['ssh_host'], cmd]
    if data is None: return subprocess.run(target, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout)
    return subprocess.run(target, input=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout)

def send(i, local, remote, timeout=3600):
    """Copy one file to a machine, unless a file of the same size is already there. Used for the motion model."""
    size = pathlib.Path(local).stat().st_size
    if ssh(i, 'stat -c %%s %s 2>/dev/null' % remote, timeout=60).stdout.decode().strip() == str(size): return 'there'
    ssh(i, 'mkdir -p ' + remote.rsplit('/', 1)[0], timeout=60)
    with open(local, 'rb') as data:
        done = subprocess.run(SSH + ['-p', str(i['ssh_port']), 'root@' + i['ssh_host'], 'cat > %s.part && mv %s.part %s' % (remote, remote, remote)],
                              stdin=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout)
    return 'sent' if done.returncode == 0 else 'FAILED'

SETUP = r'''
mkdir -p /workspace/fable/out/shots; cd /workspace/fable
[ -e setup.started ] && { echo already started; exit; }
touch setup.started
cat > setup-all.sh <<'EOF'
#!/bin/bash
cd /workspace/fable
( while kill -0 $$ 2>/dev/null; do touch /workspace/busy; sleep 30; done ) &
bash /workspace/fable/setup-claude.sh
exec >> /workspace/fable/setup2.log 2>&1
# A second run after a failed install keeps the copy it has.
[ -d game/.git ] || git clone -q --filter=blob:none --no-checkout --depth 1 __REPO__ game
cd game || exit 1
git sparse-checkout init --no-cone
printf '/*\n!/docs/research/photos/\n!/project/docs/research/photos/\n' > .git/info/sparse-checkout
git rev-parse -q --verify fable-zone > /dev/null || { git checkout -q && git tag fable-base && git checkout -q -b fable-zone; }
npm ci --no-audit --no-fund > /workspace/fable/npm.log 2>&1 || npm ci --no-audit --no-fund >> /workspace/fable/npm.log 2>&1; echo npm $?
# Ready only with the tools in place: a machine without them would take work and lose it.
command -v claude > /dev/null && [ -d node_modules ] && { touch /workspace/fable/ready; echo READY; } || echo SETUP FAILED
EOF
nohup bash setup-all.sh > /dev/null 2>&1 &
echo started
'''
RUN = r'''#!/bin/bash
cd /workspace/fable/game
( while true; do touch /workspace/busy; sleep 30; done ) & HB=$!
trap 'kill $HB 2>/dev/null' EXIT
claude -p "$(cat /workspace/fable/task.md)" --permission-mode auto --model __MODEL__ 2>&1 | tee -a /workspace/fable/claude.log
'''
PROBE = r'''
echo "status $(cat /workspace/fable/ready 2>/dev/null && echo ready) claude=$(pgrep -xc claude) setup=$(tail -n 1 /workspace/setup.log 2>/dev/null | cut -c1-60) | $(tail -n 1 /workspace/fable/setup2.log 2>/dev/null)"
cd /workspace/fable/game 2>/dev/null && echo "commits $(git rev-list --count fable-base..HEAD 2>/dev/null) dirty $(git status --porcelain | wc -l)"
tail -n 3 /workspace/fable/out/status.txt 2>/dev/null
'''

def status():
    def one(i):
        try: return '%s %s %s $%.3f %s\n  %s' % (i['id'], str(i.get('geolocation')).split(',')[0], i.get('gpu_name'), i.get('dph_total') or 0, i.get('actual_status'), ssh(i, 'bash -s', PROBE.encode(), 60).stdout.decode('utf8', 'replace').strip().replace('\n', '\n  '))
        except Exception as e: return '%s %s unreachable %s' % (i['id'], i.get('actual_status'), type(e).__name__)
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        for line in ex.map(one, machines()): print(line)

def chosen():
    # setup, update and keep take machine ids after the command; none means all.
    only = sys.argv[2:] if len(sys.argv) > 1 and sys.argv[1] in ('setup', 'update', 'keep') else []
    return [m for m in machines() if not only or str(m['id']) in only]

def setup():
    tools = (HERE / 'setup-claude.sh').read_bytes().replace(b'\r', b'')
    def one(i):
        try:
            ssh(i, 'mkdir -p /workspace/fable && cat > /workspace/fable/setup-claude.sh', tools, 120)
            return '%s %s' % (i['id'], ssh(i, 'bash -s', SETUP.replace('__REPO__', REPO).encode(), 120).stdout.decode().strip())
        except Exception as e: return '%s not reachable yet (%s)' % (i['id'], type(e).__name__)
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        for line in ex.map(one, chosen()): print(line)

# Where rented machines send their patches, and the key that lets them add patch files and nothing else. Private:
# { "url": "https://...", "key": "..." }. Without the file machines send nothing by themselves.
TX2 = STATE / 'tx2-worker.json'

def sender(i):
    """Start, or start again, the loop that sends this machine's finished tasks to the TX2. Address and key go over
    SSH standard input and are kept on the machine in a file only root reads."""
    if not TX2.exists(): return 'no TX2 address on this PC'
    to = json.loads(TX2.read_text())
    ssh(i, 'cat > /workspace/fable/send-patches.sh', (HERE / 'send-patches.sh').read_bytes().replace(b'\r', b''), 60)
    # The old loop is stopped by its pid: a pkill by name would also hit this very command. The Git hooks send a
    # finished task the moment it is committed or merged.
    cmd = ('umask 077; read -r U; read -r K; printf "TX2_URL=%%s\\nTX2_KEY=%%s\\n" "$U" "$K" > /workspace/fable/tx2.env; P=/workspace/fable/send-patches.pid; '
           'for H in post-commit post-merge; do printf "#!/bin/sh\\nnohup bash /workspace/fable/send-patches.sh %(id)s once >> /workspace/fable/send-patches.log 2>&1 < /dev/null &\\n" '
           '> /workspace/fable/game/.git/hooks/$H; chmod +x /workspace/fable/game/.git/hooks/$H; done; '
           '[ -f $P ] && kill "$(cat $P)" 2>/dev/null; nohup bash /workspace/fable/send-patches.sh %(id)s >> /workspace/fable/send-patches.log 2>&1 < /dev/null & '
           'sleep 2; kill -0 "$(cat $P 2>/dev/null)" 2>/dev/null && echo sending || echo NOT sending' % {'id': i['id']})
    return ssh(i, cmd, (to['url'] + '\n' + to['key'] + '\n').encode(), 60).stdout.decode('utf8', 'replace').strip()

def tx2(*ids):
    def one(i):
        try: return '%s %s' % (i['id'], sender(i))
        except Exception as e: return '%s failed %s' % (i['id'], type(e).__name__)
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        for line in ex.map(one, [m for m in machines() if str(m['id']) not in on_helper() and (not ids or str(m['id']) in ids)]): print(line)

# A machine rented before 2026-12-25 destroys itself when idle without deleting its keys first. This puts the wipe
# script on it and makes its idle rule run the script. It is sent again with every task, because a machine that was
# stopped and started gets its old idle rule back.
ARM = r'''F=/root/idle_destroy.sh; changed=
# Some machines leave CONTAINER_ID and CONTAINER_API_KEY blank; read them from Vast's files (see onstart.sh).
grep -q vast_containerlabel $F 2>/dev/null || { sed -i '/^set -a; \. \/etc\/environment/a CONTAINER_ID=${CONTAINER_ID:-$(sed "s/^C\\.//" /root/.vast_containerlabel 2>/dev/null)}\nCONTAINER_API_KEY=${CONTAINER_API_KEY:-$(cat /root/.vast_api_key 2>/dev/null)}' $F && changed=1; }
grep -q wipe.sh $F 2>/dev/null || { sed -i 's|^    curl -s -X DELETE|    [ -f /root/wipe.sh ] \&\& bash /root/wipe.sh\n&|' $F && changed=1; }
[ -n "$changed" ] || { echo armed already; exit; }
pkill -f idle_destroy.sh; nohup bash $F > /var/log/idle_destroy.log 2>&1 < /dev/null &
echo armed
'''

def arm(i):
    wrote = ssh(i, 'cat > /root/wipe.sh.new && mv /root/wipe.sh.new /root/wipe.sh',
                (HERE / 'wipe.sh').read_bytes().replace(b'\r', b''), 60)
    if wrote.returncode:
        raise RuntimeError('Could not install credential cleanup')
    if ssh(i, 'cat > /root/destroy.sh', DESTROY.encode(), 60).returncode:
        raise RuntimeError('Could not install automatic shutdown')
    return ssh(i, 'bash -s', ARM.encode(), 60).stdout.decode('utf8', 'replace').strip()


# This runs in a dedicated SSH session, outside the helper and its logs.
CODEX_LOGIN = CODEX_ENV + r'''
set -eu
umask 077
test -s /root/wipe.sh && test -s /root/destroy.sh || { echo 'Credential cleanup is missing. Download again.'; exit 1; }
if ! command -v npm >/dev/null; then
    echo 'Node is still being installed. Wait for setup, then try again.'
    exit 1
fi
mkdir -p "$CODEX_HOME"
chmod 700 "$CODEX_HOME"
exec 9>"$CODEX_HOME/login.lock"
flock -n 9 || { echo 'A sign-in is already open. Finish it first.'; exit 1; }
if tmux -L helper ls >/dev/null 2>&1 || pgrep -f '[l]asttask.sh|[c]laude -p' >/dev/null; then
    echo 'This rental is working or shutting down. Refresh the fleet page.'
    exit 1
fi
if (''' + CODEX_SIGNED_IN + r'''); then
    echo 'Codex is already signed in.'
    exit 0
fi
printf '%s\n' 'forced_login_method = "chatgpt"' 'cli_auth_credentials_store = "file"' > "$CODEX_HOME/config.toml"
(while true; do touch /workspace/busy; sleep 30; done) 9>&- & HB=$!
trap 'kill "$HB" 2>/dev/null || true' EXIT
if [ ! -x /workspace/codex-cli/bin/codex ]; then
    timeout 180 npm install --global --prefix /workspace/codex-cli --no-audit --no-fund @openai/codex
fi
case "$1" in
    device) timeout 600 /workspace/codex-cli/bin/codex login --device-auth
            timeout 8 /workspace/codex-cli/bin/codex login status 2>&1 | grep -qi "logged in using chatgpt" ;;
    browser) timeout 600 /workspace/codex-cli/bin/codex login ;;
    *) exit 1 ;;
esac
'''


def codex_login(i):
    """Run device sign-in directly in the owner's terminal."""
    arm(i)
    target = SSH + ['-tt', '-p', str(i['ssh_port']), 'root@' + i['ssh_host'], 'bash -c ' + shlex.quote(CODEX_LOGIN) + ' login device']
    return subprocess.run(target, timeout=840).returncode


def prepare_codex(i):
    """Install the sign-in script on a ready, idle rental and pin its SSH host."""
    import re
    mid, host, port = str(i['id']), str(i.get('ssh_host') or ''), str(i.get('ssh_port') or '')
    # These three values go into both Windows and POSIX shell commands.
    if (not re.fullmatch('[0-9]{5,12}', mid) or not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}', host)
            or not re.fullmatch('[1-9][0-9]{0,4}', port) or int(port) > 65535):
        raise ValueError('Invalid sign-in details.')
    ready = ('{ test -f /workspace/fable/ready || test -f /workspace/fable/ready.helper; } && '
             '! tmux -L helper ls >/dev/null 2>&1 && ! pgrep -f "[l]asttask.sh|[c]laude -p" >/dev/null && ! (' + CODEX_SIGNED_IN + ')')
    if ssh(i, ready, timeout=40).returncode:
        raise RuntimeError('Refresh the fleet and choose a ready rental that needs sign-in.')
    arm(i)
    # Only the prepared rental has this path. The first connection above also
    # records its host key on the fleet PC. A stale download must not trust a new host.
    path = '/workspace/codex/login-' + mid + '.sh'
    install = ('set -eu; umask 077; mkdir -p /workspace/codex; chmod 700 /workspace/codex; '
               'temp=$(mktemp /workspace/codex/login.XXXXXX); cat > "$temp"; mv "$temp" ' + path)
    if ssh(i, install, CODEX_LOGIN.encode(), timeout=60).returncode:
        raise RuntimeError('Could not prepare this rental. Check its connection and try again.')
    return mid, host, port, path


LOGIN_SSH = '-o BatchMode=yes -o StrictHostKeyChecking=yes -o ForwardAgent=no -o ConnectTimeout=20 -o ServerAliveInterval=15'


def codex_download(i, platform, method):
    """Prepare a rental and return a launcher with no project or account credentials."""
    if platform not in ('windows', 'unix') or method not in ('device', 'browser'):
        raise ValueError('Invalid sign-in details.')
    mid, host, port, path = prepare_codex(i)
    options = LOGIN_SSH
    if method == 'browser':
        options += ' -T -o ExitOnForwardFailure=yes -L 127.0.0.1:1455:127.0.0.1:1455'
        prompt = 'Open the link from Codex on this computer. Keep this window open while signing in.'
    else:
        options += ' -tt'
        prompt = 'Open the link from Codex. Approve only the code shown here. Never share it.'
    args = f'{options} -p {port} root@{host} bash {path} {method}'
    title = f'Sign in to Codex on rental #{mid}'
    success = 'Sign-in complete. Return to the fleet page to see when the helper starts.'
    failed = 'Sign-in failed. Check SSH access on this computer and the rental status.'
    if platform == 'windows':
        script = f'''@echo off
setlocal
echo {title}
echo {prompt}
if not exist "%SystemRoot%\\System32\\OpenSSH\\ssh.exe" (
    echo This PC needs Windows OpenSSH Client.
    goto failed
)
"%SystemRoot%\\System32\\OpenSSH\\ssh.exe" {args}
if errorlevel 1 goto failed
echo {success}
pause
exit /b 0
:failed
echo {failed}
pause
exit /b 1
'''
        return 'cmd', script.replace('\n', '\r\n').encode('ascii')
    return 'sh', f'''#!/bin/sh
echo '{title}'
echo '{prompt}'
if ! ssh {args}; then
    echo '{failed}' >&2
    exit 1
fi
echo '{success}'
'''.encode('ascii')


def start(iid, taskfile, model=MODEL):
    if not lane_enabled():
        raise SystemExit(ARCHIVED)
    i = next(m for m in machines() if str(m['id']) == str(iid))
    try: sender(i); arm(i)
    except Exception: pass      # the task matters more; pull.py still fetches over SSH
    token = ''.join(os.environ['CLAUDE_OAUTH_TOKEN'].split())
    ssh(i, 'cat > /workspace/fable/task.md', pathlib.Path(taskfile).read_bytes().replace(b'\r', b''), 120)
    ssh(i, 'cat > /workspace/fable/run.sh && chmod +x /workspace/fable/run.sh', RUN.replace('__MODEL__', model).encode(), 120)
    cmd = ('read -r CLAUDE_CODE_OAUTH_TOKEN; export CLAUDE_CODE_OAUTH_TOKEN CLAUDE_CONFIG_DIR=/workspace/claude-fable IS_SANDBOX=1; '
           '[ -f /workspace/fable/ready ] || { echo not ready; exit; }; tmux -L fable ls >/dev/null 2>&1 && { echo already running; exit; }; '
           # How long the status file is when the job begins: the merge page tells by it what a stopped job had finished.
           '{ wc -l < /workspace/fable/out/status.txt || echo 0; } > /workspace/fable/job.lines 2>/dev/null; '
           'tmux -L fable new -d /workspace/fable/run.sh; sleep 8; tmux -L fable ls >/dev/null 2>&1 && echo started || { echo stopped at once; tail -n 3 /workspace/fable/claude.log; }')
    print(iid, ssh(i, cmd, (token + '\n').encode(), 120).stdout.decode('utf8', 'replace').strip())

# The commits themselves come through pull.py's git fetch, which moves only what is new. This backup carries what git
# does not hold yet, and of the out folder only what the PC uses (status lines, lists, texture requests, the shots
# folder) and only files changed since the last backup. Workers keep a gigabyte of trial screenshots in other
# folders of out; those stay on the machine. Vast bills for data.
COLLECT = ('cd /workspace/fable/game || exit 3; t=$(mktemp -d); mkdir $t/patches; git diff --binary HEAD > $t/uncommitted.diff; '
           'git ls-files --others --exclude-standard | grep -v "^node_modules/\\|^\\.local/" > $t/new-files; tail -c 200000 /workspace/fable/claude.log > $t/claude-tail.log 2>/dev/null; '
           'cd /workspace/fable; touch .sending; find out -type f -size -5M \\( -name "*.txt" -o -name "*.json" -o -path "out/shots/*" \\) $([ -f .sent ] && echo "-newer .sent") > $t/small; '
           'tar czf - --ignore-failed-read -C $t patches uncommitted.diff claude-tail.log -C /workspace/fable -T $t/small -C /workspace/fable/game -T $t/new-files; mv /workspace/fable/.sending /workspace/fable/.sent; rm -rf $t')

def collect(*ids):
    """Back up every feeder machine, or only the ones named. Returns one line a machine; a failed one says FAILED."""
    def one(i):
        d = BACKUP / str(i['id']); d.mkdir(parents=True, exist_ok=True)
        f = d / ('%s.tar.gz' % time.strftime('%m%d-%H%M%S'))
        try:
            r = ssh(i, COLLECT, timeout=600)
            data = r.stdout[r.stdout.find(b'\x1f\x8b'):]
            f.write_bytes(data)
            with tarfile.open(f) as t: names = t.getnames()
            latest = d / 'latest'
            # Old patch files would mix with a new series after the base moves.
            for old in (latest / 'patches').glob('*.patch') if (latest / 'patches').exists() else []: old.unlink()
            with tarfile.open(f) as t: t.extractall(latest, filter='data')
            return '%s patches %d files %d bytes %d' % (i['id'], sum(n.endswith('.patch') for n in names), len(names), len(data))
        except Exception as e:
            f.unlink(missing_ok=True)
            try: ssh(i, 'rm -f /workspace/fable/.sent', timeout=40)      # so the next backup sends everything again
            except Exception: pass
            return '%s FAILED %s' % (i['id'], str(e)[:120])
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        lines = list(ex.map(one, [m for m in machines() if str(m['id']) not in on_helper() and (not ids or str(m['id']) in ids)]))
    print('\n'.join(lines))
    return lines

def run_all(text, timeout=300):
    def one(i):
        try: return '%s %s' % (i['id'], ssh(i, 'bash -s', text.encode(), timeout).stdout.decode('utf8', 'replace').strip()[-300:])
        except Exception as e: return '%s failed %s' % (i['id'], type(e).__name__)
    with concurrent.futures.ThreadPoolExecutor(10) as ex:
        for line in ex.map(one, chosen()): print(line)

# An hour of the busy mark, so the idle rule does not destroy a machine that is waiting for its task.
KEEP = "pkill -f 'touch /workspace/busy' ; nohup sh -c 'sleep 5; n=0; while [ $n -lt 1440 ] && { pgrep -f \"[c]laude -p\" >/dev/null || [ $n -lt 60 ]; }; do touch /workspace/busy; sleep 30; n=$((n+1)); done' >/dev/null 2>&1 & echo kept"
# Bring the checkout to the newest main (or the branch named in FLEET_BRANCH) and make that the base the patches are
# counted from. Only for a machine whose commits are all merged: its own commits are left behind.
BRANCH = os.environ.get('FLEET_BRANCH', 'main')
UPDATE = ("cd /workspace/fable/game && printf '%s\\n' '!/project/docs/research/photos/' | git sparse-checkout add --stdin "
          "&& git fetch -q --depth 1 origin " + BRANCH + " && git checkout -q -B fable-zone FETCH_HEAD && git tag -f fable-base >/dev/null "
          "&& (git diff --quiet HEAD@{1} HEAD -- package-lock.json 2>/dev/null || npm ci --no-audit --no-fund >/dev/null 2>&1); git log -1 --format=%h; ls docs/research/photos 2>/dev/null | wc -l")

HELPER_RUN = r'''#!/bin/bash
# The project's contributor helper on a rented machine. The busy mark lives only as long as the helper does:
# with no task left the helper ends, and 20 idle minutes later the machine destroys itself.
cd /workspace/helper
( while true; do touch /workspace/busy; sleep 30; done ) & HB=$!
trap 'kill $HB 2>/dev/null' EXIT
while true; do
  python3 contribute.py work --key "$HELPER_KEY" --yes --tool __TOOL__ __MODEL_FLAG__--no-limit --send direct --agents 1 --minutes 120 --stop-when-empty 2>&1 | tee -a /workspace/helper/helper.log
  # 75: the AI's limit is reached and the helper does not wait it out by itself.
  [ "${PIPESTATUS[0]}" = 75 ] || break
  if [ "__ON_LIMIT__" = destroy ]; then
    # Wiped and destroyed, outside tmux because the wipe ends tmux.
    setsid nohup bash /root/destroy.sh > /var/log/destroy.log 2>&1 < /dev/null &
    break
  fi
  echo "At the AI limit: the machine is kept and tries again in 15 minutes." | tee -a /workspace/helper/helper.log
  sleep 900
done
'''
DESTROY = r'''set -a; . /etc/environment 2>/dev/null; set +a
ID=${CONTAINER_ID:-$(sed 's/^C\.//' /root/.vast_containerlabel 2>/dev/null)}
KEY=${CONTAINER_API_KEY:-$(cat /root/.vast_api_key 2>/dev/null)}
sleep 20; bash /root/wipe.sh || exit 1
curl -s -X DELETE -H "Authorization: Bearer $KEY" https://console.vast.ai/api/v0/instances/$ID/
'''

def prepare_spare(iid):
    """Stage private CPU tools after sign-in without delaying the helper or rotating its key."""
    try:
        STATE.mkdir(parents=True, exist_ok=True)
        with (STATE / 'cpu-install.log').open('ab') as log:
            subprocess.Popen([sys.executable, str(HERE / 'spare_install.py'), str(int(iid))],
                             stdin=subprocess.DEVNULL, stdout=log, stderr=log, cwd=HERE,
                             creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    except OSError as exc:
        print(iid, 'spare CPU setup unavailable:', type(exc).__name__)


def helper(iid, switch='on', model='sonnet', on_limit='destroy'):
    """Run the contributor helper on one machine in place of the feeder's batches. 'off' gives it back to the feeder."""
    if switch != 'off' and not lane_enabled():
        raise SystemExit(ARCHIVED)
    i = next(m for m in machines() if str(m['id']) == str(iid))
    say = lambda done: print(iid, done.stdout.decode('utf8', 'replace').strip())
    if switch == 'off':
        HELPERS.write_text(json.dumps(sorted(on_helper() - {str(iid)})))
        return say(ssh(i, 'tmux -L helper kill-server 2>/dev/null; [ -f /workspace/fable/ready.helper ] && mv /workspace/fable/ready.helper /workspace/fable/ready; echo back on the feeder', timeout=60))
    astra = model == 'astra'
    busy = 'tmux -L helper ls >/dev/null 2>&1 && echo helper || pgrep -f "[c]laude -p" >/dev/null'
    check = ssh(i, busy, timeout=30)
    if not check.returncode:
        running = b'helper' in check.stdout.splitlines()
        print(iid, 'already running' if running else 'busy with a batch, not started')
        if running:
            prepare_spare(iid)
        return running
    if astra and ssh(i, CODEX_SIGNED_IN, timeout=20).returncode:
        print(iid, 'GPT Astra needs a ChatGPT sign-in on this rental.')
        return False
    token = '' if astra else ''.join(os.environ['CLAUDE_OAUTH_TOKEN'].split())
    sys.path.insert(0, str(HERE.parent / 'contribute'))
    import owner
    arm(i)
    # The internal name stays vast-ID-country. Only the nickname is public.
    account = {'vast_id': str(iid), 'country': country_code(i), 'nick': nickname(i, model)}
    try:
        made = owner.call('POST', 'machines', account)
    except SystemExit as error:
        if str(error).startswith('409:'):
            account['nick'] = nickname(i, model, rotate=True)
        elif 'A nickname looks like Vast Poland' in str(error):
            # A fleet update can reach this PC before the public Worker is released.
            del account['nick']
        else:
            raise
        made = owner.call('POST', 'machines', account)
    script = HELPER_RUN.replace('__ON_LIMIT__', on_limit).replace('__TOOL__', 'codex' if astra else 'claude')
    script = script.replace('__MODEL_FLAG__', '' if astra or model == 'sonnet' else '--model ' + shlex.quote(model) + ' ')
    ssh(i, 'mkdir -p /workspace/helper && cat > /workspace/helper/run.sh && chmod +x /workspace/helper/run.sh', script.encode(), 60)
    HELPERS.write_text(json.dumps(sorted(on_helper() | {str(iid)})))
    # The feeder skips a machine without the ready mark, so the machine never holds a batch and a helper task at once.
    auth = (CODEX_ENV + 'unset CLAUDE_CODE_OAUTH_TOKEN; ' if astra else
            'read -r CLAUDE_CODE_OAUTH_TOKEN; export CLAUDE_CODE_OAUTH_TOKEN CLAUDE_CONFIG_DIR=/workspace/claude-fable; ')
    cmd = (auth + 'read -r HELPER_KEY; export HELPER_KEY IS_SANDBOX=1; '
           'pgrep -f "[c]laude -p" >/dev/null && { echo busy with a batch, not started; exit; }; tmux -L helper ls >/dev/null 2>&1 && { echo already running; exit; }; '
           '[ -f /workspace/fable/ready ] && mv /workspace/fable/ready /workspace/fable/ready.helper; '
           'curl -fsSL -o /workspace/helper/contribute.py https://kowloon.joncastillo.dev/contribute.py || { echo no helper script; exit; }; '
           'printf "%s\\n" > /workspace/helper/model; tmux -L helper new -d /workspace/helper/run.sh; sleep 12; '
           'tmux -L helper ls >/dev/null 2>&1 && echo started as %s || { echo stopped at once; tail -n 5 /workspace/helper/helper.log; }'
           % (shlex.quote(model), shlex.quote(made.get('nick') or nickname(i, model))))
    data = made['key'] + '\n' if astra else token + '\n' + made['key'] + '\n'
    result = ssh(i, cmd, data.encode(), 120)
    say(result)
    started = result.returncode == 0 and any(line.startswith((b'started as ', b'already running')) for line in result.stdout.splitlines())
    if started:
        prepare_spare(iid)
    return started

cmd = sys.argv[1] if len(sys.argv) > 1 else 'status'
{'status': status, 'setup': setup, 'collect': lambda: collect(*sys.argv[2:]), 'keep': lambda: run_all(KEEP, 60), 'update': lambda: run_all(UPDATE, 900), 'start': lambda: start(*sys.argv[2:5]), 'tx2': lambda: tx2(*sys.argv[2:]), 'helper': lambda: helper(*sys.argv[2:4])}[cmd]()
