# Hong Kong comparisons, 1987-1992

The aerial shows the Walled City. Use images from other streets for
comparable architecture, objects and finishes. They do not prove the
presence of a particular shop, sign or fixture in Kwong Ming Street in
1989. Verify that a later design existed in 1989 before using it.

Use the [photo research queue](../../../agentic_workflows/subtasks/photo-research.md)
to request missing views. Search for individual features. Prefer 1989.

## Primary source - Walled City, 27 March 1989

[Aerial view](https://commons.wikimedia.org/wiki/File:Aerial_view_of_Kowloon_Walled_City_in_Hong_Kong_on_1989-03-27.jpg)
by Jidanni, CC BY-SA 3.0. Library asset `b01258cc1b9e5d7b1397cb7c`.
Check roof density and the stepped perimeter. An aerial cannot establish
interior layouts or the location of a specific shop.

## Window air conditioners

In [question 6 on 13 June 1984](https://www.legco.gov.hk/yr83-84/english/lc_sitg/hansard/h840613.pdf#page=7),
Hong Kong's Secretary for Lands and Works described two common locations for
room coolers. Some occupied window openings. Others used openings made for
them in the building. This account covers Hong Kong as a whole.

In the private City of Darkness reference `013-P0`, a box occupies the
bottom of the right window, level with the next sill. Use this arrangement
for the trial units near Yi Hok. The indoor controls and outdoor grille
belong to one case. Fit the case in the lower pane above the rail and
support it outside. The photo leaves the method of installation unknown.
Keep the household, dimensions and bracket shape marked as estimates.
Use a separate wall opening only where evidence for that location shows one.

## Nathan Road, 1987

[Street view](https://commons.wikimedia.org/wiki/File:Nathan_Road_in_Hong_Kong_in_1987.jpg)
by Jan Kranendonk, CC BY-SA 4.0. Library asset `a77605df03c9067fb3a6abb6`.
Compare projecting signs, facade fixtures and pedestrian railings.

## North Point, 1989

[Street view](https://commons.wikimedia.org/wiki/File:Northpoint1989.jpg)
by Benjwong, public domain. Library asset `e6f0ff3191ccd4e260484b94`.
Compare balcony profiles, shop shutters, railings and public transport.
The resolution limits fine material comparisons.

## Nathan Road, September 1991

[Photo and credit](https://commons.wikimedia.org/wiki/File:HK_Nathan_Road_1991.jpg)
by rwp-roger on Flickr, CC BY 2.0. Scene library asset
`931ddfe452cb41d62f21862f`.

- Top left and centre show diagonal braces and suspension points for projecting signs.
- Top right shows narrow rust trails below raised lettering.
- Lower left shows joints and metal grates along the kerb.
- Do not copy road width, sign density or brand names into the lane.

## Background only - Minden Avenue, Tsim Sha Tsui, 1993

Outside the scoring window. Retain for context and earlier baselines only.

[Photo and credit](https://commons.wikimedia.org/wiki/File:Hong_Kong,_Minden_Avenue,_Februar_1993_(2).jpg)
by vluebben, CC BY-SA 3.0 DE. Scene library asset
`48378de83e1a97d3cc5c76a6`. The filename says February and the date field
says March. Use the year only.

- Left facade shows window air conditioners on projecting metal supports.
- Right facade shows open casements, dark streaks below the roof and sign frames.
- Compare bracket construction and drainage patterns. The photo cannot
  establish exact dimensions or the degree of decay inside the Walled City.

## Prepare a guide for one gap

Use the [secondary reference workflow](../../../agentic_workflows/subtasks/visual-references.md).
Prefer a matching original photo. For missing views, start with a locked
game capture. On a local machine with ComfyUI, run from the repository root.

    python project/tools/textures/h3.py .local/view.png --seed 4903 --prompt "Edit <Picture 1>. Preserve camera and geometry. Refine paint wear."

For a Krea alternative use the [existing job runner](../../tools/blender/wah-sing/krea.py)
for a material study. Its text-only output cannot establish camera alignment.
Choose one guide before the first review. Save its settings, register the
guide as an asset and label it generated. Never treat it as period evidence.
Check another angle in the game. Rebuild actual surfaces and geometry.
