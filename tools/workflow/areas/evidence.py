"""Separate location, use and appearance. Hold an unlocated report at its stated scale."""
from collections import Counter
from functools import lru_cache
from hashlib import sha256
from pathlib import Path
import re
import runpy

from .stages import digest


@lru_cache(None)
def selector():
    return runpy.run_path(str(Path(__file__).resolve().parents[2]/"period-variants/choose.py"))["choose"]


def choose_variant(target,family,attempt,direct,comparisons,nearby,percent=65):
    """Keep the existing 65 percent choice. Prefer less used comparison designs."""
    counts = Counter(nearby)
    pool = sorted(set(comparisons))
    if pool:
        least = min(counts[n] for n in pool)
        pool = [n for n in pool if counts[n]==least]
    choice = selector()(target,family,attempt,direct,pool,percent)
    choice["basis"] = "observed" if direct else "fictional" if choice["mode"]=="new-study" else "inferred"
    return choice


def text(s):
    return isinstance(s,str) and bool(s.strip())


def text_hash(words):
    return sha256(words.encode("utf8")).hexdigest()


def sources(rows):
    """Keep an address, the original words or locator, and a stable input fingerprint."""
    items = {}
    for r in rows:
        if not all(text(r.get(k)) for k in ("id","locator","claim","role","type")):
            raise ValueError("Save the source ID, locator, claim, kind and evidence role")
        if r["role"] not in ("primary","comparison","generated","ours") or r["id"] in items:
            raise ValueError("Check for duplicate IDs and unclassified sources")
        if not re.fullmatch("[a-f0-9]{64}",r.get("hash","")):
            raise ValueError("Pin the source file or text revision")
        if r["type"]=="text" and not text(r.get("extract")):
            raise ValueError("Keep the exact text or a reviewed transcription")
        if r["type"]=="text" and r["role"]=="ours" and text_hash(r["extract"])!=r["hash"]:
            raise ValueError("Pin the exact UTF-8 text of the design brief")
        items[r["id"]] = r
    for r in rows:
        if r["role"]=="generated":
            if r.get("basis")!="fictional" or r["type"]!="image":
                raise ValueError("Mark generated images as fictional studies")
            if not all(text(r.get(k)) for k in ("asset","model","prompt","workflow","camera","guide")):
                raise ValueError("Record the model, workflow, prompt, output, guide and camera")
            if type(r.get("seed")) is not int or not r.get("inputs"):
                raise ValueError("Link generated images to their seed and inputs")
            inputs = [items.get(i) for i in r["inputs"]]
            if any(v is None or v["role"]=="generated" for v in inputs):
                raise ValueError("Resolve a study back to its original inputs")
            if not any(v["id"]==r["guide"] and v["role"]=="ours" and v.get("camera")==r["camera"] for v in inputs):
                raise ValueError("Use the locked empty view")
            if not any(v["type"]=="text" for v in inputs):
                raise ValueError("Link the text used to design the study")
    return items


def supports(source,area,claim,year):
    # A building address does not resolve an apartment or the location of an individual object.
    return (source["role"]=="primary" and source.get("area")==area
            and source.get("start",year+1)<=year<=source.get("end",year-1)
            and claim in source.get("supports",()) and not source.get("disputed"))


def usage(rows,area,year):
    confirmed = {s["use"] for s in rows if s.get("use") and supports(s,area,"use",year)}
    if len(confirmed)>1:
        raise ValueError("Conflicting accounts of use need review")
    return next(iter(confirmed),None)


def check_objects(contract):
    items = sources(contract["evidence"])
    year,area = contract["year"],contract["area"]
    intended = usage(items.values(),area,year)
    if intended and intended!=contract["use"]:
        raise ValueError("Respect the documented use of this area")
    if not intended and contract.get("useBasis")!="fictional":
        raise ValueError("Mark an invented activity as fictional")
    if intended and contract.get("useBasis")!="observed":
        raise ValueError("Record the direct source for this activity")
    for obj in contract["objects"]:
        if obj.get("basis") not in ("observed","inferred","fictional"):
            raise ValueError("Record how this object was placed")
        cited = [items.get(s) for s in obj["sources"]]
        if not cited or None in cited:
            raise ValueError("Resolve every object back to its evidence")
        if obj["basis"]=="observed" and not any(supports(s,area,"place/"+obj["id"],year) for s in cited):
            raise ValueError("An observed position needs a matching object and location")
        if obj["basis"]!="fictional" and any(s["role"]=="generated" for s in cited):
            raise ValueError("Mark the generated design as fictional")
        if obj["basis"]=="inferred" and not any(s["role"] in ("primary","comparison") for s in cited):
            raise ValueError("Cite evidence behind an inference")
        if obj["basis"]=="fictional":
            if not text(obj.get("reason")) or not any(s["type"]=="text" for s in cited):
                raise ValueError("Trace a fictional object to its brief and reason")
            if not all(contract.get("search",{}).get(k) for k in ("primary","comparison","gap")):
                raise ValueError("Record both searches and the specific gap")
    return items


def studies(brief):
    """Plan three guide-based studies only for missing details. Workers can also propose a text-only layout."""
    items = sources(brief["evidence"])
    guide = items.get(brief["guide"])
    if not guide or guide["role"]!="ours" or not guide.get("camera"):
        raise ValueError("Choose a registered empty view with a saved camera")
    if not all(brief.get("search",{}).get(k) for k in ("primary","comparison","gap")):
        raise ValueError("Search the local and period collections first")
    if not any(row["type"]=="text" for row in items.values()):
        raise ValueError("Record the text brief")
    if any(supports(row,brief["area"],"layout",brief["year"]) for row in items.values()):
        raise ValueError("Use the known layout. Request a study only for an uncovered detail")
    base = ("Edit <Picture 1>. A fictional study of "+brief["use"]+" in "+brief["place"]+", "+str(brief["year"])+". "+
            brief["activity"]+". Preserve the camera, shell, openings, fixtures and route. "+
            "Limit changes to "+brief["search"]["gap"]+". ")
    variants = ("Show preparations for this activity and where equipment is stored.",
                "Show the same activity underway with distinct work and circulation space.",
                "Show how things are put away afterward, with different wear and arrangement.")
    return [dict(role="generated",basis="fictional",area=brief["area"],prompt=base+v,guide=guide["id"],
                 camera=guide["camera"],seed=int(digest([brief,i])[:8],16),
                 inputs=sorted(k for k,r in items.items() if r["role"]!="generated")) for i,v in enumerate(variants)]
