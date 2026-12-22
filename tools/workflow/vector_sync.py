"""Share the catalog records and their embeddings through Git, with no image files.

  python tools/workflow/vector_sync.py export   write vectors/catalog.sqlite from the live database
  python tools/workflow/vector_sync.py import   add missing rows from vectors/catalog.sqlite to the live database

Rows hold ids, descriptions, scores, asset paths and hashes, and the vectors keyed by those hashes.
Photo sources and agent and run ids are left empty. Image files stay in database/ and are not shared.
Import never overwrites a row that already exists.
"""

import sqlite3
import sys
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from storage import DB, ROOT  # noqa: E402

FILE = ROOT / "vectors" / "catalog.sqlite"
# Parents first, so foreign keys hold on import.
TABLES = ["projects", "scenes", "assets", "objects", "photos", "cutouts", "object_references", "embeddings"]
BLANK = {"photos": ("source", "agent", "run"), "objects": ("agent",)}


def select(table):
    if table == "embeddings":
        return "select * from embeddings where length(vector)>0 order by 1,2,3,4"
    return f"select * from {table} order by rowid"


def copy(source, dest, export):
    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as src, closing(
        sqlite3.connect(dest)
    ) as out:
        counts = {}
        for table in TABLES:
            ddl = src.execute("select sql from sqlite_master where name=?", (table,)).fetchone()[0]
            if export:
                out.execute(ddl.replace("CREATE TABLE", "CREATE TABLE IF NOT EXISTS", 1))
            columns = [r[1] for r in src.execute(f"pragma table_info({table})")]
            blank = BLANK.get(table, ()) if export else ()
            rows = [
                tuple(None if c in blank else v for c, v in zip(columns, row))
                for row in src.execute(select(table))
            ]
            before = out.execute(f"select count(*) from {table}").fetchone()[0]
            marks = ",".join("?" * len(columns))
            out.executemany(f"insert or ignore into {table} values({marks})", rows)
            counts[table] = out.execute(f"select count(*) from {table}").fetchone()[0] - before
        out.commit()
        if export:
            out.execute("vacuum")
    return counts


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "export":
        FILE.parent.mkdir(exist_ok=True)
        FILE.unlink(missing_ok=True)
        print("exported:", copy(DB, FILE, True))
    elif mode == "import":
        print("added:", copy(FILE, DB, False))
    else:
        sys.exit(__doc__)
