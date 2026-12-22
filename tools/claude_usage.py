"""Read billed Claude requests for this project. Never export conversations."""
import json
import os
import re
from pathlib import Path

def checkout():
    """The main checkout, also when run from a linked worktree, so no session is missed."""
    here = Path(__file__).resolve().parents[1]
    link = here / ".git"
    if link.is_file():
        gitdir = Path(link.read_text(encoding="utf8").split(":", 1)[1].strip())
        if gitdir.parent.name == "worktrees":
            return gitdir.parent.parent.parent.resolve()
    return here


PROJECT = checkout()
REMEMBERED = PROJECT / ".local" / "usage" / "claude-home"
KINDS = ("input", "write_5m", "write_1h", "cached", "output")
# Anthropic API USD per million tokens, read 2026-12-23 from
# https://platform.claude.com/docs/en/about-claude/pricing
# Input, 5-minute write, 1-hour write, cache read, output.
RATES = {
    "claude-fable-5-2": (8, 10, 16, .20, 40),
    "claude-fable-5-1": (10, 12.5, 20, .25, 50),
    "claude-fable-5": (10, 12.5, 20, 1, 50),
    "claude-opus-5-6": (4, 5, 8, .20, 20),
    "claude-opus-5-5": (4, 5, 8, .20, 20),
    "claude-opus-5": (5, 6.25, 10, .50, 25),
    "claude-sonnet-5-6": (2, 2.5, 4, .10, 10),
    "claude-sonnet-5-5": (2, 2.5, 4, .10, 10),
    "claude-sonnet-5": (2, 2.5, 4, .20, 10),
    "claude-haiku-5-5": (.1, .125, .2, .01, .5),
    "claude-haiku-4-5": (1, 1.25, 2, .10, 5),
}
FAST = {"claude-fable-5-2", "claude-opus-5-5", "claude-opus-5"}


def price(model, counts, usage):
    """Return USD for one request, or None when no published rate applies."""
    if model not in RATES or usage.get("service_tier") not in (None, "standard", "batch"):
        return None
    factor = .5 if usage.get("service_tier") == "batch" else 1
    if usage.get("speed") == "fast":
        if model not in FAST:
            return None
        factor *= 2
    if usage.get("inference_geo") == "us":
        factor *= 1.1
    if model == "claude-haiku-5-5" and sum(counts[:4]) > 100000:
        factor *= 5
    return sum(n * rate for n, rate in zip(counts, RATES[model])) * factor / 1e6


def split(usage):
    total = usage.get("cache_creation_input_tokens") or 0
    parts = usage.get("cache_creation") or {}
    hour = parts.get("ephemeral_1h_input_tokens") or 0
    # The breakdown replaces the total. An undivided write uses the 5-minute default.
    return (usage.get("input_tokens") or 0, max(total - hour, 0), hour,
            usage.get("cache_read_input_tokens") or 0, usage.get("output_tokens") or 0)


def home():
    configured = os.environ.get("CLAUDE_CONFIG_DIR")
    if configured:
        REMEMBERED.parent.mkdir(parents=True, exist_ok=True)
        REMEMBERED.write_text(configured, encoding="utf8")
    elif REMEMBERED.is_file():
        configured = REMEMBERED.read_text(encoding="utf8").strip()
    return Path(configured) if configured else Path.home() / ".claude"


def requests(root=None, project=PROJECT):
    """Yield stamp, session files, role, model, counts and USD once per billed request."""
    slug = re.sub(r"[^A-Za-z0-9]", "-", str(project))
    best, sessions = {}, {}
    for path in (root or home()).glob("projects/" + slug + "*/**/*.jsonl"):
        with path.open("rb") as log:
            for line in log:
                if b'"usage"' not in line or not line.endswith(b"\n"):
                    continue
                try:
                    event = json.loads(line)
                except ValueError:
                    continue
                message = event.get("message")
                if event.get("type") != "assistant" or not isinstance(message, dict):
                    continue
                usage = message.get("usage")
                if not usage or not event.get("cwd") or not event.get("timestamp"):
                    continue
                if not Path(event["cwd"]).is_relative_to(project):
                    continue
                counts = split(usage)
                if not any(counts):
                    continue
                # One response spans several lines, and a resumed session copies old ones.
                key = message.get("id") or event.get("requestId") or event["uuid"]
                sessions.setdefault(key, set()).add(str(path))
                size = sum(counts)
                if key in best and best[key][0] >= size:
                    continue
                agent = event.get("isSidechain") or "subagents" in path.parts
                best[key] = size, event["timestamp"], key, "agent" if agent else "main", message, usage
    for _, stamp, key, role, message, usage in sorted(best.values(), key=lambda r: r[1]):
        session = tuple(sorted(sessions[key]))
        # Advisor and compaction passes bill separately from the top-level counts.
        extra = [i for i in usage.get("iterations") or [] if i.get("type") not in (None, "message")]
        for part in [usage, *extra]:
            model = re.sub(r"-20\d{6}$", "", part.get("model") or message.get("model") or "unknown")
            counts = split(part)
            if any(counts):
                yield stamp, session, role, model, counts, price(model, counts, {**usage, **part})
