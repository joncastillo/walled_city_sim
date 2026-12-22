"""Share the embeddings table through Git. It holds hashes and vectors only, no images or text.

  python tools/workflow/vector_sync.py export   write vectors/embeddings.sqlite from the live database
  python tools/workflow/vector_sync.py import   add missing rows from vectors/embeddings.sqlite to the live database
"""

import sqlite3
import sys
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from storage import DB, ROOT  # noqa: E402

FILE = ROOT / "vectors" / "embeddings.sqlite"
SCHEMA = """create table if not exists embeddings(kind text, digest text, model text, version text,
 vector blob, primary key(kind,digest,model,version))"""
ROWS = "select kind,digest,model,version,vector from embeddings where length(vector)>0 order by 1,2,3,4"


def copy(source, dest, replace):
    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as src, closing(
        sqlite3.connect(dest)
    ) as out:
        out.execute(SCHEMA)
        verb = "replace" if replace else "ignore"
        before = out.execute("select count(*) from embeddings").fetchone()[0]
        out.executemany(
            f"insert or {verb} into embeddings values(?,?,?,?,?)", src.execute(ROWS)
        )
        out.commit()
        after = out.execute("select count(*) from embeddings").fetchone()[0]
        out.execute("vacuum")
    return before, after


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "export":
        FILE.parent.mkdir(exist_ok=True)
        FILE.unlink(missing_ok=True)
        print("exported rows:", copy(DB, FILE, True)[1], "->", FILE)
    elif mode == "import":
        before, after = copy(FILE, DB, False)
        print("added rows:", after - before)
    else:
        sys.exit(__doc__)
