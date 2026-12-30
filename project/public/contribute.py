#!/usr/bin/env python3
"""Share spare Claude Code or Codex tokens with the Kowloon Walled City project.

    python contribute.py              set up on first use, then do one task
    python contribute.py start        be a helper that your contributions page steers: no questions, it takes tasks by
                                      itself or only the ones you pick there, and pauses when you press Pause
    python contribute.py work         keep taking tasks until your budget is reached or you press Ctrl+C,
                                      with as many agents side by side as this computer suits (or --agents N)
    python contribute.py --tasks 3    do up to three tasks
    python contribute.py check        test that everything needed is installed and signed in
    python contribute.py choose       choose again which AI works, your weekly budget and how work is sent
    python contribute.py status       show your budget and what you shared this week
    python contribute.py page         open your contributions page

The script is a worker. It takes one task from the project's queue, lets your own Claude Code or Codex
do it in a private copy of the repository, and sends the changes back for the owner to review.
It reports what this computer has (memory, graphics card, free disk, Blender) so it is only handed work it can do.

Your work is always sent as a patch. The script downloads the project's text and code before every task
and sends the finished work straight to the project's server. Contributors do not push code.

Your AI login and keys never leave this computer. Nothing is installed and no admin rights are needed.
The agent may only read and edit files inside that private copy. You see each task before it starts.
Needs Python 3.8 or newer and Claude Code or Codex already signed in. Git is not needed.
It also needs a key that links it to your account. Sign in on the website, open Your contributions and press
Connect this computer. Copy the line it shows and run it.
Everything it keeps is in the folder .kowloon-contribute in your home folder. Delete it to undo.
"""
import argparse, builtins, datetime, difflib, fnmatch, hashlib, json, os, platform, re, shutil, ssl, subprocess, sys, threading, time, urllib.error, urllib.parse, urllib.request, uuid, webbrowser
from contextlib import contextmanager
from importlib.util import find_spec
from pathlib import Path
from typing import NoReturn

# This helper does not write TLS session secrets to a debug log.
os.environ.pop('SSLKEYLOGFILE', None)

SITE = os.environ.get('CONTRIBUTE_URL', 'https://kowloon.joncastillo.dev').rstrip('/')
REPO = os.environ.get('CONTRIBUTE_REPO', 'https://github.com/joncastillo/walled_city_sim.git')
HOME = Path(os.environ.get('CONTRIBUTE_HOME') or Path.home() / '.kowloon-contribute').expanduser().resolve()
# Several agents can work side by side. Each is its own run of this script with a slot number and its own copy.
SLOT = int(os.environ.get('CONTRIBUTE_SLOT') or 0)
SAVED, COPY = HOME / 'account.json', HOME / ('walled_city_sim' if SLOT < 2 else 'walled_city_sim-%s' % SLOT)
# Without git, the script keeps the project's files as downloaded in KEPT and lets the agent work in COPY.
KEPT = HOME / ('files-as-sent' if SLOT < 2 else 'files-as-sent-%s' % SLOT)
GITHUB = 'https://github.com/'
# On a Mac or Linux the program is python3. Every message names the one this computer has.
RUN = 'python contribute.py' if os.name == 'nt' else 'python3 contribute.py'
# Where the AI tools live on a Mac or Linux when the terminal's own search does not find them.
PLACES = ['~/.local/bin', '~/.claude/local', '/opt/homebrew/bin', '/usr/local/bin', '~/.npm-global/bin']
# Folders an agent may fill that are never part of the work.
SKIP = ['.git', 'node_modules', '__pycache__', 'dist', '.local', '.wrangler', '.venv', '.claude', '.codex']
MOST = 8
# Pictures, models and sound stay out of the copy. Agent tasks change text and code.
HEAVY = 'glb png webp jpg jpeg mp3 mp4 bin hdr exr ktx2 blend woff2 pdf zip'.split()
# The two choices: the label shown, the model asked for, where to get the tool and how to sign in.
TOOLS = {
    'claude': {'label': 'Claude Sonnet (via Claude Code CLI)', 'program': 'Claude Code', 'model': 'sonnet',
               'install': 'https://code.claude.com/docs', 'login': 'claude auth login'},
    'codex': {'label': 'GPT Astra (via Codex CLI)', 'program': 'Codex', 'model': 'gpt-6.3-astra',
              'install': 'https://developers.openai.com/codex/cli', 'login': 'codex login'},
}
# Codex reports tokens but no price. These are GPT Astra API prices in US dollars per million tokens:
# fresh input, cached input, output. Claude Code reports its own price.
ASTRA = (8, .40, 40)
WAIT = 300
# How often a helper that the page steers asks for a task while it has none.
ASK = 60
REVIEW_LIMIT = 10
# How often a running helper tells the service that it is still there.
BEAT = 60
# One name for this run of the helper, so the page can show how long it has run and what it gave. Agents side by side share it.
SESSION = os.environ.get('CONTRIBUTE_SESSION') or uuid.uuid4().hex
# The last waiting message shown, so the same line is not printed every minute.
SAID = ''
TURN = 0
# What each AI last said about the person's own allowance: for every window, the percent used and when it starts again.
# It goes to the person's page with each sign of life, for the dials there.
LIMITS = {}
# Each sign of life checks the task in hand. If it was returned or reassigned, the AI stops.
IN_HAND = {'task': ''}
# The AI's own usage limit while the helper waits for it: kind 'session' (five hours) or 'week', and when it resets.
LIMIT = {'kind': '', 'resets': 0}
# Who this helper works for, so a wait for a limit can read the settings on their page.
ME = {}
# How the script ends when the weekly limit is reached and the page says not to wait. A rented machine reads it.
SPENT = 75
# A 5-hour limit that resets within this many seconds is waited out. A later one ends the run. The retry comes this
# long after the reset.
NEAR, AFTER = 3600, 120
GIVEN_UP = threading.Event()
STOPPED = threading.Event()
LOG = HOME / ('last-run%s.txt' % ('-%s' % SLOT if SLOT > 1 else ''))
# Finished work waits here until the site has it. SEND_MINUTES is how long a run keeps trying before it moves on.
OUTBOX, SEND_MINUTES = HOME / 'outbox', 20
PROMPT = """You are helping the open Kowloon Walled City project, in this copy of its repository, as an outside volunteer.
Do the task below and nothing else. Follow AGENTS.md. Read and change files only inside this folder.
Kowloon-specific files live under project/. Shared workflows are in agentic_workflows/.
The helper starts with the text and code. For visual work, follow the task's capture instructions.
Do not use git, commit, push or open a pull request. Your changes are collected as a patch for the owner to review.
When you finish, reply with a short summary of what you changed and anything you could not check.

Task: {title}

{brief}
"""
RESOLVE = """The project's main branch changed while you worked, and these files now hold merge conflicts:

{files}

Each conflict is marked with lines that start with <<<<<<<, ======= and >>>>>>>.
Edit those files so that both changes are kept wherever they can be, and remove every marker line.
Change nothing else. Reply with one sentence on what you did.
"""


def print(*words, **how):
    """Print as usual, with the command this computer uses in place of "python contribute.py"."""
    builtins.print(*(word.replace('python contribute.py', RUN) if isinstance(word, str) else word for word in words), **how)


def stop(*lines) -> NoReturn:
    """End with a plain message the person can act on."""
    sys.exit(('\n' + '\n'.join(lines)).replace('python contribute.py', RUN))


class Trouble(SystemExit):
    """The site or the line to it failed for now. One command ends with the message; a long run waits and tries again."""


def trust_the_mac_list():
    """Python from python.org on a Mac comes without its list of trusted sites, so every request would fail.

    The Mac keeps a list of its own. Use that one when Python has none.
    """
    listed = '/etc/ssl/cert.pem'
    if sys.platform != 'darwin' or not os.path.exists(listed):
        return
    try:
        if not ssl.create_default_context().cert_store_stats()['x509_ca']:
            trusted = ssl.create_default_context(cafile=listed)
            urllib.request.install_opener(urllib.request.build_opener(urllib.request.HTTPSHandler(context=trusted)))
    except (OSError, ssl.SSLError):
        pass


def find(name):
    """The path of a program: where the terminal finds it, or one of the usual places on a Mac or Linux."""
    found = shutil.which(name)
    if found or os.name == 'nt':
        return found
    for place in PLACES:
        spot = Path(place).expanduser() / name
        if spot.is_file() and os.access(str(spot), os.X_OK):
            return str(spot)
    return None


