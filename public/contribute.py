#!/usr/bin/env python3
"""Lend spare Claude Code or Codex usage to the Kowloon Walled City project.

    python contribute.py              join on first use, then do one task
    python contribute.py --tasks 3    do up to three tasks
    python contribute.py status       show your weekly cap and what you gave this week

The script takes one task from the project's queue, lets your own Claude Code or Codex do it in a
private copy of the repository, and sends the changes back as a patch for the owner to review.

Your login and keys never leave this computer. Nothing is installed and no admin rights are needed.
The agent may only read and edit files inside that private copy. You see each task before it starts.
Needs Python 3.8 or newer, git, and Claude Code or Codex already signed in.
Everything it keeps is in the folder .kowloon-contribute in your home folder. Delete it to undo.
"""
import argparse, json, os, shutil, subprocess, sys, urllib.error, urllib.parse, urllib.request, uuid
from pathlib import Path

SITE = os.environ.get('CONTRIBUTE_URL', 'https://kowloon.joncastillo.dev').rstrip('/')
REPO = os.environ.get('CONTRIBUTE_REPO', 'https://github.com/joncastillo/walled_city_sim.git')
HOME = Path(os.environ.get('CONTRIBUTE_HOME') or Path.home() / '.kowloon-contribute')
SAVED, COPY = HOME / 'account.json', HOME / 'walled_city_sim'
# Pictures, models and sound stay out of the copy. Agent tasks change text and code.
HEAVY = 'glb png webp jpg jpeg mp3 mp4 bin hdr exr ktx2 blend woff2 pdf zip'.split()
INSTALL = """Neither Claude Code nor Codex was found on this computer.
Install one, sign in, then run this script again:
  Claude Code  https://code.claude.com/docs
  Codex        https://developers.openai.com/codex/cli"""
PROMPT = """You are helping the open Kowloon Walled City project, in this repository, as an outside volunteer.
Do the task below and nothing else. Follow AGENTS.md. Read and change files only inside this folder.
Pictures, models and sound files are not in this copy, so do not look for them.
Do not commit, push or open a pull request. Your changes are collected as a patch for the owner to review.
When you finish, reply with a short summary of what you changed and anything you could not check.

Task: {title}

{brief}
"""


def call(method, path, token=None, body=None, files=None):
    """One request to the contributor service. Returns the status and the answer."""
    headers, data = {'user-agent': 'kowloon-contribute/1'}, None
    if token:
        headers['authorization'] = 'Bearer ' + token
    if files:
        edge, parts = uuid.uuid4().hex, []
        for key, value in body.items():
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
            return error.code, json.load(error)
        except ValueError:
            return error.code, {'error': 'The site answered %s' % error.code}
    except urllib.error.URLError as error:
        sys.exit('Could not reach %s: %s' % (SITE, error.reason))


def account(args):
    """The saved account, made on first use. The token stays in your home folder."""
    if SAVED.exists():
        me = json.loads(SAVED.read_text())
        if args.weekly_tokens is not None:
            call('POST', 'cap', me['token'], {'weekly_cap': args.weekly_tokens})
        return me
    asking = sys.stdin.isatty()
    if not args.name and not asking:
        sys.exit('First run: add --name "Your Name" and --weekly-tokens N.')
    name = args.name or input('Display name for the public board: ').strip()
    cap = args.weekly_tokens
    if cap is None:
        typed = input('Most tokens to give each week [1000000]: ').strip().replace(',', '') if asking else ''
        cap = int(typed) if typed else 1000000
    status, made = call('POST', 'join', body={'name': name, 'weekly_cap': cap})
    if status != 201:
        sys.exit(made['error'])
    HOME.mkdir(parents=True, exist_ok=True)
    SAVED.write_text(json.dumps({'name': made['name'], 'token': made['token'], 'site': SITE}, indent=1))
    try:
        SAVED.chmod(0o600)
    except OSError:
        pass
    print('Joined as %s. Weekly cap: %s tokens.' % (made['name'], format(cap, ',')))
    return json.loads(SAVED.read_text())


