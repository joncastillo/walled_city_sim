# Manufactured assets

## Before you start

Use the [contract](_workflow_shared_reusable-components.md). Separate the underlying material from
manufacturing marks, printed information and wear accumulated in use.

## Steps

### Mechanisms

1. Identify the make, period, revision and use. Establish a scale from
   a wheelbase, standard part or service drawing. List visible assemblies
   and the functional states that matter to a player. Label estimates and store them with the placement.
2. Block out the main volumes. Check front, side, top and three-quarter
   outlines before modelling details. Compare door thickness, panel gaps,
   wheel wells and ground clearance. On a bus, model recessed doors,
   window seals and tyre profiles before painting shallow surface detail. Put bolts through plausible supports.
3. Build one hierarchy per assembly. Separate fixed body, articulated
   parts, indicators and replaceable options. Record hinge axes, local
   rest pose, limits, units, clearance and attachment points. Derive
   visual travel and collision from the same parameter.
4. For a car, place steering pivots at the hubs and wheel roll beneath
   steering. For a wheel rolling without slipping, divide the distance
   travelled by its radius to get the rotation in radians.
   Test left and right turns, braking and wheel travel. Keep
   seats, doors, mirrors and lamps attached through every transform.
5. For a machine, follow the energy path from control to motor, shaft,
   linkage and output. Derive connected movement from the drive state.
   Test off, start, steady, stop and interrupted motion. Avoid a spinning
   belt with a stopped pulley or indicators that contradict the switch.
6. Separate opaque bodywork, clear glass, seals, exposed metal, lenses
   and graphics. Let clear coat follow the panel. Give glass thickness
   where visible. Inspect edges in motion for sorting errors. Do not
   paint moving highlights into diffuse colour.
7. Place wear around grips, latches, tyre paths, drain points and service
   access. Keep sheltered paint, readable dials and unaffected panels.
   Supply liveries and labels separately so another place can replace them.
8. Exclude moving assemblies from static bakes. For a changed mechanism,
   inspect clearance through its sweep. Reverse partway if it can be
   interrupted. Repeat a cycle only to investigate drift or reset errors.
   A finish change alone can reuse existing motion evidence.

### Everyday items

1. Classify how the object was made. Measure the outline and wall thickness
   against a hand, shelf or neighboring product. Test its support, opening,
   grip and resting orientation. Keep a pick-up pivot separate from placement.
2. Use geometry for silhouettes, rolled lips, folds and joints. Use normals
   for shallow dents and fibers. Keep the normal map independent of colour
   contrast. A printed mark should stay flat unless physically embossed.
3. Make a product family from measured size options, artwork slots and
   stable wear seeds. Share clean factory parts. For the same product,
   repeat its identity and vary damage. Compare adjacent copies,
   preserving protected marks and consistent scale.
4. For cans, distinguish paper labels from print on metal. Wrap the label
   to the measured circumference with the seam at the back. Check that
   logos stay round, lettering reads correctly and metal rims stay bare.
   For glass jars distinguish glass, contents, lid and label. For degradable
   food vary shape, maturity and placement. Avoid cloning one damaged piece.
5. For cloth and paper orient the weave, folds and print on the cut pattern.
   For chairs, model joints and check foot contact on a slope. For signs,
   verify the wording with a reliable reference. Keep translated content
   and date-specific artwork in project data and protect legibility at the lowest supported quality.
6. Use a group view for repetition, a close view for label seams or a
   moving view for texture swimming. Check pickup and return when a
   change affects grip, placement or ownership.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Construction | Compare outlines, thickness, joints and support points with a measured reference. |
| Operation | For moving parts, check clearance and collision throughout the cycle. For handled items, test pickup and return. |
| Finish | Inspect adjacent copies, seams, wear and lettering at the intended viewing distance. |
