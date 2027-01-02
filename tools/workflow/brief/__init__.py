"""Summarise an existing scene scan without changing discovery or eligibility."""
from collections import Counter


def options(args):
    if not args or args[0] != "--brief" or len(args)%2 != 1:
        raise ValueError("Use scan RUN --brief [--target ID] [--task ID] [--status NAME] [--limit N] [--after ID]")
    scopes = {"target":set(), "task":set()}
    values = {}
    for flag,value in zip(args[1::2],args[2::2]):
        if not value.strip():
            raise ValueError("Empty filter")
        if flag in ("--target","--task"):
            scopes[flag[2:]].add(value)
        elif flag in ("--limit","--status","--after") and flag[2:] not in values:
            values[flag[2:]] = value
        else:
            raise ValueError("Unknown or repeated filter "+flag)
    limit = int(values.pop("limit","6"))
    if not 1 <= limit <= 50:
        raise ValueError("Choose a limit from 1 to 50")
    if all(scopes.values()):
        raise ValueError("Choose an exact target list or an exact task list")
    return dict(**scopes,limit=limit,**values)


def brief(rows,*,target,task,limit,status=None,after=None):
    selected = [r for r in rows if (not target or r["target"] in target) and (not task or r["id"] in task)]
    counts = Counter(r["status"] for r in selected)
    candidates = sorted((r for r in selected if (status is None or r["status"] == status)
                         and (after is None or r["id"] > after)),key=lambda r:r["id"])
    page = candidates[:limit]
    answer = dict(in_scope=len(selected),outside=len(rows)-len(selected),states=dict(counts),
                  remaining=len(candidates)-len(page),
                  tasks=[{k:v for k,v in row.items() if v is not None} for row in page])
    if answer["remaining"]:
        answer["after"] = page[-1]["id"]
    return answer