def git(*args, cwd=None, check=True):
    done = subprocess.run(['git', *args], cwd=str(cwd or COPY), capture_output=True)
    if check and done.returncode:
        sys.exit('git %s failed:\n%s' % (args[0], done.stderr.decode(errors='replace')))
    return done.stdout


def fresh(branch):
    """Bring the private copy up to date and start a clean branch for one task."""
    if not (COPY / '.git').exists():
        print('Copying the repository, text and code only. The first time takes a minute...')
        HOME.mkdir(parents=True, exist_ok=True)
        git('clone', '--quiet', '--depth', '1', '--filter=blob:none', '--no-checkout', REPO, str(COPY), cwd=HOME)
        git('sparse-checkout', 'set', '--no-cone', '/*', *['!*.' + kind for kind in HEAVY])
    git('fetch', '--quiet', '--depth', '1', 'origin', 'main')
    git('checkout', '--quiet', '--force', '-B', branch, 'FETCH_HEAD')
    git('clean', '-fdq')


def agent(tool, path, prompt, model, minutes):
    """Run the agent on the task without a screen. Returns ok, summary, model and tokens used."""
    if tool == 'claude':
        told = subprocess.run([path, '--help'], capture_output=True).stdout.decode(errors='replace')
        # Restricted mode removes the tools that run commands and keeps file tools inside this folder.
        limits = ['--restricted'] if '--restricted' in told else [
            '--allowedTools', 'Read,Edit,Write,Glob,Grep', '--disallowedTools', 'Bash,WebFetch,WebSearch']
        command = [path, '-p', '--output-format', 'json', '--permission-mode', 'acceptEdits', *limits]
        command += ['--model', model] if model else []
    else:
        # The Codex sandbox lets commands write only inside this folder.
        command = [path, 'exec', '--json', '--sandbox', 'workspace-write', '--skip-git-repo-check']
        command += (['--model', model] if model else []) + ['-']
    try:
        done = subprocess.run(command, cwd=str(COPY), input=prompt.encode(), capture_output=True, timeout=minutes * 60)
    except subprocess.TimeoutExpired:
        return False, 'The agent ran past %s minutes and was stopped.' % minutes, model or tool, 0
    out = done.stdout.decode(errors='replace')
    (HOME / 'last-run.txt').write_text(out + '\n' + done.stderr.decode(errors='replace'), encoding='utf-8')
    ok, said, used, tokens = read_claude(out) if tool == 'claude' else read_codex(out)
    return ok and done.returncode == 0, said or out[-600:], used or model or tool, tokens


def read_claude(out):
    try:
        data = json.loads(out)
    except ValueError:
        return False, '', '', 0
    per = {name: use.get('inputTokens', 0) + use.get('outputTokens', 0) + use.get('cacheCreationInputTokens', 0)
           for name, use in (data.get('modelUsage') or {}).items()}
    if not per:
        use = data.get('usage') or {}
        per = {'claude': use.get('input_tokens', 0) + use.get('output_tokens', 0) + use.get('cache_creation_input_tokens', 0)}
    return not data.get('is_error'), data.get('result') or '', max(per, key=per.get), sum(per.values())


def read_codex(out):
    tokens, said, model = 0, '', ''
    for line in out.splitlines():
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if not isinstance(event, dict):
            continue
        use = event.get('usage')
        if isinstance(use, dict):
            tokens += max(0, use.get('input_tokens', 0) - use.get('cached_input_tokens', 0)) + use.get('output_tokens', 0)
        item = event.get('item') or {}
        if item.get('type') == 'agent_message' and item.get('text'):
            said = item['text']
        model = event.get('model') or model
    return bool(said), said, model, tokens


