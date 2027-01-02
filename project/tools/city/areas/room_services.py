"""Link a surveyed room to a reviewed map unit while preserving the estimate."""
from copy import deepcopy

from areas import stages, store
from areas.evidence import text
from d1 import statement
from inventory import SCENE


def options(db,lot,floor):
    return db.rows("""select * from kowloon_unit_connections where lot=? and floor=?
                     order by unit""",stages.key(lot),floor)


def resolve(db,plan):
    if not plan.get("meter"):
        if not text(plan.get("serviceGap")) or plan.get("unit") is not None:
            raise ValueError("Give the reviewed meter and unit or explain the unresolved service link")
        return None
    if not text(plan.get("serviceReview")) or type(plan.get("unit")) is not int or plan.get("serviceGap"):
        raise ValueError("Record how the meter and unit were matched to the floor plan")
    lines = [r for r in options(db,plan["lot"],plan["floor"])
             if r["meter"]==plan["meter"] and r["unit"]==plan["unit"]]
    if len(lines)!=1:
        raise ValueError("Check the lot, floor, unit, electrical connection and water feed")
    return lines[0]


def assertion(link):
    """Test again under the host's write lock before registering the room."""
    if not link:
        return []
    keys = ("lot","floor","unit","meter","board","slot","main_fuse","fuse_box","circuit","stop_valve","water_feed")
    test = " and ".join(k+"=?" for k in keys)
    return [statement("insert into area_guard select exists(select 1 from kowloon_unit_connections where "+
                      test+")",tuple(link[k] for k in keys))]


def verified(db,scope):
    plan = scope["plan"]
    link = plan.get("connection")
    if not link:
        raise ValueError("Resolve the room's meter and water feed before fitting the layout")
    if link!=resolve(db,plan):
        raise ValueError("Check the changed unit connections")
    return link


def bind(db,review,save):
    from controls import live
    from queue_map import register
    from room_plan import room_scope
    h,rows = live(db,review["area"])
    record = rows[review["area"]]["record"]
    scope = record["scope"]
    if scope["kind"]!="room":
        raise ValueError("Choose a registered room")
    if stages.key(review["author"])==stages.key(review["reviewer"]):
        raise ValueError("Verify the link with a second reviewer")
    parent = rows[scope["parent"]]["record"]
    stage = stages.current(parent)
    if not stage or stage["stage"]>="09":
        raise ValueError("Reopen the building layout before revising this connection")
    plan = dict(scope["plan"],meter=review["meter"],unit=review["unit"],serviceReview=review["serviceReview"],
                serviceAuthor=review["author"],serviceReviewer=review["reviewer"])
    plan.pop("serviceGap",None)
    link = resolve(db,plan)
    plan["connection"] = link
    after = deepcopy(rows)
    register(after,room_scope(parent["scope"],plan))
    if save:
        store.change(db,h,rows,after,"link-room",accepted=assertion(link))
    return dict(area=scope["area"],connection=link,saved=save)
