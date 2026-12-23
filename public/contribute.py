#!/usr/bin/env python3
"""Lend spare Claude Code or Codex usage to the Kowloon Walled City project.

    python contribute.py              set up on first use, then do one task
    python contribute.py work         keep taking tasks until your budget is reached or you press Ctrl+C,
                                      with as many agents side by side as this computer suits (or --agents N)
    python contribute.py --tasks 3    do up to three tasks
    python contribute.py check        test that everything needed is installed and signed in
    python contribute.py choose       choose again which AI works, your weekly budget and how work is sent
    python contribute.py status       show your budget and what you gave this week
    python contribute.py page         open your contributions page, signed in

The script is a worker. It takes one task from the project's queue, lets your own Claude Code or Codex
do it in a private copy of the repository, and sends the changes back for the owner to review.
It reports what this computer has (memory, graphics card, free disk, Blender) so it is only handed work it can do.

The private copy is brought up to date with the project's main branch before every task and again after it.
When main changed in the meantime, it is merged in and the agent settles any conflicts.
Finished work goes to the project's server as a patch. With --send github it is also pushed as a branch
named contrib/your-name-taskcode with your own GitHub login, when the owner has given you write access.

Your AI login and keys never leave this computer. Nothing is installed and no admin rights are needed.
The agent may only read and edit files inside that private copy. You see each task before it starts.
Needs Python 3.8 or newer, git, and Claude Code or Codex already signed in.
Everything it keeps is in the folder .kowloon-contribute in your home folder. Delete it to undo.
"""
import argparse, json, os, platform, shutil, subprocess, sys, time, urllib.error, urllib.parse, urllib.request, uuid, webbrowser
from pathlib import Path
from typing import NoReturn

