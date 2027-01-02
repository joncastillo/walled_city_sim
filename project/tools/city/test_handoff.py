import sqlite3
import unittest
from collections import Counter

from cutout_sources import BATCHES, CITY, HO, PINS, REVIEW, SHEET, batch, collect, owner
from district_review import review as district
from handoff import SCHEMA, bind, changes, definitions, pending
from marker_review import markers
from place_audit import audit, data
from places import catalog
from survey_review import review as survey


def picture(key,kind,pins,role="hold"):
    parent = CITY+key.split("/")[0]
    return dict(id=key,reviewOf=CITY+key,parent=parent,type=kind,markers=pins,placement=role,
                sources=[CITY+key,parent])


class Extraction(unittest.TestCase):
    def test_assignment(self):
        self.assertEqual(Counter(n for g in PINS.values() for n in g),Counter(range(1,41)))
        self.assertEqual(owner(picture("136-P0","centre visitors",[16,26])),3)
        self.assertEqual(owner(picture("026-P0","towers",[])),8)
        self.assertEqual(owner(picture("038-P1","barber threshold",[13])),2)
        with self.assertRaises(ValueError):
            owner(picture("new","unreviewed",[]))
        with self.assertRaises(ValueError):
            owner(picture("new","two temples",[12,31]))

    def test_sources(self):
        paths = [dict(id=r["id"],sign=s,steps=1,status="clear") for r in data("paths") for s in (1,-1)]
        gaps = audit(catalog(),paths)["gaps"]
        args = (markers(),survey(gaps),district()[0],[])
        views = [picture("026-P0","towers",[]),picture("026-P1","burner",[12]),
                 picture("046-P0","power",[],"comparison"),picture("046-P0/meter-bank","power",[],"comparison"),
                 picture("061-P0","historical",[],"excluded")]
        links = collect(views,*args)
        self.assertIn((batch(1),HO+"114-2"),links)
        self.assertNotIn((batch(4),HO+"114-2"),links)
        self.assertIn((batch(4),HO+"114-1"),links)
        self.assertNotIn((batch(1),CITY+"026-P0"),links)
        self.assertFalse(any(k.endswith("061-P0") for _,k in links))
        self.assertEqual(links[batch(5),CITY+"046-P0/meter-bank"],
                         ("compare",CITY+"046-P0",REVIEW+"046-P0/meter-bank"))
        self.assertTrue(all(links[batch(i),SHEET][0]=="map" for i in range(1,len(BATCHES)+1)))
        with self.assertRaisesRegex(ValueError,"plate"):
            collect(views[3:],*args)

    def test_review_needs_same_frame(self):
        links = {(batch(2),"image"):("study","image",None),
                 (batch(2),"crop"):("compare","image","review")}
        rows = [("image","a","primary","v","image",None),("crop","b","primary","v",None,None),
                ("review",None,"primary",None,None,"crop")]
        bound,attachments,frames = bind(links,rows)
        self.assertEqual(attachments,{(batch(2),"image")})
        self.assertEqual(frames,{"image":"v","crop":"v"})
        self.assertEqual(len(bound),2)
        for i,val in [(1,None),(2,"ours"),(3,"changed")]:
            changed = list(rows[1])
            changed[i] = val
            with self.assertRaises(ValueError):
                bind(links,[rows[0],tuple(changed),rows[2]])

    def test_no_reassignment(self):
        key = batch(1)
        one = {key:definitions()[key]}
        self.assertEqual(changes({},one,set()),list(one.values()))
        self.assertEqual(changes(one,one,set()),[])
        for extra in [dict(status="working"),dict(agent="another"),dict(run="run"),dict(scene="elsewhere")]:
            prior = dict(one[key],description="Work",agent=None,run=None)
            prior.update(extra)
            with self.assertRaises(ValueError):
                changes({key:prior},one,set())
        with self.assertRaises(ValueError):
            changes({},one,{key})

    def test_immutable_links(self):
        task = batch(1)
        row = (task,"image","study",None,None,"a")
        self.assertEqual(pending(set(),{row}),[row])
        self.assertEqual(pending({row},{row}),[])
        with self.assertRaises(ValueError):
            pending({row},{(*row[:-1],"changed")})
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript("create table tasks(id text primary key);"+SCHEMA)
        sql = "insert into kowloon_extraction_sources values(?,?,?,?,?,?)"
        db.execute(sql,row)
        for invalid in [row,(task,"x","study",None,None,None),(task,"x","note",None,None,"file"),
                        (task,"x","map","a",None,"file"),(task,"x","place",None,None,"file")]:
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute(sql,invalid)
