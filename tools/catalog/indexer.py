"""Index tracked programs and trace how the repository refers to them."""
import json
import os
from pathlib import Path
import re
import subprocess

from purpose import describe, role

ROOT = Path(__file__).resolve().parents[2]
BASES = ("tools","project/tools")
OUTPUT = "tools/catalog/data.js"
CODE = set("py ts js mjs sql ps1 sh html cpp hpp css Dockerfile".split())
TEXT = CODE | set("txt md json jsonc toml yml".split())
SKIP = ("project/public/","project/components/","project/world/","project/progress/updates/archive/")
MARK = "<!-- tool directory -->"


def tracked():
    raw = subprocess.check_output(["git","ls-files","-z"],cwd=ROOT)
    return [p for p in raw.decode("utf8").split("\0") if p and "fable-zone" not in p and p!=OUTPUT]


def program(path):
    name = path.rsplit("/",1)[-1]
    return path.startswith(("tools/","project/tools/")) and name.rsplit(".",1)[-1] in CODE


def before_marker(text):
    return re.split("^"+re.escape(MARK)+"$",text,maxsplit=1,flags=re.M)[0]


def read(path):
    return (ROOT/path).read_text("utf-8-sig",errors="replace")


def table(path):
    for line in read(path).splitlines():
        if line.strip() and not line.startswith("#"):
            yield line.split("|")


def families():
    groups,notes,links = {},{},{}
    seen = set()
    for base in BASES:
        for folder,area,title,goal,example in table(base+"/catalog/folders.txt"):
            key = base+"/"+folder
            if key in groups or ".." in folder.split("/") or not folder.strip("/"):
                raise ValueError("Check folder "+key)
            groups[key] = dict(path=key,area=area,title=title,goal=goal,example=example)
        for source,folder,goal in table(base+"/catalog/descriptions.txt"):
            path = base+"/"+source
            if path in seen:
                raise ValueError("Duplicate tool "+path)
            seen.add(path)
            if goal:
                notes[path] = goal
            if folder:
                links[path] = base+"/"+folder
    return groups,notes,links


def paths(files):
    """Match real paths, local imports and unambiguous sibling names, not substrings."""
    names = {}
    for path in files:
        name = path.rsplit("/",1)[1]
        names.setdefault(name,[]).append(path)
        if path.endswith((".ts",".py",".js")):
            names.setdefault(name.rsplit(".",1)[0],[]).append(path)
    pattern = re.compile(r"(?:[.\w-]+/)*([.\w-]+)")

    def targets(path,text):
        parent = os.path.dirname(path)
        for hit in pattern.finditer(text):
            ref,name = hit.group(),hit.group(1)
            options = names.get(name)
            if not options:
                continue
            if "." not in name and "/" not in ref:
                prefix = text[max(0,hit.start()-9):hit.start()]
                if not (prefix.endswith(("import ","from ")) or prefix.endswith(("'","\"")) and name.startswith("check-")):
                    continue
            relative = os.path.normpath(os.path.join(parent,ref)).replace("\\","/")
            for option in options:
                candidate = option if "." in name else option.rsplit(".",1)[0]
                if ref.startswith(("./","../")):
                    same = relative==candidate or ref.lstrip("./")==candidate
                elif "/" in ref:
                    same = ref in (candidate,candidate.removeprefix("project/")) or relative==candidate
                else:
                    same = relative==candidate or "." in name and len(options)==1
                if same and path!=option:
                    yield option
    return targets


def references(paths_in,programs):
    targets = paths(programs)
    refs = {path:set() for path in programs}
    commands = {path:[] for path in programs}
    for script,text in json.loads(read("package.json"))["scripts"].items():
        working = "project/" if text.startswith("cd project &&") else ""
        for target in set(targets(working+"package.json",text)):
            if working and not target.startswith(working) and "../"+target not in text:
                continue
            commands[target].append("npm run "+script)
    for path in paths_in:
        if path.startswith(SKIP) or path.rsplit(".",1)[-1] not in TEXT or path.endswith("lock.json"):
            continue
        if path.endswith("fable-shot.mjs") or path.endswith(("/catalog/descriptions.txt","/catalog/folders.txt")):
            continue
        if (ROOT/path).stat().st_size>512000:
            continue
        text = before_marker(read(path))
        if path=="package.json" or text.startswith("// Compatibility entry point.") or text.startswith('"""Keep the original gesture'):
            continue
        for target in targets(path,text):
            if path.startswith("tools/catalog/") and not target.startswith(("tools/catalog/","tools/index.html")):
                continue
            refs[target].add(path)
    for name,items in commands.items():
        if items:
            refs[name].add("package.json")
    return refs,commands


def index():
    files = tracked()
    programs = [p for p in files if program(p)]
    groups,notes,links = families()
    unknown = sorted((notes.keys()|links.keys())-set(programs))
    if unknown:
        raise ValueError("Missing programs "+", ".join(unknown))
    refs,commands = references(files,programs)
    result = []
    for path in programs:
        parent,name = path.rsplit("/",1)
        restricted = name=="fable-shot.mjs"
        text = "" if restricted else read(path)
        folder = links.get(path,parent)
        redirect = None
        if text.startswith("// Compatibility entry point."):
            redirect = parent+"/"+text.split("'")[1].removeprefix("./")
        if text.startswith('"""Keep the original gesture command'):
            redirect = parent+"/keung-motion/gestures.py"
        if redirect:
            if redirect not in refs:
                raise ValueError("Broken launch path "+path)
            folder = redirect.rsplit("/",1)[0]
        if parent=="project/tools" and role(name,text)=="Test":
            folder = parent+"/tests"
        if folder not in groups:
            raise ValueError("Missing folder for "+path)
        kind = role(name,text)
        if redirect:
            kind = "Alias"
        examples = commands[path][:]
        sources = sorted(refs[path],key=lambda p:(p.endswith((".md",".txt")),p))
        status = "Unconfirmed"
        if sources:
            status = "Documented" if sources[0].endswith((".md",".txt")) else "Referenced"
        if examples:
            status = "Package"
        if redirect or text.startswith("// Legacy manifest bridge"):
            status = "Compatibility"
        if restricted:
            status = "Restricted"
        if examples and kind=="Module":
            kind = "Command"
        sensitive = folder.endswith(("/rented-agents","/releases","/contribute/migrations","/contribute","/database"))
        if not examples and not restricted and not redirect:
            example = groups[folder]["example"]
            if path in example.split():
                examples.append(example)
                status = "Documented" if status=="Unconfirmed" else status
            elif not sensitive and kind=="Command" and name.endswith(".py") and "parse_args(" in text and "ArgumentParser(" in text:
                examples.append("python "+path+" --help")
            elif kind=="Test" and name.endswith(".test.mjs"):
                examples.append("node --test "+path)
        label = notes.get(path) or describe(name,text,kind)
        if redirect:
            label = "Keeps the old command working. Use "+redirect+"."
        row = dict(path=path,folder=folder,kind=kind,status=status,description=label)
        if redirect:
            row["redirect"] = redirect
        if examples:
            row["commands"] = examples
        if sources:
            row["links"] = sources[:4]
        if sensitive and kind!="Test":
            row["notice"] = "Review access and side effects before use. This group can change hosted data or infrastructure."
        result.append(row)
    return dict(folders=list(groups.values()),files=result)