SITE = os.environ.get('CONTRIBUTE_URL', 'https://kowloon.joncastillo.dev').rstrip('/')
REPO = os.environ.get('CONTRIBUTE_REPO', 'https://github.com/joncastillo/walled_city_sim.git')
HOME = Path(os.environ.get('CONTRIBUTE_HOME') or Path.home() / '.kowloon-contribute').expanduser().resolve()
# Several agents can work side by side. Each is its own run of this script with a slot number and its own copy.
SLOT = int(os.environ.get('CONTRIBUTE_SLOT') or 0)
SAVED, COPY = HOME / 'account.json', HOME / ('walled_city_sim' if SLOT < 2 else 'walled_city_sim-%s' % SLOT)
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
LOG = HOME / ('last-run%s.txt' % ('-%s' % SLOT if SLOT > 1 else ''))
PROMPT = """You are helping the open Kowloon Walled City project, in this repository, as an outside volunteer.
Do the task below and nothing else. Follow AGENTS.md. Read and change files only inside this folder.
Pictures, models and sound files are not in this copy, so do not look for them.
Do not commit, push or open a pull request. Your changes are collected as a patch for the owner to review.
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


def stop(*lines) -> NoReturn:
    """End with a plain message the person can act on."""
    sys.exit('\n' + '\n'.join(lines))


def call(method, path, token=None, body=None, files=None):
    """One request to the contributor service. Returns the status and the answer."""
    headers, data = {'user-agent': 'kowloon-contribute/2'}, None
    if token:
        headers['authorization'] = 'Bearer ' + token
    if files:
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
        if error.code == 401 and token:
            stop('Cannot sign in to %s: your saved sign-in key was not accepted.' % SITE,
                 'Sign in again with: python contribute.py --key YOUR_KEY',
                 'Your key is on your contributions page. To start a new account instead, delete %s' % SAVED)
        if error.code == 403:
            stop('Cannot sign in to %s: %s.' % (SITE, answer.get('error', 'this account is blocked')))
        return error.code, answer
    except (urllib.error.URLError, OSError) as error:
        stop('Cannot reach %s: %s' % (SITE, getattr(error, 'reason', error)), 'Check your internet connection and try again.')


def probe(name):
    """Is the tool here and signed in? Returns its path and, when it cannot be used, the reason."""
    tool, path = TOOLS[name], shutil.which(name)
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
        else:
            ram, free = os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES'), os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_AVPHYS_PAGES')
    except (OSError, ValueError, AttributeError, subprocess.TimeoutExpired):
        pass
    gpu, vram, smi = '', 0, shutil.which('nvidia-smi')
    if smi:
        try:
            cards = subprocess.run([smi, '--query-gpu=name,memory.total', '--format=csv,noheader,nounits'], capture_output=True, timeout=30).stdout.decode(errors='replace')
            # The largest single card decides what fits. Memory is reported in mebibytes.
            for line in cards.strip().splitlines():
                name, _, size = line.rpartition(',')
                if int(size) > vram:
                    gpu, vram = name.strip(), int(size)
        except (OSError, ValueError, subprocess.TimeoutExpired):
            pass
    HOME.mkdir(parents=True, exist_ok=True)
    has = {'os': platform.system(), 'cores': os.cpu_count() or 0, 'ram': round(ram / 2 ** 30), 'free': (free or ram // 2) // 2 ** 30, 'gpu': gpu, 'vram': round(vram / 1024),
           'disk': shutil.disk_usage(str(HOME)).free // 2 ** 30, 'programs': [name for name in ('blender', 'node', 'python', 'git') if name == 'python' or shutil.which(name)]}
    # An agent thinks in the cloud, but its tool, its copy of the project and the commands it runs live here.
    # So: one agent for every 4 processor cores, every 4 GB of free memory and every 2 GB of free disk. More than 8 only meets the AI provider's rate limits.
    has['agents'] = max(1, min(has['cores'] // 4, has['free'] // 4, has['disk'] // 2, MOST))
    return has


def describe(has):
    card = '%s with %s GB' % (has['gpu'], has['vram']) if has['gpu'] else 'no NVIDIA graphics card'
    return '%s, %s cores, %s GB memory (%s GB free), %s, %s GB free disk, programs: %s. Suits %s at once.' % (
        has['os'], has['cores'], has['ram'], has['free'], card, has['disk'], ', '.join(has['programs']), '1 agent' if has['agents'] == 1 else '%s agents' % has['agents'])


def tick(found, chosen):
    """A checkbox list in the terminal. Returns the ticked tools."""
    names, chosen = list(TOOLS), [name for name in chosen if not found[name][1]]
    while True:
        print('\nWhich AI may work for the project? Tick one or both.')
        for number, name in enumerate(names, 1):
            print('  [%s] %s  %-37s %s' % ('x' if name in chosen else ' ', number, TOOLS[name]['label'], 'ready' if not found[name][1] else 'not ready'))
        typed = input('Type a number to tick or untick it. Press Enter when you are done: ').strip()
        if not typed and chosen:
            return chosen
        if not typed:
            print('Tick at least one first.')
        for part in typed.replace(',', ' ').split():
            name = names[int(part) - 1] if part.isdigit() and 0 < int(part) <= len(names) else None
            if not name:
                print('Type 1 or 2.')
            elif found[name][1]:
                print('\n' + found[name][1])
            elif name in chosen:
                chosen.remove(name)
            else:
                chosen.append(name)


def ask_budget():
    """No limit, a number of tokens, or a number of US dollars at API prices, each week."""
    print('\nHow much may the project use each week?\n  1  No limit\n  2  A number of tokens\n  3  A number of US dollars, counted at API prices')
    while True:
        kind = input('Choose 1, 2 or 3 [2]: ').strip() or '2'
        if kind == '1':
            return {}
        if kind in ('2', '3'):
            break
    while True:
        typed = input('Tokens each week [1000000]: ' if kind == '2' else 'US dollars each week [5]: ').strip().replace(',', '').lstrip('$')
        try:
            amount = float(typed) if typed else (1000000 if kind == '2' else 5)
        except ValueError:
            amount = 0
        if amount > 0:
            return {'weekly_cap': int(amount)} if kind == '2' else {'weekly_usd': amount}
        print('Type a number above zero.')


def ask_send():
    print('\nHow should finished work be sent?\n  1  As a patch to the project\'s server. No GitHub account is needed'
          '\n  2  Also as a branch pushed with your own GitHub login. Needs write access from the owner')
    while True:
        kind = input('Choose 1 or 2 [1]: ').strip() or '1'
        if kind in ('1', '2'):
            return 'patch' if kind == '1' else 'github'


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
        return '%s of %s tokens used this week' % (format(me.get('used_this_week', 0), ','), format(me['weekly_cap'], ','))
    return 'no weekly limit, %s tokens used this week' % format(me.get('used_this_week', 0), ',')


def save(me):
    HOME.mkdir(parents=True, exist_ok=True)
    SAVED.write_text(json.dumps(me, indent=1))
    try:
        SAVED.chmod(0o600)
    except OSError:
        pass
    return me


def account(args):
    """The saved account, made or signed in on first use. The sign-in key stays in your home folder."""
    asking, budget = sys.stdin.isatty() and not args.yes, budget_from(args)
    if args.key or not SAVED.exists():
        key = args.key or (input('\nSign-in key from the website (press Enter if you have none): ').strip() if asking and not args.name else '')
        if key:
            status, found = call('GET', 'me', key)
            if status != 200:
                stop('Cannot sign in: ' + found['error'])
            me = save({'name': found['name'], 'token': key, 'site': SITE})
            print('Signed in as %s.' % me['name'])
        else:
            if not args.name and not asking:
                stop('First run: add --name "Your Name", or --key YOUR_KEY to use an account made on the website.')
            name = args.name or input('Display name for the public board: ').strip()
            if budget is None:
                budget = ask_budget() if asking else {'weekly_cap': 1000000}
            status, made = call('POST', 'join', body=dict(budget, name=name))
            if status != 201:
                stop('Cannot join: ' + made['error'])
            me = save({'name': made['name'], 'token': made['token'], 'site': SITE})
            print('Joined as %s.' % me['name'])
            budget = None
    else:
        me = json.loads(SAVED.read_text())
    if budget is None and args.command == 'choose':
        budget = ask_budget()
    if budget is not None:
        call('POST', 'cap', me['token'], budget)
    if args.send or 'send' not in me or args.command == 'choose':
        me = save(dict(me, send=args.send or (ask_send() if asking else 'patch')))
    return me


def choose(args, me):
    """Which tools may work. Asked with checkboxes on first use, then remembered."""
    found = {name: probe(name) for name in TOOLS}
    ready = [name for name in TOOLS if not found[name][1]]
    asked, before = list(dict.fromkeys(args.tool or [])), list(me.get('tools') or [])
    if asked:
        for name in asked:
            if found[name][1]:
                stop(found[name][1])
        chosen = asked
    elif args.command != 'choose' and [name for name in before if name in ready]:
        for name in before:
            if name not in ready:
                print('Skipping %s. %s' % (TOOLS[name]['label'], found[name][1]))
        return {name: found[name][0] for name in before if name in ready}
    elif not ready:
        stop(*[found[name][1] for name in TOOLS])
    elif args.yes or not sys.stdin.isatty():
        stop('Say which AI may work: add --tool claude or --tool codex.', *[found[name][1] for name in TOOLS if found[name][1]])
    else:
        chosen = tick(found, before)
    me['tools'] = chosen
    save(me)
    print('Working with: ' + ', '.join(TOOLS[name]['label'] for name in chosen))
    return {name: found[name][0] for name in chosen}


def git(*args, cwd=None, check=True):
    done = subprocess.run(['git', *args], cwd=str(cwd or COPY), capture_output=True)
    if check and done.returncode:
        stop('git %s failed:' % args[0], done.stderr.decode(errors='replace').strip(), 'If the private copy is damaged, delete %s and run again.' % COPY)
    return done.stdout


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


def agent(name, path, prompt, model, minutes, dollars):
    """Run the agent on the task without a screen. Returns ok, summary, model, tokens used and their API price."""
    if name == 'claude':
        told = subprocess.run([path, '--help'], capture_output=True).stdout.decode(errors='replace')
        # Restricted mode removes the tools that run commands and keeps file tools inside this folder.
        limits = ['--restricted'] if '--restricted' in told else [
            '--allowedTools', 'Read,Edit,Write,Glob,Grep', '--disallowedTools', 'Bash,WebFetch,WebSearch']
        command = [path, '-p', '--output-format', 'json', '--permission-mode', 'acceptEdits', *limits, '--model', model]
        if dollars and '--max-budget-usd' in told:
            command += ['--max-budget-usd', '%.2f' % dollars]
    else:
        # The Codex sandbox lets commands write only inside this folder.
        command = [path, 'exec', '--json', '--sandbox', 'workspace-write', '--skip-git-repo-check', '--model', model, '-']
    try:
        done = subprocess.run(command, cwd=str(COPY), input=prompt.encode(), capture_output=True, timeout=minutes * 60)
    except subprocess.TimeoutExpired:
        return False, 'The agent ran past %s minutes and was stopped. Add --minutes N to allow longer.' % minutes, model, 0, 0
    except OSError as error:
        return False, 'Cannot start %s: %s' % (TOOLS[name]['program'], error), model, 0, 0
    out, problems = done.stdout.decode(errors='replace'), done.stderr.decode(errors='replace')
    LOG.write_text(out + '\n' + problems, encoding='utf-8')
    ok, said, used, tokens, cost = read_claude(out) if name == 'claude' else read_codex(out)
    ok = ok and done.returncode == 0
    if not ok:
        said = explain(name, model, out + problems) or (said or problems or out).strip()[-600:]
    return ok, said or out[-600:], used or model, tokens, cost


def read_claude(out):
    try:
        data = json.loads(out)
    except ValueError:
        return False, '', '', 0, 0
    per = {name: use.get('inputTokens', 0) + use.get('outputTokens', 0) + use.get('cacheCreationInputTokens', 0)
           for name, use in (data.get('modelUsage') or {}).items()}
    if not per:
        use = data.get('usage') or {}
        per = {'claude': use.get('input_tokens', 0) + use.get('output_tokens', 0) + use.get('cache_creation_input_tokens', 0)}
    return not data.get('is_error'), data.get('result') or '', max(per, key=lambda name: per[name]), sum(per.values()), data.get('total_cost_usd') or 0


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


def one(args, me, have, has):
    """Take one task and do it. Returns done, none (nothing to take), declined or failed."""
    status, mine = call('GET', 'me', me['token'])
    left = max(0.01, float(mine['weekly_usd']) - float(mine['usd_this_week'])) if status == 200 and mine.get('weekly_usd') else 0
    status, task = call('POST', 'claim', me['token'], {'tools': list(have), 'hardware': has, 'slot': SLOT})
    if status == 404:
        print('\n' + task.get('error', 'No task is waiting right now') + '.')
        return 'none'
    if status == 409:
        print('\n%s. Thank you. Change it with: python contribute.py choose' % task['error'])
        return 'full'
    if status != 200:
        stop('Cannot take a task: ' + task['error'])
    name = task['needs'] if task.get('needs') in have else next(iter(have))
    label, model = TOOLS[name]['label'], args.model or TOOLS[name]['model']
    print('\nTask: %s\n\n%s\n' % (task['title'], task['brief']))
    if not args.yes and input('Let %s do this task now? [y/N] ' % label).strip().lower() not in ('y', 'yes'):
        call('POST', 'release', me['token'], {'task': task['id']})
        print('Task handed back. Nothing was run.')
        return 'declined'
    branch = 'contrib/%s-%s' % (slug(me['name']), task['id'][:8])
    base = fresh(branch)
    print('%s is working. This can take a while...' % label)
    ok, said, used, tokens, cost = agent(name, have[name], PROMPT.format(title=task['title'], brief=task['brief']), model, args.minutes, left)
    stage()
    patch = git('diff', '--cached', '--binary', 'HEAD')
    if ok and patch.strip():
        # The commit carries the person's own git name when they have one.
        signed = ['-c', 'user.name=' + (git('config', 'user.name', check=False).decode(errors='replace').strip() or me['name']),
                  '-c', 'user.email=' + (git('config', 'user.email', check=False).decode(errors='replace').strip() or slug(me['name']) + '@contributor.invalid')]
        git(*signed, 'commit', '--quiet', '-m', task['title'])
        base, more, price = update(base, signed, lambda prompt: agent(name, have[name], prompt, model, args.minutes, left))
        tokens, cost = tokens + more, cost + price
        patch = git('diff', '--binary', base, 'HEAD')
    if not ok or not patch.strip() or len(patch) > 20 * 2 ** 20:
        call('POST', 'release', me['token'], {'task': task['id']})
        why = 'The agent did not finish' if not ok else 'The agent changed nothing' if not patch.strip() else 'The patch is over 20 MB'
        print('%s, so the task was handed back.\n%s' % (why, said[:600]))
        print('The full output is in %s' % LOG)
        if tokens:
            print('About %s tokens were used. They are not counted.' % format(tokens, ','))
        return 'failed'
    # A tool that reports no count is credited a rough one: four characters a token.
    fields = {'task': task['id'], 'model': used, 'tokens': tokens or max(1, len(said + patch.decode(errors='replace')) // 4), 'cost': '%.4f' % cost,
              'base': base, 'summary': said[:2000]}
    link = push(branch) if me.get('send') == 'github' else ''
    if link:
        fields['link'] = link
    status, sent = call('POST', 'submit', me['token'], fields, {'patch': ('work.patch', patch)})
    if status != 201:
        stop('The work could not be sent: ' + sent['error'])
    print('Sent for review: %s tokens from %s, about US$%.2f at API prices. Thank you.' % (format(fields['tokens'], ','), used, cost))
    return 'done'


def crew(args, count):
    """Run several agents side by side, each in its own copy of the repository, and show what each one says."""
    import threading
    command = [sys.executable, '-u', os.path.abspath(__file__), 'work', '--yes', '--minutes', str(args.minutes)]
    command += (['--model', args.model] if args.model else []) + (['--stop-when-empty'] if args.stop_when_empty else [])
    workers = [subprocess.Popen(command, env=dict(os.environ, CONTRIBUTE_SLOT=str(slot), CONTRIBUTE_HOME=str(HOME), PYTHONIOENCODING='utf-8'),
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


def run(args):
    if not shutil.which('git'):
        stop('Cannot find git on this computer. Install it from https://git-scm.com/downloads and run this script again.')
    me = account(args)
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
    team = 1
    if forever and not SLOT:
        # The number set on the command line or the website wins. Left on automatic, the script uses what the computer suits.
        status, mine = call('GET', 'me', me['token'])
        team = max(1, min(16, int(args.agents or (mine.get('agents') if status == 200 else 0) or has['agents'])))
        print('Agents at once: %s%s' % (team, '' if team <= has['agents'] else '. That is more than this computer suits (%s), so it may slow down' % has['agents']))
    if forever and not args.yes:
        if input('\nTasks will start one after another without asking. Continue? [y/N] ').strip().lower() not in ('y', 'yes'):
            return
        args.yes = True
    if team > 1:
        return crew(args, team)
    count = 0
    while forever or count < args.tasks:
        result = one(args, me, have, has)
        if result == 'none' and forever and not args.stop_when_empty:
            print('Checking again in %s minutes. Press Ctrl+C to stop.' % (WAIT // 60))
            time.sleep(WAIT)
            continue
        if result != 'done':
            break
        count += 1
    if count:
        print('\nSee what you gave: python contribute.py page')


def check(args):
    """Test each thing the script needs and say plainly what is missing."""
    problems = 0
    for name, path, fix in [('Python', sys.version_info >= (3, 8), 'Install Python 3.8 or newer from https://www.python.org/downloads'),
                            ('git', shutil.which('git'), 'Install it from https://git-scm.com/downloads')]:
        print('%-12s %s' % (name, 'ok' if path else 'MISSING. ' + fix))
        problems += not path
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
        stop('Not joined yet. Run: python contribute.py')
    return json.loads(SAVED.read_text())


def status(args):
    code, me = call('GET', 'me', saved_account()['token'])
    if code != 200:
        stop(me['error'])
    print('%s: %s. Agents at once: %s.' % (me['name'], budget_words(me), me.get('agents') or 'automatic'))


def page(args):
    # The key rides after the # sign, which a browser never sends to the server.
    address = '%s/progress/contributions.html' % SITE
    print('Opening %s' % address)
    if not webbrowser.open(address + '#key=' + saved_account()['token']):
        print('No browser opened. Go to that address and sign in with the key in %s' % SAVED)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', nargs='?', default='run', choices=['run', 'work', 'check', 'choose', 'status', 'page'])
    parser.add_argument('--name', help='display name for a new account, asked on first use')
    parser.add_argument('--key', help='sign-in key of an account made on the website')
    parser.add_argument('--tool', action='append', choices=list(TOOLS), help='which AI may work; give it twice for both')
    parser.add_argument('--weekly-tokens', type=int, help='most tokens to give each week')
    parser.add_argument('--weekly-usd', type=float, help='most US dollars to give each week, counted at API prices')
    parser.add_argument('--no-limit', action='store_true', help='no weekly budget')
    parser.add_argument('--send', choices=['patch', 'github'], help='send work as a patch to the project, or also push a branch with your GitHub login')
    parser.add_argument('--tasks', type=int, default=1, help='how many tasks to do in this run')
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
        sys.exit('\nNo answer was typed. Add --yes, --tool and --name or --key to run without questions.')
