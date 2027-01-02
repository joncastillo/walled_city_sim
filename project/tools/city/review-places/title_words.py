"""Suggest photograph titles by distinctive words. Keep suggestions apart from literal hits."""
from collections import Counter
from math import log
import re

# Common search terms. A match here is a lead and carries no placement weight.
GROUPS = (
    "tv television", "aerial antenna", "roof rooftop", "incense joss", "noodle pasta",
    "lavatory toilet washroom", "standpipe tap faucet", "pipe hose tubing", "stairs staircase steps",
    "street road", "alley alleyway lane passage", "power electric electricity electrical",
    "hut shack shanty", "bar grille cage", "clothes laundry washing", "bucket pail",
    "apartment flat", "shop store", "house home", "window windows", "workshop factory",
)
ALIASES = {word:group.split()[0] for group in GROUPS for word in group.split()}
COMMON = set("a an the from for to at top on and in by of among out with above beside near into through".split())


def terms(phrase):
    result = set()
    for word in re.findall(r"[a-z0-9]+",phrase.casefold()):
        if word in COMMON:
            continue
        base = word[:-1] if len(word)>3 and word.endswith("s") and not word.endswith("ss") else word
        result.add(ALIASES.get(word,ALIASES.get(base,base)))
    return result


def literal_scores(titles,query):
    docs = [terms(t) for t in titles]
    frequencies = Counter(w for doc in docs for w in doc)
    wanted = terms(query)
    weights = {w:log(1+len(docs)/(1+frequencies[w])) for w in wanted}
    return [sum(weights[w] for w in sorted(wanted & doc))/(1+.08*len(doc)) for doc in docs]


def hints(scores):
    return sorted((i for i,v in enumerate(scores) if v>0),key=lambda i:-scores[i])
