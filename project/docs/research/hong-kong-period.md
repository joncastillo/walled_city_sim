# Hong Kong comparisons, 1987-1992

These are dated examples from outside the Walled City. Use them for
comparable architecture, objects and finishes. They do not prove the
presence of a particular shop, sign or fixture in Kwong Ming Street in
1989. Verify that a later design existed in 1989 before using it.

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
