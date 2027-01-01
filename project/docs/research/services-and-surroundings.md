# Service routes and surrounding streets

## The evidence

Lau, Lai and Ho describe electricity from China Light and Power and a
private supply of well water for washing and flushing in their
[2018 study, PDF p. 6](https://hub.hku.hk/bitstream/10722/259448/1/Content.pdf#page=6).
[City in Time](https://www.cityintime.hk/en/article/carpenter-road-ca-1987/)
records resident accounts of metering and water charges. Compare
*City of Darkness* pp. 36-41 and 46-47 with Betty Ho's 1986 plates 058-059.
The latter show drainage separately from overhead cables and low suspended
supply pipes. The archive IDs are in [the plate guide](../../tools/city-book/README.md).

A suspended pipe could supply a building. A visible hose does not tell us
which household paid for water or whether it fed a tank. Keep collected
water, private supply, rain and waste separate. The November 1989 survey
11-NW-15B edition 10 labels an electric substation west of Carpenter Road
Park. There is no verified route from it to a particular meter. Keep the
city sources logical and the local ties estimated.

## What is stored

Run from the repository root with the private scene login.

    python project/tools/city/connections.py
    python tools/workflow/service_links.py cuts PART
    python project/tools/city/references.py --gaps

Use connections.py --publish after reviewing the change. This rebuilds
the generated service graph. Preserve switch states. Review the ID changes
and back up the existing graph before publishing. The private database view
kowloon_service_evidence reports geometry, inferred connection, comparison
and rule per feed. A logical edge does not mean a wire mesh has been drawn.

- Trace the power source, street run, building protection, meter, unit
  fuse box, room circuit, switch or socket and load. Check the other
  dwelling and stair lights stay on when a unit is isolated.
- Trace the water source, main valve, riser, pump, roof tank, outlet,
  downfeed, unit valve and wet fixture. The detailed roofs have modelled
  tanks. Their pump loads use common circuits. Check with storage both
  available and depleted. A dry room gets no invented tap.
- An estimated board slot represents one prospective unit. A drawn stack
  may serve several units. Assigning the first matching unit to a modelled
  toilet is provisional. Unmatched fixtures stay communal. The four-storey
  pressure assumption is a simulation parameter. South facade studies
  have no known street connection. Do not treat any of these as measurements.
- Inspect .local/places/source-gaps.jsonl before placing an item. Link its
  actual evidence in object_sources. Record place and look independently.
  A rule, a shared module and a comparison cannot verify a specific sighting.
  Use the original photo and surrounding objects for a one-to-one match.
- The roof layer has 49 estimated huts. Compare 203-P0 (corrugated faces
  and gate) with 205-P0 (weathered enclosure and roof clutter). Keep their
  placement marked as inferred. Verify roof edges, openings, access,
  dimensions and visible material in the relevant view before adding a hut.
  The photographs do not justify a blanket plywood specification.

## Map context

Run python project/tools/city/surroundings.py to rebuild the walking map
overlay. The input is a set of readings on the October and November 1989
Lands Department sheets 11-NE-11A edition 12 and 11-NW-15B edition 10,
registered through HK1980. See the [survey credit](full-city-layout.md).
These are approximate plan outlines. They add no collision or spawn points.
The Walled City interior remains on the older detailed sheet.

The southeast basketball courts and football field appear on the 1987
and 1989 sheets. The open construction area in May 1987 is labelled
Carpenter Road Park by October 1989. A second football field lies west.
The adjacent estate blocks, school, market, dispensary and substation
are context. A [1979 aerial discussion](https://gwulo.com/comment/39483)
identifies the cemetery near Mei Tung. The [modern cemetery locator](https://commons.wikimedia.org/wiki/Category:Chinese_Christian_Cemetery)
at 22.334319 N, 114.188495 E projects to roughly E837465 N821696 using
the Hong Kong Geodetic Survey transformation. Use a point only. The 1989
cemetery boundary and individual graves have not been traced.
