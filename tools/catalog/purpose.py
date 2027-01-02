"""Recognise programs and checks without importing or running them."""
import ast
import re

TEST = re.compile(r"(^test_|_test\.|\.test\.)")
PAGE = {"html":"Page","css":"Style","sql":"Migration","Dockerfile":"Build file","hpp":"Module"}
ACTION = re.compile(r"^(?:node |python |run |usage|https?:|[.#/-]|[A-Z0-9_]+=|.*(?:=>|[{}]|[<>]=))",re.I)


def role(name,text):
    if TEST.search(name):
        return "Test"
    if name.startswith(("check-","check_")):
        return "Check"
    suffix = name.rsplit(".",1)[-1]
    if suffix in PAGE:
        return PAGE[suffix]
    if name.endswith("-worker.js") or name=="server.py":
        return "Service"
    if suffix=="py":
        if re.search(r"^if +__name__\s*==|\bargparse\.ArgumentParser\(|\bsys\.argv\[",text,re.M):
            return "Command"
        return "Module" if re.search(r"^(def |class )",text,re.M) else "Script"
    if suffix in ("sh","ps1","cpp"):
        return "Command"
    if suffix=="mjs" and ("process.argv" in text or not re.search("^export ",text,re.M)):
        return "Command"
    return "Module"


def overview(name,text):
    if name.endswith(".py"):
        try:
            doc = ast.get_docstring(ast.parse(text))
            if doc:
                return doc
        except (SyntaxError,ValueError):
            return ""
    if name.endswith(".html"):
        title = re.search(r"<title>([^<]+)</title>",text,re.I)
        if title:
            return "Open "+title[1].strip()+"."
    head = re.search(r"^(?:(?://|# |-- ).+\n)+",re.sub(r"^#!.*\n","",text).lstrip())
    if head:
        return re.sub(r"^(?://|# |-- ) *","",head[0],flags=re.M)
    return ""


def subject(name):
    label = name.rsplit(".",1)[0].removeprefix("test_").removesuffix("_test").removesuffix(".test")
    return re.sub(r"[_-]+"," ",label).strip()


def describe(name,text,kind):
    if kind=="Test":
        return "Run regression checks for "+subject(name)+"."
    comment = " ".join(overview(name,text).split())
    sentence = re.split(r"(?<=[.!?])\s|: ",comment,maxsplit=1)[0].strip()
    if 14<=len(sentence)<=162 and sentence.isascii() and not ACTION.match(sentence) and not sentence.endswith((",",":","-")):
        if not any(token in sentence for token in ("Never ","never ",";",": ","--","@",chr(96),"\\","C:/","D:/")):
            return sentence if sentence.endswith((".","?","!")) else sentence+"."
    if kind=="Migration":
        return "Apply the database change for "+subject(name)+" in migration order."
    if kind=="Style":
        return "Style the "+subject(name)+" interface."
    return ""
