"""Check title searches on two sets of paraphrases, with one expected photo group per query."""
from find import search
from packet import read

EXAMPLES = [
  ('joss sticks','study',('026-P1','027-P1')),
  ('drawing water from a well','study',('037-P0','037-P0/well')),
  ('water tap in the street','study',('036-P0','039-P0-1','039-P0-1/standpipe','039-P0-2','039-P0-3/standpipe')),
  ('pasta making equipment','study',('020-P1','187-P1')),
  ('food preparation in a wok','study',('188-P0','114-P1')),
  ('power consumption gauge','compare',('046-P0','046-P0/meter-bank')),
  ('utility lines above the alley','compare',('041-P0/overhead-pipes',)),
  ('television antennas','compare',('173-P0','206-P1','204-P4','204-P0')),
  ('opening to climb onto the roof','compare',('205-P4',)),
  ('shanty on top of building','compare',('205-P0','198-P0')),
  ('drying clothes','compare',('198-P0','155-P0','122-P0','013-P0')),
  ('steps for climbing a wall','compare',('088-P1-2',))
]
HOLDOUT = [
  ("shopper at a store","study",("056-P0-1",)),
  ("front office reception","study",("133-P0",)),
  ("blankets in sunshine","compare",("202-P0",)),
  ("family upstairs on the roof","compare",("206-P0",)),
  ("making dumplings","study",("102-P1",)),
  ("mahjong players","study",("117-P0",)),
  ("cloth weaving loom","study",("051-P0","151-P1")),
  ("letters delivered by post","compare",("108-P0-2",)),
  ("police in a lane","compare",("166-P0",)),
  ("rubber products","study",("098-P0",)),
  ("repairing a bird cage","compare",("146-P2-2",)),
  ("TV set in home","study",("162-P0",)),
  ("priest sitting down","study",("131-P0",)),
  ("cooking boxed lunches","compare",("188-P1",))
]


def trial(data,cases,limit=4):
    counts = dict(queries=len(cases),words=0,with_extra=0)
    for query,role,expected in cases:
        raw = search(data,query,role=role,limit=limit)
        more = search(data,query,role=role,limit=limit,related=True)
        if "unavailable" in more:
            raise RuntimeError("Local title search unavailable. Check the model installation")
        if any(raw[k]!=more[k] for k in raw):
            raise ValueError("The local model changed the word results")
        def matched(hits):
            return any(row["source"].removeprefix("library/city-1993/") in expected for group in hits for row in group)
        ordinary = raw["matches"]+raw["wordSuggestions"]
        counts["words"] += matched(ordinary)
        counts["with_extra"] += matched(ordinary+more["modelSuggestions"])
    return counts


if __name__=="__main__":
    snapshot = read()
    for batch in [EXAMPLES,HOLDOUT]:
        print(trial(snapshot,batch))