def run(args):
    if not shutil.which('git'):
        sys.exit('Install git first: https://git-scm.com/downloads')
    have = {name: shutil.which(name) for name in ('claude', 'codex') if shutil.which(name)}
    if args.tool:
        have = {name: path for name, path in have.items() if name == args.tool}
    if not have:
        sys.exit(INSTALL)
    me = account(args)
    for _ in range(args.tasks):
        status, task = call('POST', 'claim', me['token'], {'tools': list(have)})
        if status == 404:
            print('No task is waiting right now. Thank you. Please try again later.')
            return
        if status != 200:
            sys.exit(task['error'])
        tool = task['needs'] if task.get('needs') in have else next(iter(have))
        print('\nTask: %s\n\n%s\n' % (task['title'], task['brief']))
        if not args.yes and input('Let %s do this task now? [y/N] ' % tool).strip().lower() not in ('y', 'yes'):
            call('POST', 'release', me['token'], {'task': task['id']})
            print('Task handed back. Nothing was run.')
            return
        fresh('contribute/' + task['id'][:8])
        print('%s is working. This can take a while...' % tool.capitalize())
        ok, said, model, tokens = agent(tool, have[tool], PROMPT.format(title=task['title'], brief=task['brief']), args.model, args.minutes)
        # New files of a left-out kind need --sparse. Older git lacks it, so the plain form runs too.
        git('add', '-A', '--sparse', check=False)
        git('add', '-A', check=False)
        patch = git('diff', '--cached', '--binary', 'HEAD')
        if not ok or not patch.strip() or len(patch) > 20 * 2 ** 20:
            call('POST', 'release', me['token'], {'task': task['id']})
            why = 'The agent did not finish' if not ok else 'The agent changed nothing' if not patch.strip() else 'The patch is over 20 MB'
            print('%s, so the task was handed back.\n%s' % (why, said[:600]))
            if tokens:
                print('About %s tokens were used. They are not counted.' % format(tokens, ','))
            return
        # A tool that reports no count is credited a rough one: four characters a token.
        fields = {'task': task['id'], 'model': model, 'tokens': tokens or max(1, len(said + patch.decode(errors='replace')) // 4), 'summary': said[:2000]}
        status, sent = call('POST', 'submit', me['token'], fields, {'patch': ('work.patch', patch)})
        if status != 201:
            sys.exit('The work was not accepted: ' + sent['error'])
        print('Sent for review: %s tokens from %s. Thank you.' % (format(fields['tokens'], ','), model))
        print('It counts once the owner accepts it: %s/progress/contribute.html#%s' % (SITE, urllib.parse.quote(me['name'])))


def status(args):
    if not SAVED.exists():
        sys.exit('Not joined yet. Run: python contribute.py')
    code, me = call('GET', 'me', json.loads(SAVED.read_text())['token'])
    if code != 200:
        sys.exit(me['error'])
    cap = format(me['weekly_cap'], ',') if me['weekly_cap'] else 'no cap'
    print('%s: %s of %s tokens given this week.' % (me['name'], format(me['used_this_week'], ','), cap))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('command', nargs='?', default='run', choices=['run', 'status'])
    parser.add_argument('--name', help='display name, asked on first use')
    parser.add_argument('--weekly-tokens', type=int, help='most tokens to give each week; 0 means no cap')
    parser.add_argument('--tasks', type=int, default=1, help='how many tasks to do in this run')
    parser.add_argument('--tool', choices=['claude', 'codex'], help='use only this tool')
    parser.add_argument('--model', help='model for the agent; the tool default otherwise')
    parser.add_argument('--minutes', type=int, default=45, help='stop a task after this long')
    parser.add_argument('--yes', action='store_true', help='start each task without asking')
    chosen = parser.parse_args()
    try:
        status(chosen) if chosen.command == 'status' else run(chosen)
    except KeyboardInterrupt:
        sys.exit('\nStopped. A task you held returns to the queue by itself after six hours.')