def call(method, path, token=None, body=None, files=None, may_fail=False):
    """One request to the contributor service. Returns the status and the answer."""
    headers, data = {'user-agent': 'kowloon-contribute/2'}, None
    if token:
        headers['authorization'] = 'Bearer ' + token
    if files is not None:
        edge, parts = uuid.uuid4().hex, []
        for key, value in (body or {}).items():
            parts.append(('--%s\r\ncontent-disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (edge, key, value)).encode())
        for key, (name, content) in files.items():
            parts.append(('--%s\r\ncontent-disposition: form-data; name="%s"; filename="%s"\r\n'
                          'content-type: application/octet-stream\r\n\r\n' % (edge, key, name)).encode() + content + b'\r\n')
        data = b''.join(parts) + ('--%s--\r\n' % edge).encode()
        headers['content-type'] = 'multipart/form-data; boundary=' + edge
    elif body is not None:
        data, headers['content-type'] = json.dumps(body).encode(), 'application/json'
    request = urllib.request.Request(SITE + '/api/contribute/' + path, data, headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=180) as found:
            return found.status, json.load(found)
    except urllib.error.HTTPError as error:
        try:
            answer = json.load(error)
        except ValueError:
            answer = {'error': 'The site answered %s' % error.code}
        if error.code == 401 and token and not may_fail:
            stop('Cannot sign in to %s: the key that links this computer to your account was not accepted.' % SITE,
                 'Get a new one: sign in at %s/progress/contributions.html and press "Connect this computer".' % SITE,
                 'Then run: python contribute.py --key YOUR_KEY')
        if error.code == 403:
            stop('Cannot sign in to %s: %s.' % (SITE, answer.get('error', 'this account is blocked')))
        return error.code, answer
    except (urllib.error.URLError, OSError) as error:
        raise Trouble('\nCannot reach %s: %s\nCheck your internet connection and try again.' % (SITE, getattr(error, 'reason', error)))
    except ValueError:
        raise Trouble('\n%s gave an answer that could not be read.' % SITE)


def probe(name):
    """Is the tool here and signed in? Returns its path and, when it cannot be used, the reason."""
    tool, path = TOOLS[name], find(name)
    if not path:
        return None, 'Cannot find %s on this computer. Install it from %s and run this script again.' % (tool['program'], tool['install'])
    try:
        done = subprocess.run([path, 'auth', 'status'] if name == 'claude' else [path, 'login', 'status'], capture_output=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return path, ''
    said = (done.stdout + done.stderr).decode(errors='replace')
    if name == 'claude':
        try:
            signed = bool(json.loads(said).get('loggedIn'))
        except ValueError:
            # An older Claude Code has no status command. The task run reports a sign-in problem instead.
            signed = True
    else:
        signed = done.returncode == 0 and 'not logged in' not in said.lower()
    return path, '' if signed else '%s cannot log in: it is installed but not signed in. Run "%s", then run this script again.' % (tool['program'], tool['login'])


def cgroup(path, *alternates, root=Path('/sys/fs/cgroup')):
    """Support both current Linux rentals and the older split controllers."""
    for name in (path, *alternates):
        try:
            return (root / name).read_text().strip()
        except OSError:
            pass
    return ''


def container_limits(cores, ram, free, read=cgroup):
    """A container can see every CPU and byte of RAM on its host."""
    budget = read('cpu.max').split()
    if not budget:
        budget = [read('cpu/cpu.cfs_' + part, 'cpu,cpuacct/cpu.cfs_' + part)
                  for part in ('quota_us', 'period_us')]
    if len(budget) == 2 and all(n.isdigit() and int(n) > 0 for n in budget):
        cores = min(cores, int(budget[0]) / int(budget[1]))
    limit = read('memory.max', 'memory/memory.limit_in_bytes')
    used = read('memory.current', 'memory/memory.usage_in_bytes')
    if limit.isdigit() and 0 < int(limit) < 2 ** 60:
        ram = min(ram, int(limit))
        if used.isdigit():
            free = min(free, max(0, int(limit) - int(used)))
    return cores, ram, min(ram, free)


def gpu_memory(smi):
    """Report one card. Never add together memory from separate devices."""
    current = ('', 0, 0)
    if not smi:
        return current
    try:
        cards = subprocess.run([smi, '--query-gpu=name,memory.total,memory.free', '--format=csv,noheader,nounits'],
                               capture_output=True, timeout=8).stdout.decode(errors='replace')
        for line in cards.splitlines():
            try:
                name, size, free = line.rsplit(',', 2)
                if int(free) > current[2] or int(free) == current[2] and int(size) > current[1]:
                    current = (name.strip(), int(size), int(free))
            except ValueError:
                continue
    except (OSError, subprocess.TimeoutExpired):
        pass
    return current


def hardware():
    """What this computer has, so the queue only hands over work it can do. Sizes are whole gigabytes."""
    ram = free = 0
    try:
        if os.name == 'nt':
            import ctypes

            class Memory(ctypes.Structure):
                _fields_ = [('size', ctypes.c_ulong), ('load', ctypes.c_ulong)] + [(name, ctypes.c_ulonglong) for name in 'total free page pagefree virtual virtualfree extended'.split()]
            memory = Memory()
            memory.size = ctypes.sizeof(Memory)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(memory))
            ram, free = memory.total, memory.free
        elif sys.platform == 'darwin':
            ram = int(subprocess.run(['sysctl', '-n', 'hw.memsize'], capture_output=True, timeout=20).stdout or 0)
            free = ram // 2
        else:
            ram, free = os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES'), os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_AVPHYS_PAGES')
    except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
        pass
    cores = os.cpu_count() or 1
    if sys.platform.startswith('linux'):
        try:
            cores = len(os.sched_getaffinity(0))
            available = next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines()
                             if line.startswith('MemAvailable:'))
            free = int(available) * 1024
        except (OSError, AttributeError, ValueError, StopIteration):
            pass
        cores, ram, free = container_limits(cores, ram, free)
    gpu, vram, vram_free = gpu_memory(shutil.which('nvidia-smi'))
    HOME.mkdir(parents=True, exist_ok=True)
    has = {'os': platform.system(), 'cores': int(cores), 'ram': ram // 2 ** 30, 'free': free // 2 ** 30,
           'gpu': gpu, 'vram': round(vram / 1024), 'vramFree': vram_free // 1024,
           'disk': shutil.disk_usage(str(HOME)).free // 2 ** 30,
           'programs': [name for name in ('blender', 'node', 'python', 'git', 'ffmpeg')
                        if name == 'python' or shutil.which(name)]}
    has['programs'].extend(name for name in ('onnxruntime', 'numpy', 'scipy') if find_spec(name))
    # An agent thinks in the cloud, but its tool, its copy of the project and the commands it runs live here.
    # So: one agent for every 4 processor cores, every 4 GB of free memory and every 2 GB of free disk. More than 8 only meets the AI provider's rate limits.
    has['agents'] = max(1, min(has['cores'] // 4, has['free'] // 4, has['disk'] // 2, MOST))
    return has


def describe(has):
    card = '%s with %s GiB (%s GiB free)' % (has['gpu'], has['vram'], has['vramFree']) if has['gpu'] else 'no NVIDIA graphics card'
    return '%s, %s cores, %s GiB memory (%s GiB free), %s, %s GiB free disk, programs: %s. Suits %s at once.' % (
        has['os'], has['cores'], has['ram'], has['free'], card, has['disk'], ', '.join(has['programs']), '1 agent' if has['agents'] == 1 else '%s agents' % has['agents'])


def tick(found, chosen):
    """Ask which AI may work. When both are ready the person picks one of them or both. Returns the chosen tools."""
    names = list(TOOLS)
    ready = [name for name in names if not found[name][1]]
    for name in names:
        if found[name][1]:
            print('\n%s cannot work yet. %s' % (TOOLS[name]['label'], found[name][1]))
    if len(ready) == 1:
        print('\n%s is ready and will do the work.' % TOOLS[ready[0]]['label'])
        return ready
    before = [name for name in chosen if name in ready]
    usual = str(names.index(before[0]) + 1) if len(before) == 1 else '3'
    print('\nBoth are ready on this computer. Which AI may work for the project?')
    for number, name in enumerate(names, 1):
        print('  %s. %s' % (number, TOOLS[name]['label']))
    print('  3. Both, taking turns')
    while True:
        typed = input('Type 1, 2 or 3 and press Enter [%s]: ' % usual).strip().lower() or usual
        if typed in ('1', '2'):
            return [names[int(typed) - 1]]
        if typed in ('3', 'both'):
            return names
        print('Type 1, 2 or 3.')


def ask_budget():
    """No limit, a number of tokens, or a number of US dollars at list prices, each week."""
    print('\nHow much would you like to share each week?\n  1  No limit\n  2  A number of AI tokens\n  3  A number of US dollars, counted at list prices')
    while True:
        kind = input('Choose 1, 2 or 3 [2]: ').strip() or '2'
        if kind == '1':
            return {}
        if kind in ('2', '3'):
            break
    while True:
        typed = input('AI tokens each week [1000000]: ' if kind == '2' else 'US dollars each week [5]: ').strip().replace(',', '').lstrip('$')
        try:
            amount = float(typed) if typed else (1000000 if kind == '2' else 5)
        except ValueError:
            amount = 0
        if amount > 0:
            return {'weekly_cap': int(amount)} if kind == '2' else {'weekly_usd': amount}
        print('Type a number above zero.')


def ask_send():
    # Contributors only send patches. There is no choice to make.
    return 'direct'


def budget_from(args):
    """The budget set on the command line, or None when it was not set there."""
    if args.no_limit:
        return {}
    if args.weekly_usd is not None:
        return {'weekly_usd': args.weekly_usd}
    if args.weekly_tokens is not None:
        return {'weekly_cap': args.weekly_tokens}
    return None


def budget_words(me):
    if me.get('weekly_usd'):
        return 'US$%.2f of US$%.2f used this week' % (me.get('usd_this_week', 0), me['weekly_usd'])
    if me.get('weekly_cap'):
        return '%s of %s AI tokens used this week' % (format(me.get('used_this_week', 0), ','), format(me['weekly_cap'], ','))
    return 'no weekly limit, %s AI tokens used this week' % format(me.get('used_this_week', 0), ',')


def save(me):
    HOME.mkdir(parents=True, exist_ok=True)
    SAVED.write_text(json.dumps(me, indent=1))
    try:
        SAVED.chmod(0o600)
    except OSError:
        pass
    return me


def account(args):
    """The saved account. Its key is made on the website and stays in your home folder."""
    asking, budget = sys.stdin.isatty() and not args.yes, budget_from(args)
    # A saved key the site no longer takes is asked for again here, in the same window.
    typing = sys.stdin.isatty() and not SLOT
    old = args.key or (json.loads(SAVED.read_text())['token'] if SAVED.exists() else '')
    refused = bool(old) and typing and call('GET', 'me', old, may_fail=True)[0] == 401
    while refused:
        print('\nThe key that links this computer to your account was not accepted.'
              '\n  1. Sign in at %s/progress/contributions.html\n  2. Press "Connect this computer" there and copy the line it shows.' % SITE)
        args.key = (input('Paste the new key here, then press Enter (or just Enter to stop): ').split() or [''])[-1]
        if not args.key:
            stop('No key was given.')
        refused = call('GET', 'me', args.key, may_fail=True)[0] == 401
    if args.key or not SAVED.exists():
        steps = ['Sign in at %s/progress/contributions.html' % SITE, 'Press "Connect this computer" there and copy the line it shows.']
        if not args.key and asking:
            print('\nThis computer is not linked to your account yet.\n  1. %s\n  2. %s' % tuple(steps))
        # The website shows a whole line to paste. Its last word is the key.
        key = args.key or ((input('Paste the key here, then press Enter: ').split() or [''])[-1] if asking else '')
        if not key:
            stop('This computer is not linked to your account yet.', *steps, 'Then paste that line here and press Enter.')
        status, found = call('GET', 'me', key)
        if status != 200:
            stop('Cannot sign in: ' + found['error'])
        me = save({'name': found['name'], 'token': key, 'site': SITE})
        print('Signed in as %s. Weekly budget: %s.' % (me['name'], budget_words(found)))
    else:
        me = json.loads(SAVED.read_text())
        # Earlier versions called the two ways patch and github.
        if me.get('send') in ('patch', 'github', 'git'):
            me['send'] = 'direct'
    if budget is None and args.command == 'choose':
        budget = ask_budget()
    if budget is not None:
        call('POST', 'cap', me['token'], budget)
    if args.send or 'send' not in me or args.command == 'choose':
        me = save(dict(me, send=args.send or (ask_send() if asking and args.command != 'start' else 'direct')))
    return me


def choose(args, me):
    """Which tools may work. Asked with checkboxes on first use, then remembered."""
    found = {name: probe(name) for name in TOOLS}
    ready = [name for name in TOOLS if not found[name][1]]
    asked, before = list(dict.fromkeys(args.tool or [])), list(me.get('tools') or [])
    # The helper's own window asks each time it starts when both are ready. Enter keeps the last answer.
    both = args.command == 'start' and len(ready) > 1 and sys.stdin.isatty()
    if asked:
        for name in asked:
            if found[name][1]:
                stop(found[name][1])
        chosen = asked
    elif args.command != 'choose' and not both and [name for name in before if name in ready]:
        for name in before:
            if name not in ready:
                print('Skipping %s. %s' % (TOOLS[name]['label'], found[name][1]))
        for name in ready:
            # An agent the helper started keeps quiet: the person has already answered.
            if name not in before and not SLOT:
                print('%s is ready on this computer too. To use it as well, run: python contribute.py choose' % TOOLS[name]['label'])
        return {name: found[name][0] for name in before if name in ready}
    elif not ready:
        stop(*[found[name][1] for name in TOOLS])
    elif args.command == 'start' and not both:
        # Nothing to choose: the AI that is ready does the work.
        chosen = ready
    elif not both and (args.yes or not sys.stdin.isatty()):
        stop('Say which AI may work: add --tool claude or --tool codex.', *[found[name][1] for name in TOOLS if found[name][1]])
    else:
        chosen = tick(found, before)
    me['tools'] = chosen
    save(me)
    print('Working with: ' + ' and '.join(TOOLS[name]['label'] for name in chosen) + (', taking turns' if len(chosen) > 1 else ''))
    if both:
        # The page can switch between the two later. So the page is told the answer, and the helper keeps both at hand.
        call('POST', 'helper', me['token'], {'tools': 'both' if len(chosen) > 1 else chosen[0]})
        return {name: found[name][0] for name in ready}
    return {name: found[name][0] for name in chosen}


def git(*args, cwd=None, check=True):
    done = subprocess.run(['git', *args], cwd=str(cwd or COPY), capture_output=True)
    if check and done.returncode:
        stop('git %s failed:' % args[0], done.stderr.decode(errors='replace').strip(), 'If the private copy is damaged, delete %s and run again.' % COPY)
    return done.stdout


def fetch(address, wants=None):
    """Read one web address. Says plainly when GitHub cannot be reached or asks to slow down."""
    request = urllib.request.Request(address, headers={'user-agent': 'kowloon-contribute', **({'accept': wants} if wants else {})})
    # GitHub now and then answers 503 for a moment when many files are asked for at once, so a file is tried six times.
    last = 5
    for attempt in range(last + 1):
        try:
            with urllib.request.urlopen(request, timeout=120) as found:
                return found.read()
        except urllib.error.HTTPError as error:
            if error.code in (403, 429):
                stop('GitHub asked this computer to slow down. Wait an hour and run again.',
                     'Run it again later.')
            if attempt == last:
                stop('Cannot download the project from GitHub: it answered %s for %s' % (error.code, address))
        except (urllib.error.URLError, OSError) as error:
            if attempt == last:
                stop('Cannot reach GitHub to download the project: %s' % getattr(error, 'reason', error), 'Check the internet connection and run again.')
        time.sleep(2 + attempt * 4)
    return b''


def listing(place):
    """The source revision, text files to download and hashes for optional render assets."""
    refs = fetch(GITHUB + place + '.git/info/refs?service=git-upload-pack')
    at = refs.find(b' refs/heads/main\n')
    if at < 40:
        stop('Cannot find the main branch of %s' % REPO)
    commit = refs[at - 40:at].decode()
    # Agents working side by side share one listing for the same commit.
    saved = HOME / 'listing.json'
    try:
        kept = json.loads(saved.read_text(encoding='utf-8'))
        if kept['commit'] == commit:
            return commit, kept['files'], kept['art']
    except (OSError, ValueError, KeyError):
        pass
    tree = json.loads(fetch('https://api.github.com/repos/%s/git/trees/%s?recursive=1' % (place, commit), 'application/vnd.github+json'))
    if tree.get('truncated'):
        stop('The project has grown too large to download in one go.', 'Run it again later, or ask the owner for help.')
    files = {item['path']: item['sha'] for item in tree['tree']
             if item['type'] == 'blob' and item['mode'] != '120000' and item['path'].rsplit('.', 1)[-1].lower() not in HEAVY}
    art = {item['path']: item['sha'] for item in tree['tree']
           if item['mode'] == '100644' and item['path'].rsplit('.', 1)[-1].lower() in HEAVY}
    part = saved.with_name('listing-%s.part' % os.getpid())
    part.write_text(json.dumps({'commit': commit, 'files': files, 'art': art}), encoding='utf-8')
    os.replace(str(part), str(saved))
    return commit, files, art


def download():
    """Bring the downloaded copy up to date without git and give the agent a clean folder. Returns the commit it holds."""
    from concurrent.futures import ThreadPoolExecutor
    if not REPO.startswith(GITHUB):
        stop('Check the project address (CONTRIBUTE_REPO), then run again.')
    place = REPO[len(GITHUB):].rstrip('/')
    place = place[:-4] if place.endswith('.git') else place
    commit, files, art = listing(place)
    index = KEPT / '.listing.json'
    try:
        held = json.loads(index.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        held = {}
    # Only files that changed since the last task are fetched. A file's hash is the one git gives its content.
    wanted = [name for name, sha in files.items() if held.get(name) != sha or not (KEPT / name).is_file()]
    if wanted:
        print('Downloading %s of the project\'s %s text and code files%s...' % (len(wanted), len(files), '. The first time takes a minute or two' if not held else ''))

    arrived = {}

    def get(name):
        data = fetch('https://raw.githubusercontent.com/%s/%s/%s' % (place, commit, urllib.parse.quote(name)))
        if hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest() != files[name]:
            return name
        target = KEPT / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        arrived[name] = files[name]
        return ''
    try:
        with ThreadPoolExecutor(8) as pool:
            broken = [name for name in pool.map(get, wanted) if name]
    finally:
        # What arrived is noted at once, so a download that stops halfway does not fetch those files again.
        if arrived:
            index.write_text(json.dumps({**held, **arrived}), encoding='utf-8')
    if broken:
        stop('These files did not arrive whole: %s' % ', '.join(broken[:5]), 'Run the script again.')
    for name in held:
        if name not in files:
            try:
                (KEPT / name).unlink()
            except OSError:
                pass
    KEPT.mkdir(parents=True, exist_ok=True)
    index.write_text(json.dumps(files), encoding='utf-8')
    shutil.rmtree(str(COPY), ignore_errors=True)
    shutil.copytree(str(KEPT), str(COPY), ignore=shutil.ignore_patterns('.listing.json'))
    # Each slot keeps its own revision when another slot refreshes the shared listing.
    source = COPY / '.local/contribution-source.json'
    source.parent.mkdir(parents=True, exist_ok=True)
    source.write_text(json.dumps({'repo': place, 'commit': commit, 'art': art}), encoding='utf-8')
    return commit


def ignored(name, rules):
    """Is this new file one the project never keeps, such as a build folder?"""
    parts = name.split('/')
    if any(part in SKIP for part in parts[:-1]) or name.rsplit('.', 1)[-1].lower() in HEAVY:
        return True
    for rule in rules:
        if '/' in rule.strip('/'):
            if fnmatch.fnmatch(name, rule.strip('/')) or name.startswith(rule.strip('/') + '/'):
                return True
        elif any(fnmatch.fnmatch(part, rule.strip('/')) for part in (parts if not rule.endswith('/') else parts[:-1])):
            return True
    return False


def text_of(path):
    """A file's lines, or None when it is missing, too large or not text."""
    try:
        data = path.read_bytes()
        if len(data) > 2 ** 21 or b'\0' in data:
            return None
        # Only a line feed ends a line, as in git. Python's own line splitting also breaks on other marks.
        parts = data.decode('utf-8').split('\n')
        return [part + '\n' for part in parts[:-1]] + ([parts[-1]] if parts[-1] else [])
    except (OSError, UnicodeDecodeError):
        return None


def compare():
    """What the agent changed, as a patch git can apply: the working folder set against the files as downloaded."""
    held = json.loads((KEPT / '.listing.json').read_text(encoding='utf-8'))
    rules = [line.strip() for line in (text_of(KEPT / '.gitignore') or []) if line.strip() and not line.startswith(('#', '!'))]
    now = set()
    for folder, folders, names in os.walk(str(COPY)):
        folders[:] = [name for name in folders if name not in SKIP]
        for name in names:
            now.add(os.path.relpath(os.path.join(folder, name), str(COPY)).replace(os.sep, '/'))
    out, left = [], []
    for name in sorted(now | set(held)):
        old, new = KEPT / name, COPY / name
        if name in held and name in now and old.read_bytes() == new.read_bytes():
            continue
        if name not in held and ignored(name, rules):
            continue
        before, after = text_of(old) if name in held else [], text_of(new) if name in now else []
        if before is None or after is None:
            left.append(name)
            continue
        # A name with a space ends in a tab, as git writes it.
        shown = name + ('\t' if ' ' in name else '')
        lines = ['diff --git a/%s b/%s\n' % (name, name)]
        lines += ['new file mode 100644\n'] if name not in held else ['deleted file mode 100644\n'] if name not in now else []
        # An empty file has no lines to show, so git is told its empty content by hash.
        if not before and not after:
            lines.append('index 0000000..e69de29\n' if name not in held else 'index e69de29..0000000\n')
        for line in difflib.unified_diff(before, after, 'a/' + shown if name in held else '/dev/null', 'b/' + shown if name in now else '/dev/null'):
            lines.append(line if line.endswith('\n') else line + '\n\\ No newline at end of file\n')
        if len(lines) > 1:
            out += lines
    if left:
        print('Left out of the work, because they are not text or are over 2 MB: ' + ', '.join(left[:8]))
    return ''.join(out).encode('utf-8')


def fresh(branch):
    """Bring the private copy up to date and start a clean branch for one task. Returns the commit it starts from."""
    if not (COPY / '.git').exists():
        print('Copying the repository, text and code only. The first time takes a minute...')
        HOME.mkdir(parents=True, exist_ok=True)
        git('clone', '--quiet', '--depth', '1', '--filter=blob:none', '--no-checkout', REPO, str(COPY), cwd=HOME)
        git('sparse-checkout', 'set', '--no-cone', '/*', *['!*.' + kind for kind in HEAVY])
    git('merge', '--abort', check=False)
    git('fetch', '--quiet', 'origin', 'main')
    git('checkout', '--quiet', '--force', '-B', branch, 'FETCH_HEAD')
    git('clean', '-fdq')
    return git('rev-parse', 'HEAD').decode().strip()


def slug(text):
    return '-'.join(''.join(letter if letter.isalnum() else ' ' for letter in text.lower()).split()) or 'contributor'


def stage():
    # New files of a left-out kind need --sparse. Older git lacks it, so the plain form runs too.
    git('add', '-A', '--sparse', check=False)
    git('add', '-A', check=False)


def marked(names):
    """Does any of these files still hold a conflict marker?"""
    for name in names:
        try:
            lines = (COPY / name).read_text(encoding='utf-8', errors='replace').splitlines()
        except OSError:
            continue
        if any(line.startswith(('<<<<<<< ', '>>>>>>> ')) for line in lines):
            return True
    return False


def update(base, signed, settle):
    """Merge in what main gained while the agent worked. Returns the commit the work now sits on, and the tokens and price spent."""
    git('fetch', '--quiet', 'origin', 'main')
    tip = git('rev-parse', 'FETCH_HEAD').decode().strip()
    if tip == base:
        return base, 0, 0
    print('Main changed while the agent worked. Merging it in...')
    if subprocess.run(['git', *signed, 'merge', '--quiet', '--no-edit', tip], cwd=str(COPY), capture_output=True).returncode == 0:
        return tip, 0, 0
    files = [name for name in git('diff', '--name-only', '--diff-filter=U', check=False).decode(errors='replace').splitlines() if name]
    tokens = cost = 0
    if files:
        print('The agent is settling conflicts in: ' + ', '.join(files))
        ok, _, _, tokens, cost = settle(RESOLVE.format(files='\n'.join(files)))
        if ok and not marked(files):
            stage()
            if subprocess.run(['git', *signed, 'commit', '--quiet', '--no-edit'], cwd=str(COPY), capture_output=True).returncode == 0:
                return tip, tokens, cost
    git('merge', '--abort', check=False)
    git('reset', '--quiet', '--hard', 'HEAD', check=False)
    print('The conflicts could not be settled here. The work is sent as it is, based on the older main.')
    return base, tokens, cost


def push(branch):
    """Push the work as a branch with the person's own GitHub login. Returns its web address, or nothing."""
    try:
        done = subprocess.run(['git', 'push', '--quiet', '--force', 'origin', 'HEAD:refs/heads/' + branch], cwd=str(COPY), capture_output=True,
                              env=dict(os.environ, GIT_TERMINAL_PROMPT='0'), timeout=600)
    except subprocess.TimeoutExpired:
        done = None
    if not done or done.returncode:
        why = (done.stderr.decode(errors='replace').strip().splitlines() or ['no answer'])[-1] if done else 'no answer in ten minutes'
        print('GitHub did not take the branch: %s' % why)
        print('Only people the owner has added to the repository can push to it. Your work goes to the project\'s server as a patch instead.')
        return ''
    print('Pushed the branch %s' % branch)
    web = REPO[:-4] if REPO.endswith('.git') else REPO
    return web + '/tree/' + branch if web.startswith('https://github.com/') else ''


def explain(name, model, text):
    """Turn a tool's failure into one plain sentence, when the cause is recognised."""
    tool, low = TOOLS[name], text.lower()
    if any(word in low for word in ('not logged in', 'please run /login', 'run /login', 'authentication', 'unauthorized', '401', 'invalid api key', 'login required', 'sign in')):
        return '%s cannot log in. Run "%s", then run this script again.' % (tool['program'], tool['login'])
    if any(word in low for word in ('usage limit', 'rate limit', 'rate_limit', '429', 'quota', 'out of credits')):
        return 'Your %s usage limit is reached for now. Try again after it resets.' % tool['program']
    if any(word in low for word in ('budget', 'max-budget')):
        return 'The task needed more than is left of your weekly dollar budget.'
    if 'model' in low and any(word in low for word in ('not found', 'not available', 'does not exist', 'not supported', 'no access', 'unknown')):
        return 'Your %s account cannot use the model %s. Add --model NAME to use another one.' % (tool['program'], model)
    return ''


# Set from the service's answer to GET me. Only the owner's machine keys are trusted; a person's key never is.
TRUST = {'on': False}

def claude_usage(path):
    """Ask Claude Code for its /usage page, which costs no tokens. Returns (kind, percent, reset time) for each window."""
    try:
        told = subprocess.run([path, '-p', '/usage'], capture_output=True, stdin=subprocess.DEVNULL, timeout=90,
                              env=dict(os.environ, TZ='UTC')).stdout.decode(errors='replace')
    except (OSError, subprocess.TimeoutExpired):
        return []
    found = []
    for window, which, used, resets in re.findall(r'Current (session|week)(?: \(([^)]*)\))?: (\d+)% used(?:[^\n]*?resets ([^(\n]+))?', told):
        found.append((window, which.lower(), int(used), reset_time(resets.strip())))
    return found


def reset_time(words):
    """'Dec 27, 6:20am', '6pm' or 'Jan 2, 2027, 12pm', read as UTC. 0 when it cannot be read."""
    found = re.match(r'(?:([A-Z][a-z]{2}) (\d+)(?:, (\d{4}))?(?:,| at) )?(\d+)(?::(\d\d))?\s*([ap]m)', words)
    if not found:
        return 0
    month, day, year, hour, minute, half = found.groups()
    now = datetime.datetime.now(datetime.timezone.utc)
    months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    when = now.replace(hour=int(hour) % 12 + (12 if half == 'pm' else 0), minute=int(minute or 0), second=0, microsecond=0)
    if month:
        when = when.replace(year=int(year or now.year), month=months.index(month) + 1, day=int(day))
        if not year and when < now - datetime.timedelta(days=2):
            when = when.replace(year=now.year + 1)
    elif when < now:
        when += datetime.timedelta(days=1)
    return int(when.timestamp())


def limited(name, path, model, failure=''):
    """Is this AI's own usage limit reached? Returns ('session' or 'week', reset time or 0), or ('', 0)."""
    if name == 'claude':
        # A week window for another model does not stop this one.
        full = [(window, resets) for window, which, used, resets in claude_usage(path)
                if used >= 100 and (window == 'session' or which in ('', 'all models') or which.split()[0] in model)]
    else:
        full = [('week' if one['name'] == 'seven_day' else 'session', one['resets']) for one in LIMITS.get(name, [])
                if one['used'] >= 100 and one['resets'] > time.time()]
    if full:
        # The week outlasts the five hours, so it decides.
        return max(full, key=lambda one: (one[0] == 'week', one[1]))
    low = failure.lower()
    if any(word in low for word in ('usage limit', 'session limit', 'weekly limit', 'hit your limit', 'out of credits')):
        return ('week' if 'weekly' in low else 'session'), 0
    return '', 0


def hold(name, path, model, kind, resets):
    """Wait, taking no tasks, until the AI answers again. A 5-hour limit is waited out if it resets within the hour, a
    weekly one only if the person's page says so. Otherwise the task goes back and the script ends. False means the
    task was cancelled meanwhile."""
    began = time.time()
    while kind:
        status, mine = call('GET', 'me', ME['token'])
        # A reset time that cannot be read is tried every 10 minutes, for an hour at most.
        far = resets - time.time() > NEAR if resets else time.time() - began > NEAR
        if (kind == 'week' and status == 200 and not mine.get('beyond_weekly')) or (kind == 'session' and far):
            LIMIT.update(kind=kind, resets=resets)
            quietly('alive', ME)
            if IN_HAND['task']:
                call('POST', 'release', ME['token'], {'task': IN_HAND['task']})
            print('\nThe weekly limit of %s is reached, so the helper stops. To have it wait for the reset instead, tick that on your page.' % TOOLS[name]['program']
                  if kind == 'week' else '\nThe 5-hour limit of %s is reached and resets more than an hour from now, so the helper stops.' % TOOLS[name]['program'])
            sys.exit(SPENT)
        until = resets + AFTER if resets + AFTER > time.time() else time.time() + 600
        if (kind, resets) != (LIMIT['kind'], LIMIT['resets']):
            print('\nThe %s limit of %s is reached. Waiting%s; the work so far is kept.' % ('weekly' if kind == 'week' else '5-hour', TOOLS[name]['program'],
                  ' until ' + time.strftime('%a %H:%M', time.localtime(resets)) if resets else ''), flush=True)
        LIMIT.update(kind=kind, resets=resets)
        quietly('alive', ME)
        if IN_HAND['task']:
            tell(ME, {'id': IN_HAND['task']}, kind + '_limit')
        while time.time() < until:
            if GIVEN_UP.wait(30):
                LIMIT.update(kind='', resets=0)
                return False
            # A window can reset early, and the box on the page can be cleared, so look again now and then.
            if time.time() % 600 < 30 and until - time.time() > 600:
                break
        kind, resets = limited(name, path, model)
    LIMIT.update(kind='', resets=0)
    quietly('alive', ME)
    print('The limit has reset. Carrying on.', flush=True)
    return True


def agent(name, path, prompt, model, minutes, dollars):
    """Run the agent on the task without a screen. Returns ok, summary, model, tokens used and their API price."""
    if name == 'claude' and TRUST['on']:
        # Trusted machine: commands allowed, auto permissions, as the owner's own runs.
        command = [path, '-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'auto', '--model', model]
    elif name == 'claude':
        told = subprocess.run([path, '--help'], capture_output=True).stdout.decode(errors='replace')
        # Restricted mode removes the tools that run commands and keeps file tools inside this folder.
        limits = ['--restricted'] if '--restricted' in told else [
            '--allowedTools', 'Read,Edit,Write,Glob,Grep', '--disallowedTools', 'Bash,WebFetch,WebSearch']
        # One line of JSON for each event, so the note about the person's allowance can be read too.
        command = [path, '-p', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', *limits, '--model', model]
        if dollars and '--max-budget-usd' in told:
            command += ['--max-budget-usd', '%.2f' % dollars]
    else:
        # The Codex sandbox lets commands write only inside this folder.
        command = [path, 'exec', '--json', '--sandbox', 'workspace-write', '--skip-git-repo-check', '--model', model, '-']
    first, words, session, spent, price = command, prompt, '', 0, 0
    while True:
        began = time.time()
        try:
            work = subprocess.Popen(command, cwd=str(COPY), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        except OSError as error:
            return False, 'Cannot start %s: %s' % (TOOLS[name]['program'], error), model, spent, price
        out, problems, late = listen(work, words.encode(), minutes)
        if GIVEN_UP.is_set():
            return False, 'The helper no longer holds this task.', model, spent, price
        if late:
            return False, 'The agent ran past %s minutes and was stopped. Add --minutes N to allow longer.' % minutes, model, spent, price
        out, problems = out.decode(errors='replace'), problems.decode(errors='replace')
        LOG.write_text(out + '\n' + problems, encoding='utf-8')
        ok, said, used, tokens, cost = read_claude(out) if name == 'claude' else read_codex(out)
        if name == 'codex':
            codex_allowance(out, began)
        ok = ok and work.returncode == 0
        spent, price = spent + tokens, price + cost
        if ok:
            return ok, said or out[-600:], used or model, spent, price
        kind, resets = limited(name, path, model, said + problems)
        if not kind:
            said = explain(name, model, out + problems) or (said or problems or out).strip()[-600:]
            return ok, said or out[-600:], used or model, spent, price
        found = re.search(r'"(?:session_id|thread_id)"\s*:\s*"([0-9a-fA-F-]{36})"', out)
        session = found.group(1) if found else session
        if not hold(name, path, model, kind, resets):
            return False, 'The helper no longer holds this task.', model, spent, price
        if session:
            # The same conversation goes on, with everything it had read and changed.
            words = 'The usage limit has reset. Continue the task where you stopped, and end as the task asked.'
            command = first + ['--resume', session] if name == 'claude' else first[:-1] + ['resume', session, '-']


def listen(work, words, minutes):
    """Give the agent its words and wait for it. The agent is looked at every few seconds, so a task the person
    cancelled on their page stops soon. Returns its output, its errors and whether it ran too long."""
    began, late, out, problems = time.time(), False, b'', b''
    while True:
        try:
            out, problems = work.communicate(words, timeout=5)
            break
        except subprocess.TimeoutExpired:
            # The prompt is handed over once. Later looks only wait.
            words, late = None, time.time() - began > minutes * 60
            if late or GIVEN_UP.is_set():
                halt(work)
                break
    return out, problems, late


def halt(work):
    """End the agent, and on Windows the programs it started too. Do not wait long for what it still had to say."""
    if os.name == 'nt':
        subprocess.run(['taskkill', '/F', '/T', '/PID', str(work.pid)], capture_output=True)
    else:
        work.kill()
    try:
        work.communicate(timeout=10)
    except subprocess.TimeoutExpired:
        pass


def read_claude(out):
    """Claude Code prints one line of JSON for each event. The "result" line holds the answer, the tokens and the price."""
    data = {}
    for line in out.splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if not isinstance(event, dict):
            continue
        if event.get('type') == 'result':
            data = event
        elif event.get('type') == 'rate_limit_event':
            claude_allowance(event.get('rate_limit_info') or {})
    if not data:
        return False, '', '', 0, 0
    per = {name: use.get('inputTokens', 0) + use.get('outputTokens', 0) + use.get('cacheCreationInputTokens', 0)
           for name, use in (data.get('modelUsage') or {}).items()}
    if not per:
        use = data.get('usage') or {}
        per = {'claude': use.get('input_tokens', 0) + use.get('output_tokens', 0) + use.get('cache_creation_input_tokens', 0)}
    return not data.get('is_error'), data.get('result') or '', max(per, key=lambda name: per[name]), sum(per.values()), data.get('total_cost_usd') or 0


def claude_allowance(told):
    """Keep what Claude Code said is used of the person's allowance: a share from 0 to 1 for each window."""
    windows = told.get('unifiedWindows') or {}
    if not windows and told.get('rateLimitType') and told.get('utilization') is not None:
        windows = {told['rateLimitType']: told}
    found = [{'name': str(name), 'used': round(float(one.get('utilization') or 0) * 100), 'resets': int(one.get('resetsAt') or 0)}
             for name, one in windows.items() if isinstance(one, dict)]
    if found:
        LIMITS['claude'] = found


def seek(value, key):
    """The first thing stored under this key, however deep it sits."""
    if isinstance(value, dict):
        if isinstance(value.get(key), dict):
            return value[key]
        value = list(value.values())
    if isinstance(value, list):
        for one in value:
            found = seek(one, key)
            if found:
                return found
    return None


def codex_allowance(out, began):
    """Keep what Codex said is used of the person's allowance. It notes that in its answer or in today's session file."""
    texts = [out]
    try:
        today = Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex') / 'sessions' / time.strftime('%Y') / time.strftime('%m') / time.strftime('%d')
        fresh = [path for path in today.glob('rollout-*.jsonl') if path.stat().st_mtime >= began]
        if fresh:
            texts.append(max(fresh, key=lambda path: path.stat().st_mtime).read_text(encoding='utf-8', errors='replace'))
    except OSError:
        pass
    told = None
    for text in texts:
        for line in text.splitlines():
            if '"rate_limits"' in line:
                try:
                    told = seek(json.loads(line), 'rate_limits') or told
                except ValueError:
                    pass
    found = []
    for slot in ('primary', 'secondary'):
        one = (told or {}).get(slot)
        if isinstance(one, dict) and one.get('used_percent') is not None:
            # Codex names a window by its length in minutes: five hours, or a week.
            name = {300: 'five_hour', 10080: 'seven_day'}.get(one.get('window_minutes') or 0, slot)
            resets = one.get('resets_at') or (time.time() + one['resets_in_seconds'] if one.get('resets_in_seconds') else 0)
            found.append({'name': name, 'used': round(float(one['used_percent'])), 'resets': int(resets)})
    if found:
        LIMITS['codex'] = found


def left(name):
    """The percent of the person's own allowance this AI has left, by its last note. A window that started again counts as full."""
    live = [100 - one['used'] for one in LIMITS.get(name, []) if not one['resets'] or one['resets'] > time.time()]
    return min(live) if live else 100


def read_codex(out):
    tokens, cost, said, model, problem = 0, 0, '', '', ''
    for line in out.splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if not isinstance(event, dict):
            continue
        use = event.get('usage')
        if isinstance(use, dict):
            cached, sent = use.get('cached_input_tokens', 0), use.get('output_tokens', 0)
            new = max(0, use.get('input_tokens', 0) - cached)
            tokens += new + sent
            cost += (new * ASTRA[0] + cached * ASTRA[1] + sent * ASTRA[2]) / 1e6
        item = event.get('item') or {}
        if item.get('type') == 'agent_message' and item.get('text'):
            said = item['text']
        if event.get('type') in ('error', 'turn.failed'):
            problem = str(event.get('message') or (event.get('error') or {}).get('message') or problem)
        model = event.get('model') or model
    return bool(said) and not problem, problem or said, model, tokens, cost


def ticking(label):
    """Say every minute that the AI still works, so the window never looks stuck. Returns the call that ends it."""
    import threading
    over, began = threading.Event(), time.time()

    def tick():
        while not over.wait(60):
            print('  Still working: %s, %s minutes so far.' % (label, round((time.time() - began) / 60)), flush=True)
    threading.Thread(target=tick, daemon=True).start()
    return over.set


def tell(me, task, step):
    """Say what this computer is doing with its task, for the speech bubbles in the game. It never stops the work."""
    try:
        call('POST', 'step', me['token'], {'task': task['id'], 'step': step})
    except (SystemExit, Exception):
        pass


def local_preview(candidate):
    return candidate.resolve().is_relative_to(COPY.resolve()) and candidate.is_file() and 0 < candidate.stat().st_size <= 8 * 2 ** 20


def requires_result_image(task):
    return task.get('kind') in ('rendering', 'characters', 'motion', 'map') and not (task.get('note') or task.get('reviews'))


def result_image(candidate):
    if not local_preview(candidate):
        return False
    with candidate.open('rb') as handle:
        return handle.read(2) == b'\xff\xd8'


def keep_uncaptured(task, patch):
    root = HOME / 'unrendered'
    root.mkdir(parents=True, exist_ok=True)
    draft = root / (slug(task['id']) + '-' + uuid.uuid4().hex[:8] + '.patch')
    draft.write_bytes(patch)
    return draft


def ask_feedback(me, task, stage, draft, options, preview):
    shown = draft if len(draft) <= 1600 else draft[:1320] + '\n...\n' + draft[-260:]
    fields = {'task': task['id'], 'stage': stage, 'draft': shown, 'options': json.dumps(options)}
    files = {'preview': (preview.name, preview.read_bytes())} if preview else {}
    status, question = call('POST', 'question', me['token'], fields, files, may_fail=True)
    if status != 201:
        GIVEN_UP.set()
        return ''
    print('Open Tasks to review this draft by %s. %s' %
          (question['until'], 'Does this look accurate?' if stage == 'accuracy' else 'What should change?'), flush=True)
    # Both decisions share the first question's deadline. Use the server's
    # clock, even on a machine that is ahead or behind.
    from datetime import datetime
    stamp = lambda value: datetime.fromisoformat(value.replace('Z', '+00:00'))
    deadline = time.monotonic() + (stamp(question['until']) - stamp(question['now'])).total_seconds()
    path = 'question/' + question['id']
    while not GIVEN_UP.is_set():
        if status in (200, 201) and question.get('status') == 'answered':
            return question.get('answer') or ''
        if status in (401, 403, 404, 409) or question.get('status') == 'expired' or time.monotonic() >= deadline:
            GIVEN_UP.set()
            break
        if GIVEN_UP.wait(min(15, max(0, deadline - time.monotonic()))):
            break
        status, question = call('GET', path, me['token'], may_fail=True)
    return ''


def review_prompt(draft, image):
    options = re.findall(r'^\s*option\s+[123]\s*:\s*(.+)$', draft, re.I | re.M)[:3]
    summary = re.sub(r'^\s*option\s+[123]\s*:.*$', '', draft, flags=re.I | re.M).strip()
    candidates = [image, *(image.parent / ('contribution-preview.' + ext) for ext in ('mp3', 'wav', 'ogg', 'png', 'webp'))]
    return summary, options, next((candidate for candidate in candidates if local_preview(candidate)), None)


def revise(me, task, name, path, model, args, dollars, brief, summary, image, accuracy, change):
    if GIVEN_UP.is_set() or change == 'Keep current draft' or accuracy == 'Looks accurate':
        return None
    if not change and not accuracy.startswith(('Needs a correction', 'Not sure')):
        return None
    request = (brief + '\n\nCheck the draft already in this folder against the available evidence. '
               'Treat the private review below as feedback about this draft only. '
               'If the reviewer is unsure, recheck their concern and keep supported details. '
               'Keep the original scope, capture the revised result if this task requires an image, '
               'and do not quote private feedback in the submission.\n'
               + 'Previous summary: ' + summary[:1500] + '\nAccuracy answer: ' + accuracy +
               '\nRequested change: ' + (change or 'Review accuracy'))
    if requires_result_image(task):
        image.unlink(missing_ok=True)
    return agent(name, path, PROMPT.format(title=task['title'], brief=request), model, args.minutes, dollars)


def improve_with_feedback(me, task, name, path, model, args, dollars, brief, draft, image):
    """One-off runs and servers without a review queue wait for this draft."""
    summary, options, preview = review_prompt(draft, image)
    try:
        accuracy = ask_feedback(me, task, 'accuracy', summary, [], preview)
        if GIVEN_UP.is_set():
            return None
        change = ask_feedback(me, task, 'changes', summary, options, None) if accuracy.startswith('Needs a correction') else ''
    except (OSError, Trouble):
        GIVEN_UP.set()
        print('The feedback connection was interrupted. No unreviewed work will be sent.', flush=True)
        return None
    return revise(me, task, name, path, model, args, dollars, brief, summary, image, accuracy, change)


def review_root(me):
    # Separate accounts and worker slots. The checkpoint never contains a login key.
    owner = hashlib.sha256((SITE + '/' + me['name']).encode()).hexdigest()[:16]
    return HOME / 'reviews' / owner / str(SLOT)


def review_dir(me, task_id):
    if not re.fullmatch('[0-9a-f-]{36}', task_id):
        raise Trouble('The helper received an invalid task ID.')
    return review_root(me) / task_id


def save_review(folder, state):
    temporary = folder / 'pending.tmp'
    temporary.write_text(json.dumps(state), encoding='utf-8')
    temporary.replace(folder / 'pending.json')


def discard_review(folder, state):
    # Only remove the exact helper-created draft and unused baseline for this slot.
    root = folder.parent
    if folder.is_symlink() or folder.resolve().parent != root.resolve() or folder.name != state['task']['id']:
        raise Trouble('The draft folder has moved. Check ' + str(folder))
    shutil.rmtree(folder)
    baseline = root / ('base-' + state['base'])
    if baseline.is_dir() and not baseline.is_symlink() and baseline.resolve().parent == root.resolve():
        for note in root.glob('*/pending.json'):
            if json.loads(note.read_text(encoding='utf-8'))['base'] == state['base']:
                return
        shutil.rmtree(baseline)


def publish_review(me, folder, state):
    summary, options, preview = review_prompt(state['said'], folder / 'work' / '.local' / 'contribution-result.jpg')
    fields = {'task': state['task']['id'], 'stage': 'accuracy', 'queued': '1',
              'draft': summary if len(summary) <= 1600 else summary[:1320] + '\n...\n' + summary[-260:],
              'options': json.dumps(options)}
    files = {'preview': (preview.name, preview.read_bytes())} if preview else {}
    status, reply = call('POST', 'question', me['token'], fields, files)
    if status in (404, 409):
        discard_review(folder, state)
        return False
    if status != 201:
        raise Trouble('Could not queue the draft. The helper will try again.')
    state['question'] = reply['id']
    save_review(folder, state)
    print('Queued "%s" in Tasks until %s.' % (state['task']['title'], reply['until']), flush=True)
    return True


def park_review(me, task, name, model, brief, base, said, used, tokens, cost):
    # download() will refresh both working files and the baseline on the next
    # task. Save one clean baseline per commit, shared by drafts in this slot.
    folder = review_dir(me, task['id'])
    folder.mkdir(parents=True, exist_ok=True)
    if not re.fullmatch('[0-9a-f]{40}', base):
        raise Trouble('The draft did not identify its source revision.')
    baseline = folder.parent / ('base-' + base)
    if not baseline.exists():
        staging = folder / 'baseline'
        shutil.copytree(KEPT, staging)
        staging.rename(baseline)
    state = dict(task=task, name=name, model=model, brief=brief, base=base, said=said,
                 used=used, tokens=tokens, cost=cost)
    COPY.rename(folder / 'work')
    save_review(folder, state)
    with review_files(folder, state):
        return 'queued' if publish_review(me, folder, state) else 'cancelled'


@contextmanager
def review_files(folder, state):
    global COPY, KEPT
    previous = COPY, KEPT
    try:
        COPY, KEPT = folder / 'work', folder.parent / ('base-' + state['base'])
        yield
    finally:
        COPY, KEPT = previous


def pending_reviews(me):
    """Poll once for every draft. Offline helpers never discard a draft on a failed poll."""
    root = review_root(me)
    notes = sorted(root.glob('*/pending.json'))
    if not notes:
        return [], False
    status, view = call('GET', 'question/reviews', me['token'])
    if status != 200 or not isinstance(view.get('reviews'), list):
        raise Trouble('Could not check draft reviews. The saved work is still on this computer.')
    by_id = {row['id']: row for row in view['reviews']}
    pending = []
    for note in notes:
        state = json.loads(note.read_text(encoding='utf-8'))
        folder = review_dir(me, state['task']['id'])
        if folder != note.parent or not re.fullmatch('[0-9a-f]{40}', state['base']):
            raise Trouble('Could not verify the saved draft in ' + str(note.parent))
        if not state.get('question'):
            with review_files(folder, state):
                if not publish_review(me, folder, state):
                    continue
            return pending_reviews(me)
        row = by_id.get(state['question'])
        if not row or row['task'] != state['task']['id']:
            discard_review(folder, state)
            continue
        if row.get('timed_out') and not view.get('paused') and not review_ready({'answer': row}):
            status, resumed = call('POST', 'question/resume', me['token'], {'id': row['id']}, may_fail=True)
            if status != 200 or resumed.get('task') != row['task']:
                raise Trouble('Could not resume the expired review. The draft is still saved on this computer.')
            row = resumed
        state['answer'] = row
        pending.append(state)
    return sorted(pending, key=lambda state: state['answer']['expires']), view.get('paused', False)


def review_ready(state):
    answer = state['answer']
    accuracy = answer['accuracy']
    return bool(accuracy and (not accuracy.startswith('Needs a correction') or answer['correction']))


def resume_review(args, me, have, state, dollars):
    task, name, model = state['task'], state['name'], state['model']
    answer = state.pop('answer')
    folder = review_dir(me, task['id'])
    with review_files(folder, state):
        image = COPY / '.local' / 'contribution-result.jpg'
        if not COPY.is_dir() or not (KEPT / '.listing.json').is_file():
            raise Trouble('The saved draft or its original files are missing. Check ' + str(folder))
        GIVEN_UP.clear()
        IN_HAND['task'] = task['id']
        quiet = ticking('Review of ' + task['title'])
        try:
            ownership = quietly('alive', me, task=task['id'])
            if not ownership or ownership.get('held') is not True or STOPPED.is_set():
                return 'review'
            if not state.get('reviewed'):
                summary = review_prompt(state['said'], image)[0]
                correction = answer['correction']
                if correction == 'Automatic continuation':
                    correction = 'Choose the best correction based on the contributor feedback and the available evidence.'
                refined = revise(me, task, name, have.get(name), model, args, dollars, state['brief'], summary, image,
                                 answer['accuracy'], correction)
                state.update(said=summary, ok=True)
                if refined:
                    ok, said, used, extra, price = refined
                    state.update(said=said, used=used, ok=ok, tokens=state['tokens'] + extra, cost=state['cost'] + price)
                if GIVEN_UP.is_set():
                    return 'cancelled'
                state['reviewed'] = True
                save_review(folder, state)
        finally:
            quiet()
            IN_HAND['task'] = ''
        result = finish(args, me, have, task, name, model, dollars, state['base'], state['ok'],
                        state['said'], state['used'], state['tokens'], state['cost'])
    if result in ('done', 'failed', 'cancelled'):
        discard_review(folder, state)
    return result


def deliver(me, task, minutes=0):
    """Send saved work. While the network or the site is down it tries again for up to 'minutes', then leaves the work
    saved: the next run sends it first. True when the site has it."""
    patch, note = OUTBOX / (task + '.patch'), OUTBOX / (task + '.json')
    until = time.time() + minutes * 60
    while True:
        try:
            body = patch.read_bytes()
            fields = json.loads(note.read_text(encoding='utf-8'))
            files = {'patch': ('work.patch', body)} if body.strip() else {}
            image = OUTBOX / (task + '.jpg')
            if image.is_file():
                files['image'] = ('result.jpg', image.read_bytes())
            status, sent = call('POST', 'submit', me['token'], fields, files)
            trouble = sent.get('error', '') if status == 429 or status >= 500 else ''
        except Trouble as problem:
            status, sent, trouble = 0, {}, str(problem).strip()
            if not minutes:
                raise
        except FileNotFoundError:
            return True      # another agent of this computer sent it
        if status == 201:
            patch.unlink(missing_ok=True)
            note.unlink(missing_ok=True)
            image.unlink(missing_ok=True)
            return True
        if not trouble:
            # The site refuses it, for example because someone else has the task now. Keep the work out of the way.
            for one_file in (patch, note, image):
                if one_file.exists():
                    one_file.replace(one_file.with_name(one_file.name + '.refused'))
            print('The work could not be sent: %s\nIt is kept in %s' % (sent.get('error'), OUTBOX))
            return False
        if time.time() >= until:
            print('Still cannot send the work: %s\nIt is saved in %s and goes out first next time.' % (trouble, OUTBOX))
            return False
        print('Cannot send the work yet: %s\nIt is saved. Trying again in 30 seconds.' % trouble, flush=True)
        time.sleep(30)


def one(args, me, have, has):
    """Take one task and do it. Returns done, none (nothing to take), declined or failed."""
    global SAID
    for note in sorted(OUTBOX.glob('*.json')):
        if deliver(me, note.stem):
            print('Sent the work saved from before. Thank you.')
    status, mine = call('GET', 'me', me['token'])
    if status != 200:
        raise Trouble('Could not check your helper settings. No AI task was started.')
    ME.update(me)
    TRUST['on'] = isinstance(mine, dict) and mine.get('trusted') is True
    queue = args.command in ('start', 'work') and me.get('send') != 'git'
    pending, paused = pending_reviews(me)
    if paused:
        return 'review'
    # Drafts have already used tokens but are credited only after submission.
    # Reserve that usage when deciding whether to start another task.
    spent = float(mine.get('usd_this_week') or 0) + sum(item['cost'] for item in pending)
    used_tokens = int(mine.get('used_this_week') or 0) + sum(item['tokens'] for item in pending)
    dollars = max(.01, float(mine['weekly_usd']) - spent) if mine.get('weekly_usd') else 0
    for state in pending:
        answer = state['answer']
        if review_ready(state) and (state.get('reviewed') or answer['accuracy'] in ('Looks accurate', 'Automatic continuation')
                                    or answer['correction'] == 'Keep current draft'):
            return resume_review(args, me, have, state, dollars)
    if pending and ((mine.get('weekly_usd') and spent >= mine['weekly_usd']) or
                    (mine.get('weekly_cap') and used_tokens >= mine['weekly_cap'])):
        return 'review'
    # The person's page says which AI may work. One that is not ready on this computer cannot, so the ready one works.
    wanted = mine.get('use_tools') or 'both'
    selected = mine.get('selected_models')
    if isinstance(selected, list):
        variants = [('codex' if variant == 'codex' else 'claude', variant) for variant in selected]
    else:
        variants = [(name, 'codex' if name == 'codex' else mine.get('use_model') or 'sonnet')
                    for name in have if wanted in (name, 'both')]
    variants = [(name, variant) for name, variant in variants if name in have]
    names = list(dict.fromkeys(name for name, _ in variants))
    if not names:
        quietly('alive', me, ready=list(have))
        waiting = 'None of the enabled AI models is available on this computer. Check the AI toggles on your page.'
        if waiting != SAID:
            print('\n' + waiting)
        SAID = waiting
        return 'wait'
    # The page also says how much of the person's own AI allowance to leave alone.
    spare = int(mine.get('reserve') or 0)
    names = [name for name in names if not spare or left(name) >= spare]
    if not names:
        waiting = 'Your AI has less than %s%% of its own allowance left, so the helper rests. Change that in the settings on your page.' % spare
        if waiting != SAID:
            print('\n' + waiting)
        SAID = waiting
        return 'wait'
    # An AI at its own usage limit gets no task: the helper waits here, or stops, as the page says.
    variants = [(name, variant) for name, variant in variants if name in names]
    for one_name in names:
        chosen = next(variant for name, variant in variants if name == one_name)
        model = args.model or (TOOLS[one_name]['model'] if chosen == 'codex' else chosen)
        kind, resets = limited(one_name, have[one_name], model)
        if kind:
            hold(one_name, have[one_name], model, kind, resets)
    for state in pending:
        if review_ready(state) and state['name'] in names:
            return resume_review(args, me, have, state, dollars)
    if len(pending) >= REVIEW_LIMIT:
        return 'review'
    # The task the person picked from the list is asked for once. After it, tasks come in order.
    # Recheck between jobs. A busy card or a newly constrained rental may no longer fit.
    has.update(hardware())
    status, task = call('POST', 'claim', me['token'], {
        'tools': names, 'models': [variant for _, variant in variants], 'ready': list(have),
        'hardware': has, 'slot': SLOT, 'task': args.task, 'session': SESSION, 'review_queue': queue,
    })
    args.task = ''
    if status == 410:
        STOPPED.set()
        return 'stopped'
    if status in (404, 429) and task.get('wait') == 'capacity':
        waiting = task['error'].rstrip('.') + '.'
        if waiting != SAID:
            print('\n' + waiting, flush=True)
        SAID = waiting
        return 'capacity'
    if status == 404:
        waiting = task.get('error', 'No task is waiting right now') + '.'
        if waiting != SAID:
            print('\n' + waiting)
        SAID = waiting
        # The page can ask the helper to wait: it is paused, or the person has not picked a task yet.
        if pending or task.get('wait') == 'reviews':
            return 'review'
        return 'wait' if task.get('wait') else 'none'
    if status == 409:
        print('\n%s. Thank you. Change it with: python contribute.py choose' % task['error'])
        return 'full'
    if status == 429 or status >= 500:
        raise Trouble('\nCannot take a task: ' + task['error'])
    if status != 200:
        stop('Cannot take a task: ' + task['error'])
    SAID = ''
    need = task.get('requires')
    if isinstance(need, dict):
        print('%s / %s CPU cores / %s GiB RAM / %s GiB VRAM / %s GiB disk' % (
            task['kind'], need['cores'], need['ram'], need['vram'], need['disk']))
    # With both chosen they take turns: from task to task, and from one agent to the next when several work at once.
    global TURN
    tagged = task.get('model')
    required = 'codex' if tagged == 'astra' else tagged
    options = [(name, variant) for name, variant in variants
               if task.get('needs') in ('any', name) and (not required or required == variant)]
    if not options:
        call('POST', 'release', me['token'], {'task': task['id']})
        return 'wait'
    name, variant = options[(SLOT + TURN) % len(options)]
    TURN += 1
    default_model = TOOLS[name]['model'] if variant == 'codex' else variant
    model = default_model if required else args.model or default_model
    label = TOOLS[name]['label'] if model == TOOLS[name]['model'] else '%s with the model %s' % (TOOLS[name]['program'], model)
    print('\nTask: %s\n\n%s\n' % (task['title'], task['brief']))
    if not args.yes and input('Let %s do this task now? [y/N] ' % label).strip().lower() not in ('y', 'yes'):
        call('POST', 'release', me['token'], {'task': task['id']})
        print('Task handed back. Nothing was run.')
        return 'declined'
    branch, direct = 'contrib/%s-%s' % (slug(me['name']), task['id'][:8]), me.get('send') != 'git'
    tell(me, task, 'files')
    base = download() if direct else fresh(branch)
    image = COPY / '.local' / 'contribution-result.jpg'
    needs_image = requires_result_image(task)
    image.unlink(missing_ok=True)
    for preview in image.parent.glob('contribution-preview.*'):
        if preview.is_file():
            preview.unlink()
    tell(me, task, name)
    print('%s is working. A scene task often takes 10 to 30 minutes. Leave this window open.' % label, flush=True)
    quiet = ticking(label)
    GIVEN_UP.clear()
    IN_HAND['task'] = task['id']
    try:
        if STOPPED.is_set():
            return 'stopped'
        brief = task['brief']
        if not (task.get('note') or task.get('reviews')):
            brief += ('\nClose with checked NN and score NN on separate lines, each 0 to 100, including discarded attempts. '
                      'Write outcome no-update on its own line if the draft brought no useful change and should be discarded.')
        if needs_image:
            brief += ('\nRender the changed object or scene before you finish. Use the project capture workflow '
                      'or render the changed model in its editor. Save the actual result as a JPEG at '
                      '.local/contribution-result.jpg, from the same view as the original when possible. '
                      'Capture the attempted revision even if no update will be kept. The helper will hand back '
                      'the task if the result image is absent. Report any missing render dependencies; do not '
                      'substitute an existing image or the reference photo.')
            if 'render_assets.py' not in brief and REPO.startswith(GITHUB):
                place = REPO[len(GITHUB):].rstrip('/').removesuffix('.git')
                origin = 'https://raw.githubusercontent.com/%s/%s/' % (place, base)
                brief += (' If a source import needs a tracked model or texture omitted from this copy, fetch just '
                          'that existing file from %s plus its repository path and save it at that path.' % origin)
        if task.get('interactive'):
            brief += ('\nDescribe the draft for the contributor and suggest exactly three different short change options '
                      'as option 1:, option 2:, and option 3:. If your tools can make an audio preview, '
                      'save it at .local/contribution-preview.mp3 for their review.')
        ok, said, used, tokens, cost = agent(name, have[name], PROMPT.format(title=task['title'], brief=brief),
                                            model, args.minutes, dollars)
        if ok and task.get('interactive') and not GIVEN_UP.is_set() and (not needs_image or result_image(image)):
            if queue and task.get('review_queue'):
                return park_review(me, task, name, model, brief, base, said, used, tokens, cost)
            budget = max(.01, dollars - cost) if dollars else 0
            refined = improve_with_feedback(me, task, name, have[name], model, args, budget, brief, said, image)
            if refined:
                ok, said, used, extra, price = refined
                tokens, cost = tokens + extra, cost + price
            said = re.sub(r'^\s*option\s+[123]\s*:.*$', '', said, flags=re.I | re.M).strip()
    finally:
        quiet()
        IN_HAND['task'] = ''
    return finish(args, me, have, task, name, model, dollars, base, ok, said, used, tokens, cost)


def finish(args, me, have, task, name, model, dollars, base, ok, said, used, tokens, cost):
    branch, direct = 'contrib/%s-%s' % (slug(me['name']), task['id'][:8]), me.get('send') != 'git'
    image = COPY / '.local' / 'contribution-result.jpg'
    needs_image = requires_result_image(task)
    if GIVEN_UP.is_set():
        print('The helper no longer holds this task. No work or tokens were submitted.')
        return 'cancelled'
    # Tell the page at once what the AI said is left of the person's allowance.
    ownership = quietly('alive', me, task=task['id'])
    if ownership and ownership.get('held') is False:
        print('This task was reassigned to another helper.' if ownership.get('reason') == 'reassigned'
              else 'The helper no longer holds this task.')
        print('No work or tokens were submitted.')
        return 'cancelled'
    if direct:
        patch = compare()
    else:
        stage()
        patch = git('diff', '--cached', '--binary', 'HEAD')
    if ok and needs_image and not result_image(image):
        draft = keep_uncaptured(task, patch) if patch.strip() else None
        call('POST', 'release', me['token'], {'task': task['id'], 'failed': True})
        print('No JPEG of the rendered result was saved. The task has been handed back.')
        if draft:
            print('The draft patch is saved at %s.' % draft)
        print('See %s for the render output and any missing dependencies.' % LOG)
        return 'failed'
    # A task that checks a visitor's report, or reviews another contributor's work, ends with the agent's verdict.
    # Only the verdict fixed carries changes.
    checking, verdict, reason = bool(task.get('note') or task.get('reviews')), '', ''
    words = 'accept|refuse' if task.get('reviews') else 'fixed|right|wrong|unsure'
    found = checking and list(re.finditer(r'^\W*VERDICT:\s*(%s)\b' % words, said, re.I | re.M))
    if found:
        verdict, reason = found[-1].group(1).lower(), said[found[-1].start():][:1200]
        if verdict != 'fixed':
            patch = b''
    if not checking and re.search(r'^\s*outcome\s*:?\s+no-update\s*$', said, re.I | re.M):
        patch = b''
    if ok and patch.strip() and not direct:
        # The commit carries the person's own git name when they have one.
        signed = ['-c', 'user.name=' + (git('config', 'user.name', check=False).decode(errors='replace').strip() or me['name']),
                  '-c', 'user.email=' + (git('config', 'user.email', check=False).decode(errors='replace').strip() or slug(me['name']) + '@contributor.invalid')]
        git(*signed, 'commit', '--quiet', '-m', task['title'])
        tell(me, task, 'check')
        base, more, price = update(base, signed, lambda prompt: agent(name, have[name], prompt, model, args.minutes, dollars))
        tokens, cost = tokens + more, cost + price
        patch = git('diff', '--binary', base, 'HEAD')
    no_update = not checking and not patch.strip()
    lacking = checking and (not verdict or (verdict == 'fixed' and not patch.strip()))
    if not ok or lacking or len(patch) > 20 * 2 ** 20:
        call('POST', 'release', me['token'], {'task': task['id'], 'failed': True})
        why = 'The agent did not finish' if not ok else 'The agent gave no verdict' if checking and not verdict else 'The agent changed nothing' if lacking else 'The patch is over 20 MB'
        print('%s, so the task was handed back.\n%s' % (why, said[:600]))
        print('The full output is in %s' % LOG)
        if tokens:
            print('About %s AI tokens were used. They are not counted.' % format(tokens, ','))
        return 'failed'
    # A tool that reports no count is credited a rough one: four characters a token.
    fields = {'task': task['id'], 'model': used, 'tokens': tokens or max(1, len(said + patch.decode(errors='replace')) // 4), 'cost': '%.4f' % cost,
              'base': base, 'summary': said if len(said) <= 2000 else said[:1780] + '\n...\n' + said[-200:]}      # the closing score lines are at the end
    if checking:
        fields.update(verdict=verdict, reason=reason)
    if no_update:
        fields['outcome'] = 'no-update'
    tell(me, task, 'send')
    link = push(branch) if not direct and patch.strip() else ''
    if link:
        fields['link'] = link
    # The work is on disk before it is sent, so no network fault and no restart can lose it.
    OUTBOX.mkdir(parents=True, exist_ok=True)
    if local_preview(image):
        shutil.copyfile(image, OUTBOX / (task['id'] + '.jpg'))
    (OUTBOX / (task['id'] + '.patch')).write_bytes(patch)
    (OUTBOX / (task['id'] + '.json')).write_text(json.dumps(fields), encoding='utf-8')
    if not deliver(me, task['id'], SEND_MINUTES):
        return 'failed'
    print('%s: %s AI tokens from %s, about US$%.2f at list prices. Thank you.' % ('Attempt recorded' if no_update else 'Verdict sent (%s)' % verdict if checking else 'Sent for review', format(fields['tokens'], ','), used, cost))
    return 'done'


def crew(args, count):
    """Run several agents side by side, each in its own copy of the repository, and show what each one says."""
    import threading
    command = [sys.executable, '-u', os.path.abspath(__file__), 'work', '--yes', '--minutes', str(args.minutes)]
    command += (['--model', args.model] if args.model else []) + (['--stop-when-empty'] if args.stop_when_empty else [])
    workers = [subprocess.Popen(command + (['--task', args.task] if args.task and slot == 1 else []), env=dict(os.environ, CONTRIBUTE_SLOT=str(slot), CONTRIBUTE_HOME=str(HOME), CONTRIBUTE_SESSION=SESSION, PYTHONIOENCODING='utf-8'),
                                stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT) for slot in range(1, count + 1)]

    def relay(slot, worker):
        for line in worker.stdout:
            if line.strip():
                print('[agent %s] %s' % (slot, line.decode(errors='replace').rstrip()), flush=True)
    listeners = [threading.Thread(target=relay, args=pair, daemon=True) for pair in enumerate(workers, 1)]
    for listener in listeners:
        listener.start()
    try:
        for worker in workers:
            worker.wait()
        for listener in listeners:
            listener.join(5)
    except KeyboardInterrupt:
        for worker in workers:
            worker.terminate()
        raise


def quietly(path, me, ready=None, task=None):
    """A short note to the service that may fail without a word: a sign of life, or a goodbye.

    A sign of life checks ownership and stops the active AI if this helper lost the task.
    """
    try:
        task = IN_HAND['task'] if task is None else task
        body = {'limits': LIMITS, 'task': task, 'limit': LIMIT, 'session': SESSION}
        if ready is not None:
            body['ready'] = ready
        headers = {'authorization': 'Bearer ' + me['token'], 'content-type': 'application/json', 'user-agent': 'kowloon-contribute/2'}
        note = urllib.request.Request('%s/api/contribute/%s' % (SITE, path), json.dumps(body).encode(), headers, method='POST')
        with urllib.request.urlopen(note, timeout=4) as found:
            answer = json.loads(found.read() or b'{}')
        if path == 'alive' and answer.get('stop'):
            STOPPED.set()
            GIVEN_UP.set()
        if path == 'alive' and task and task == IN_HAND['task'] and answer.get('held') is False:
            if answer.get('reason') == 'reassigned' and not GIVEN_UP.is_set():
                print('This task was reassigned to another helper.', flush=True)
            GIVEN_UP.set()
        return answer
    except Exception:
        pass


# Windows drops a close-window handler that nothing refers to, so it is held here.
ON_CLOSE = []


def stay_in_touch(me, goodbye=True):
    """Say every minute that this helper still runs, and say goodbye when it stops.

    The page then shows a stopped helper at once, and a helper that was cut off as running again when it is back.
    A goodbye also hands back the task in hand.
    """
    import atexit, signal, threading

    def beat():
        while not STOPPED.wait(BEAT):
            quietly('alive', me)
    threading.Thread(target=beat, daemon=True).start()
    # A goodbye hands back every task of this person, so only a helper that runs alone for them says it.
    if not goodbye:
        return
    atexit.register(quietly, 'bye', me)
    if os.name == 'nt':
        # Closing the window gives a program a few seconds. That is enough for the goodbye.
        import ctypes
        ON_CLOSE.append(ctypes.WINFUNCTYPE(ctypes.c_int, ctypes.c_uint)(lambda event: quietly('bye', me) or 0 if event in (2, 5, 6) else 0))
        ctypes.windll.kernel32.SetConsoleCtrlHandler(ON_CLOSE[-1], 1)
    else:
        # A closed terminal ends the program the usual way, so the goodbye above is said.
        for name in ('SIGTERM', 'SIGHUP'):
            signal.signal(getattr(signal, name), lambda *_: sys.exit(0))


def obey(args, me, have, has):
    """Work the way the person's contributions page says, until this window is closed.

    The page has the switches: take tasks by itself or only the picked ones, and pause. This loop asks for a task,
    does it, and asks again. When the page says wait, it asks again a minute later.
    """
    page = '%s/progress/contributions.html' % SITE
    print('\nThis computer is now a helper for the project. Leave this window open.'
          '\nChoose what it does on your page: %s\nTo stop, close this window or press Ctrl+C.' % page)
    webbrowser.open(page)
    stay_in_touch(me)
    args.yes, failed = True, 0
    while not STOPPED.is_set():
        try:
            result = one(args, me, have, has)
        except Trouble as trouble:
            print('%s\nTrying again in one minute.' % trouble, flush=True)
            STOPPED.wait(60)
            continue
        if result in ('queued', 'done'):
            failed = 0
        elif result == 'failed':
            # After three failures in a row the AI has likely reached its own usage limit, so the helper rests.
            failed += 1
            if failed % 3 == 0:
                print('Three tasks in a row did not work out. Your AI may have reached its own usage limit. Trying again in 60 minutes.')
                STOPPED.wait(3600)
        elif result == 'review':
            STOPPED.wait(15)
        elif result == 'full':
            print('It starts again when the new week begins, on Monday.')
            STOPPED.wait(3600)
        else:
            STOPPED.wait(ASK if result in ('wait', 'capacity') else WAIT)
    print('Helper stopped from your contributions page.')


def pick(me, have, has):
    """List the waiting tasks that suit this computer and let the person pick the first one. Returns its ID, or nothing."""
    status, found = call('POST', 'choices', me['token'], {'tools': list(have), 'hardware': has})
    tasks, more = (found['tasks'], int(found['waiting']) - len(found['tasks'])) if status == 200 else ([], 0)
    if len(tasks) < 2:
        return ''
    print('\nTasks waiting that suit this computer:')
    for number, task in enumerate(tasks, 1):
        print('  %s. %s' % (number, task['title']))
    if more > 0:
        print('  and %s more' % more)
    typed = input('Type a number to pick one, or press Enter to take the first: ').strip()
    return tasks[int(typed) - 1]['id'] if typed.isdigit() and 0 < int(typed) <= len(tasks) else ''


def run(args):
    global COPY
    me = account(args)
    if me.get('send') != 'git':
        COPY = HOME / ('files' if SLOT < 2 else 'files-%s' % SLOT)
    elif not shutil.which('git'):
        stop('You chose to work with git, but git is not on this computer.',
             'Install it from https://git-scm.com/downloads, or work without it: python contribute.py --send direct')
    have, has = choose(args, me), hardware()
    forever = args.command == 'work'
    if not SLOT:
        print('This computer: ' + describe(has))
    if args.command == 'choose' and sys.stdin.isatty() and args.agents is None:
        typed = input('\nHow many agents may work at once? Press Enter to let the script decide (this computer suits %s): ' % has['agents']).strip()
        args.agents = int(typed) if typed.isdigit() else 0
    if args.agents is not None:
        call('POST', 'agents', me['token'], {'agents': args.agents})
    if args.command == 'choose':
        print('Saved. Start working with: python contribute.py')
        return
    if args.command == 'start':
        return obey(args, me, have, has)
    if sys.stdin.isatty() and not args.yes and not SLOT:
        if not args.task:
            args.task = pick(me, have, has)
        if not forever and args.tasks == 1:
            print('\nHow long should it help?\n  1. One task, then stop'
                  '\n  2. Keep going, one task after another, until your weekly budget is used or you stop it')
            if input('Type 1 or 2 [1]: ').strip() == '2':
                forever = args.yes = True
                args.command = 'work'
                print('Tasks now start one after another without asking. To stop, press Ctrl+C or close this window.')
    team = 1
    if forever and not SLOT:
        # The number set on the command line or the website wins. Left on automatic, the script uses what the computer suits.
        status, mine = call('GET', 'me', me['token'])
        TRUST['on'] = isinstance(mine, dict) and mine.get('trusted') is True
        team = max(1, min(16, int(args.agents or (mine.get('agents') if status == 200 else 0) or has['agents'])))
        print('Agents at once: %s%s' % (team, '' if team <= has['agents'] else '. That is more than this computer suits (%s), so it may slow down' % has['agents']))
    if forever and not args.yes:
        if input('\nTasks will start one after another without asking. Continue? [y/N] ').strip().lower() not in ('y', 'yes'):
            return
        args.yes = True
    if team > 1:
        return crew(args, team)
    # A long task must not look abandoned: after 15 silent minutes the service gives it to someone else.
    stay_in_touch(me, goodbye=False)
    count = failed = empty = 0
    while (forever or count < args.tasks) and not STOPPED.is_set():
        try:
            result = one(args, me, have, has)
        except Trouble as trouble:
            if not forever:
                raise
            print('%s\nTrying again in a minute.' % trouble, flush=True)
            STOPPED.wait(60)
            continue
        if result in ('queued', 'review'):
            empty = 0
            if result == 'review':
                STOPPED.wait(15)
            continue
        # "Nothing for you" can be a passing answer, so a run that stops on an empty queue asks three times first.
        empty = empty + 1 if result == 'none' else 0
        if result == 'capacity' and forever:
            STOPPED.wait(ASK)
            continue
        if 0 < empty < 3 and forever and args.stop_when_empty:
            STOPPED.wait(120)
            continue
        if result in ('none', 'wait') and forever and not args.stop_when_empty:
            print('Checking again in %s minutes. Press Ctrl+C to stop.' % (WAIT // 60))
            STOPPED.wait(WAIT)
            continue
        if result == 'failed' and forever:
            # One task that did not work out does not end a long run. After three in a row the AI has likely
            # reached its own usage limit, so the script rests for an hour and tries again.
            failed += 1
            if failed % 3 == 0:
                print('Three tasks in a row did not work out. Your AI may have reached its own usage limit.'
                      '\nTrying again in 60 minutes. Press Ctrl+C to stop.')
                STOPPED.wait(3600)
            continue
        if result != 'done':
            break
        count, failed = count + 1, 0
    if STOPPED.is_set():
        quietly('bye', me)
        print('Helper stopped from your contributions page.')
    if count:
        print('\nSee what you shared: python contribute.py page')


def check(args):
    """Test each thing the script needs and say plainly what is missing."""
    problems = 0
    recent = sys.version_info >= (3, 8)
    print('%-12s %s' % ('Python', 'ok' if recent else 'MISSING. Install Python 3.8 or newer from https://www.python.org/downloads'))
    problems += not recent
    print('%-12s %s' % ('git', 'ok' if shutil.which('git') else 'not installed, and not needed. The script works without it (--send direct)'))
    ready = 0
    for name in TOOLS:
        why = probe(name)[1]
        print('%-12s %s' % (TOOLS[name]['program'], 'ok, signed in' if not why else why))
        ready += not why
    if not ready:
        print('             At least one of the two is needed.')
    status, _ = call('GET', 'board')
    print('%-12s %s' % ('Site', 'ok, %s answers' % SITE if status == 200 else 'answered %s' % status))
    if SAVED.exists():
        saved = json.loads(SAVED.read_text())
        status, me = call('GET', 'me', saved['token'])
        print('%-12s %s' % ('Account', 'ok, signed in as %s: %s' % (me['name'], budget_words(me)) if status == 200 else me['error']))
    else:
        print('%-12s %s' % ('Account', 'not made yet. Run: python contribute.py'))
    print('%-12s %s' % ('Computer', describe(hardware())))
    if problems or not ready or status != 200:
        stop('Fix the lines above, then run this check again.')
    print('\nEverything is ready.')


def saved_account():
    if not SAVED.exists():
        stop('Not signed in yet. Run: python contribute.py')
    return json.loads(SAVED.read_text())


def status(args):
    code, me = call('GET', 'me', saved_account()['token'])
    if code != 200:
        stop(me['error'])
    print('%s: %s. Agents at once: %s.' % (me['name'], budget_words(me), me.get('agents') or 'automatic'))


def page(args):
    saved_account()
    address = '%s/progress/contributions.html' % SITE
    print('Opening %s' % address)
    if not webbrowser.open(address):
        print('No browser opened. Go to that address and sign in with your account.')

if __name__ == '__main__':
    trust_the_mac_list()
    parser = argparse.ArgumentParser(description=(__doc__ or '').replace('python contribute.py', RUN), formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', nargs='?', default='run', choices=['run', 'start', 'work', 'check', 'choose', 'status', 'page'])
    parser.add_argument('--key', help='the key that links this computer to your account, from Connect this computer on your contributions page; needed on first use')
    parser.add_argument('--tool', action='append', choices=list(TOOLS), help='which AI may work; give it twice for both')
    parser.add_argument('--weekly-tokens', type=int, help='most tokens to share each week')
    parser.add_argument('--weekly-usd', type=float, help='most US dollars to share each week, counted at list prices')
    parser.add_argument('--no-limit', action='store_true', help='no weekly budget')
    parser.add_argument('--send', choices=['direct'], help='Work is always sent as a patch to the project server. Contributors do not push code.')
    parser.add_argument('--tasks', type=int, default=1, help='how many tasks to do in this run')
    parser.add_argument('--task', default='', help='the ID of the task to start with; the list the script shows sets this for you')
    parser.add_argument('--agents', type=int, help='with work: how many agents work side by side; 0 lets the script decide from this computer')
    parser.add_argument('--stop-when-empty', action='store_true', help='with work: stop when no task is waiting, instead of checking again')
    parser.add_argument('--model', help='model for the agent, in place of Claude Sonnet or GPT Astra')
    parser.add_argument('--minutes', type=int, default=45, help='stop a task after this long')
    parser.add_argument('--yes', action='store_true', help='ask nothing: start each task at once and take the setup answers from the other flags')
    chosen = parser.parse_args()
    try:
        {'check': check, 'status': status, 'page': page}.get(chosen.command, run)(chosen)
    except KeyboardInterrupt:
        sys.exit('\nStopped. A task you held returns to the queue by itself after six hours.')
    except EOFError:
        sys.exit('\nNo answer was typed. Add --yes, --tool and --key to run without questions.')
