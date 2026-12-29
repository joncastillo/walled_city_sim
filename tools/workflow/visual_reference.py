"""Optional secondary references for independent cutout reviews."""

import json
from decimal import Decimal

FIRST_YEAR, LAST_YEAR = 1987, 1992
SURFACES = {"materials", "wear", "color", "reflections"}
ALLOWED = {"period": SURFACES | {"construction"}, "generated": SURFACES}
MARKER = "\nVisual reference v1: "


def baseline(db, key):
    """Return the fixed references without exposing earlier scores."""
    row = db.execute(
        """select s.detail from scores s join cutouts c on c.id=s.cutout
        where s.cutout=? and s.kind='checker' and c.best is not null
        order by s.rowid desc limit 1""",
        (key,),
    ).fetchone()
    if row and MARKER in (row[0] or ""):
        return json.loads(row[0].rsplit(MARKER, 1)[1])["basis"]
    return None


def reference(db, kind, raw, observed, used, prior):
    from realism import grade

    ratings = raw[kind]
    if not isinstance(ratings, dict) or not ratings or not set(ratings) <= ALLOWED[kind].intersection(observed):
        raise ValueError(f"Unsupported {kind} criteria")
    grade(ratings, {"quality_criteria": list(ratings)})
    asset = raw.get(kind + "_reference")
    if not isinstance(asset, str) or not asset:
        raise ValueError(f"Supply a {kind} reference asset ID")
    row = db.execute("select hash from assets where id=? and status='ready'", (asset,)).fetchone()
    if not row or not row[0] or row[0] in used:
        raise ValueError("Use distinct ready references and render")
    used.add(row[0])
    result = dict(asset=asset, digest=row[0], criteria=sorted(ratings))
    if kind == "period":
        year = raw.get("year")
        source = raw.get("source")
        if type(year) is not int or not isinstance(source, str) or not source.strip():
            raise ValueError("Supply a photo year and source")
        if not prior:
            if not FIRST_YEAR <= year <= LAST_YEAR:
                raise ValueError("New period comparisons require a 1987-1992 photo")
            for metadata, in db.execute("select metadata from library where asset=? and metadata is not null", (asset,)):
                info = json.loads(metadata)
                if isinstance(info, dict) and info.get("kind") == "period" and info.get("year") != year:
                    raise ValueError("Year must match the library record")
        result.update(year=year, source=source)
    return result


def blend(observed, period, generated):
    result = {}
    weights = {}
    for name, score in observed.items():
        photo = 30 if name in period else 0
        guide = (10 if photo else 20) if name in generated else 0
        if not photo and not guide:
            result[name] = score
            continue
        weights[name] = dict(observed=100 - photo - guide, period=photo, generated=guide)
        total = (100 - photo - guide) * Decimal(str(score))
        total += photo * Decimal(str(period.get(name, 0))) + guide * Decimal(str(generated.get(name, 0)))
        result[name] = float(total / 100)
    return result, weights


def cutout_grade(db, cutout, value, cfg, detail):
    from realism import grade

    if MARKER in detail:
        raise ValueError("Reserved visual reference marker")
    raw = json.loads(value) if cfg.get("quality_criteria") and isinstance(value, str) else value
    prior = baseline(db, cutout["id"]) if cutout["best"] is not None else None
    if not isinstance(raw, dict) or "observed" not in raw or "observed" in cfg.get("quality_criteria", []):
        if prior:
            raise ValueError("Keep the references from the baseline")
        score, grades = grade(raw, cfg)
        return score, grades, detail

    if cutout["best"] is not None and not prior:
        raise ValueError("Keep the existing unweighted baseline")
    kinds = set(raw).intersection(ALLOWED)
    fields = {"observed"} | kinds | {kind + "_reference" for kind in kinds}
    if "period" in kinds:
        fields.update(("year", "source"))
    if not kinds or set(raw) != fields or not isinstance(raw["observed"], dict) or not cfg.get("quality_criteria"):
        raise ValueError("Supply observed grades and each reference with its grades")
    _, observed = grade(raw["observed"], cfg)
    used = {cutout["hash"]}
    basis = {"rubric": sorted(observed)}
    for kind in sorted(kinds):
        basis[kind] = reference(db, kind, raw, observed, used, prior)
    combined, basis["weights"] = blend(observed, raw.get("period", {}), raw.get("generated", {}))
    if prior and prior != basis:
        raise ValueError("Keep the references and criteria from the baseline")
    score, grades = grade(combined, cfg)
    record = dict(basis=basis, observed=observed, **{kind: raw[kind] for kind in kinds})
    return score, grades, detail + MARKER + json.dumps(record, sort_keys=True)
