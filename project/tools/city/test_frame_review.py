import sqlite3
from unittest import TestCase

from frame_review import build, update, SCHEMA, reference_frames


class TestImageFamilies(TestCase):
    def test_two_pages_and_a_page_of_photos(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.executescript("""
            create table catalog(id,asset);
            create table assets(id,path,hash,status);
            create table cutouts(id,photo);
            create table library(id,metadata);
            insert into library values('photo-a','{"parent":"sheet"}'),
                ('photo-b','{"parent":"sheet"}'),('detail','{"frame":"photo-a"}');
            insert into cutouts values('crop','photo-b');
        """)
        keys = ["photo-a","photo-b","sheet","detail","crop","copy","print"]
        for k in keys:
            db.execute("insert into catalog values (?,?)",(k,k))
            db.execute("insert into assets values (?,?,?,?)",(k,k,k if k!="copy" else "photo-b","ready"))
        assets = {k:dict(hash=k if k!="copy" else "photo-b",cropOf="photo-b" if k=="crop" else None) for k in keys}
        rows = list(db.execute(reference_frames.QUERY))
        groups = [[("photo-a","photo-a"),("print","print")]]
        target = build(assets,rows,groups)
        views = {k:v for k,_,v in target}
        self.assertEqual({views[k] for k in ("photo-a","print","detail")},{"photo-a"})
        self.assertEqual({views[k] for k in ("photo-b","copy","crop")},{"photo-b"})
        self.assertEqual(views["sheet"],"sheet")
        db.executescript(SCHEMA)
        db.executescript("\n".join(update(target,set())))
        actual = set(db.execute("select * from kowloon_reference_frames"))
        self.assertEqual(actual,target)
        self.assertFalse(list(update(target,actual)))
        with self.assertRaises(ValueError):
            build(assets,rows,[[("print","changed"),("copy","photo-b")]])
        with self.assertRaises(ValueError):
            build(assets,rows[1:],groups)
