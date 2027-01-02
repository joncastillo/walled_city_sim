"""Only update links last written by this importer. Leave hand edits intact."""
from pathlib import Path


SCHEMA = (Path(__file__).resolve().parents[3]/"tools/workflow/023.sql").read_text(encoding="ascii")+"""
create table if not exists kowloon_generated_links(
 object text,source text,tells text,basis text,primary key(object,source,tells));
create table if not exists kowloon_generated_titles(
 id text primary key,title text,link text,kind text);
"""
SCOPE = " where object not like '%fable%'"


def literal(value):
    return "null" if value is None else "'"+str(value).replace("'","''")+"'"


def inserts(table,rows):
    rows = sorted(rows)
    for start in range(0,len(rows),400):
        values = ",".join("("+",".join(map(literal,r))+")" for r in rows[start:start+400])
        yield f"insert into {table} values {values};"


def snapshot(query):
    """Keep manual records outside this project out of the write set."""
    def take(sql):
        return set(map(tuple,query(sql)))
    return (take("select object,source,tells,basis from object_sources"+SCOPE),
            take("select id,title,link,kind from sources"),
            take("select object,source,tells,basis from kowloon_generated_links"+SCOPE),
            take("select id,title,link,kind from kowloon_generated_titles"))


def plan(previous,desired,adopt=None):
    """An initial import can adopt a separately verified legacy export."""
    live,titles,owned,known = previous
    if adopt:
        if owned or known:
            raise ValueError("Sources are already managed")
        owned,known = adopt
        if not owned<=live or not known<=titles:
            raise ValueError("Legacy sources have changed since verification")
    links,labels = desired
    protected = {r[:3] for r in live-owned}
    manual = {r[0] for r in titles-known}
    target = {r for r in links if r[:3] not in protected}
    names = {r for r in labels if r[0] not in manual}
    if len({r[:3] for r in links})!=len(links) or len({r[0] for r in labels})!=len(labels):
        raise ValueError("Conflicting generated source assignments")
    if any("fable" in r[0].lower() for r in links):
        raise ValueError("Unexpected entry outside the city import")
    if {r[1] for r in links}-{r[0] for r in labels}:
        raise ValueError("Missing source title")
    return target,names,owned-target,target-(owned & live),known


def update(previous,desired,adopt=None):
    """Use a single transaction on the scene server. Compare old values again
    at write time, so a concurrent correction cannot be overwritten.
    """
    target,names,retire,add,known = plan(previous,desired,adopt)
    live,titles,managed,recorded = previous
    yield "create temp table retiring as select * from object_sources where 0;"
    yield from inserts("retiring",retire)
    for table in ("object_sources","kowloon_generated_links"):
        yield (f"delete from {table} where (object,source,tells,basis) in "
               "(select object,source,tells,basis from retiring);")
    # Source titles may still be used by other objects. Never remove one.
    old = {row[0]:row[1:] for row in known}
    for row in sorted(names-titles):
        key,title,link,kind = map(literal,row)
        if row[0] in old:
            a,b,c = map(literal,old[row[0]])
            yield (f"update sources set title={title},link={link},kind={kind} where id={key} "
                   f"and title={a} and link is {b} and kind={c};")
        yield f"insert or ignore into sources values ({key},{title},{link},{kind});"
    for row in sorted(names-recorded):
        key,title,link,kind = map(literal,row)
        yield (f"insert or replace into kowloon_generated_titles select id,title,link,kind from sources "
               f"where id={key} and title={title} and link is {link} and kind={kind};")
    # Only claim rows whose exact value is present after the insert.
    yield "create temp table incoming as select * from object_sources where 0;"
    yield from inserts("incoming",add | (target-managed))
    yield "insert or ignore into object_sources select * from incoming;"
    yield ("insert or replace into kowloon_generated_links "
           "select i.* from incoming i join object_sources o using(object,source,tells,basis);")
    yield "drop table incoming;"
    yield "drop table retiring;"


def publish(links,rows,query,execute,adopt=None):
    execute(SCHEMA)
    desired = set(links),set(rows)
    previous = snapshot(query)
    target,names,retire,add,_ = plan(previous,desired,adopt)
    execute("\n".join(update(previous,desired,adopt)))
    live,titles,owned,known = snapshot(query)
    if not target<=live or owned!=target or not names<=titles or not names<=known:
        raise ValueError("Source sync changed concurrently. Inspect the retained records.")
    if not (previous[0]-retire)<=live or live & retire:
        raise ValueError("An unrelated or outdated link changed during import")
    return dict(generated=len(owned),added=len(add),retired=len(retire),preserved=len(live-owned))
