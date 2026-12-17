"""Run with python tools/claude_usage_test.py"""
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from claude_usage import PROJECT, requests
from usage import collect


def line(key, stamp, output, **extra):
    usage = dict(input_tokens=10, cache_creation_input_tokens=300, cache_read_input_tokens=1000,
                 output_tokens=output, cache_creation=dict(ephemeral_5m_input_tokens=100,
                                                           ephemeral_1h_input_tokens=200), **extra)
    return json.dumps(dict(type="assistant", cwd=str(PROJECT), timestamp="2026-12-17T" + stamp + "Z",
                           message=dict(id=key, model="claude-fable-5-2", usage=usage))) + "\n"


with TemporaryDirectory() as temp:
    slug = "".join(c if c.isascii() and c.isalnum() else "-" for c in str(PROJECT))
    folder = Path(temp) / "projects" / slug
    (folder / "s/subagents").mkdir(parents=True)
    (folder / "s.jsonl").write_text(line("a", "23:58:00", 1) + line("a", "23:58:01", 50)
                                    + line("b", "23:59:00", 50, speed="fast"))
    (folder / "resumed.jsonl").write_text(line("a", "23:58:01", 50))
    (folder / "s/subagents/x.jsonl").write_text(line("c", "23:58:30", 50) + line("d", "23:59:30", 50))
    found = list(requests(Path(temp)))
    assert [r[2] for r in found] == ["main", "agent", "main", "agent"]
    assert found[0][4] == (10, 100, 200, 1000, 50)
    assert abs(found[0][5] - .00648) < 1e-9 and abs(found[2][5] - .01296) < 1e-9
    rows, days = collect(("anthropic", *r, None) for r in found)
    assert sum(r["total_tokens"] for r in rows.values()) == 4 * 1360
    assert days == {"2026-12-17": 89}
print("Claude usage checks passed")
