"""Search titles and IDs within one verified group of extraction sources."""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import re
import sys

from packet import OUT, PICTURES, read
from title_words import hints, literal_scores

sys.path.insert(0,str(Path(__file__).resolve().parents[4]/"tools/reference-search"))


def words(text):
    return set(re.findall(r"\w+",text.replace("_"," ").casefold()))


def search(data,query,role="study",task=None,limit=4,related=False,rank=None,offset=0):
    tasks,rows,views = data
    terms = words(query)
    if not terms or len(query)>300 or role not in PICTURES or not 1<=limit<=20 or offset<0:
        raise ValueError("Use a search phrase, a single role, a positive limit up to 20 and a non-negative offset")
    if task and (task not in tasks or not task.startswith("city-04/")):
        raise ValueError("Unknown task")
    candidates = []
    for r in rows:
        if r["purpose"]!=role or task and r["task"]!=task:
            continue
        view = views.get(r["source"],{})
        text = view.get("name","").partition(" / ")[2]
        ids = {r["source"].casefold(),view.get("id","").casefold()}
        exact = query.casefold() in ids
        if exact or terms<=words(text):
            match = 2 if exact else 1
        else:
            match = 0
        candidates.append((r,text,match))
    def group(sequence,skip):
        grouped = defaultdict(list)
        for row,text,_ in sequence:
            if row["view"] in skip:
                continue
            item = dict(task=row["task"],source=row["source"])
            if text:
                item["name"] = text
            for k in ("parent","review"):
                if row[k]:
                    item[k] = row[k]
            grouped[row["view"]].append(item)
        return grouped
    direct = group(sorted((c for c in candidates if c[2]),key=lambda c:(-c[2],c[0]["source"])),set())
    result = dict(role=role,total=len(direct),matches=list(direct.values())[offset:offset+limit])
    if offset+limit<len(direct):
        result["nextOffset"] = offset+limit
    pool = [c for c in candidates if c[1] and c[0]["view"] not in direct]
    texts = [c[1] for c in pool]
    lexical = group([pool[i] for i in hints(literal_scores(texts,query))],direct)
    result["wordSuggestions"] = list(lexical.values())[:limit]
    if related and pool:
        try:
            if rank is None:
                from related import scores as rank
            values = rank(texts,query,OUT/"query-vectors")
            if len(values)!=len(texts):
                raise ValueError("Missing scores")
            extra = group([pool[i] for i in hints(values)],set(list(lexical)[:limit]))
            result["modelSuggestions"] = list(extra.values())[:limit]
        except (ImportError,OSError,ValueError,KeyError) as error:
            result["unavailable"] = type(error).__name__
    return result


if __name__=="__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("--task")
    parser.add_argument("--role",choices=PICTURES,default="study")
    parser.add_argument("--limit",type=int,default=4)
    parser.add_argument("--offset",type=int,default=0)
    parser.add_argument("--related",action="store_true",help="Add local Qwen title suggestions")
    try:
        result = search(read(),**vars(parser.parse_args()))
        print(json.dumps(result,ensure_ascii=True,separators=(",",":")))
    except (OSError,KeyError,ValueError) as error:
        parser.error(str(error))
