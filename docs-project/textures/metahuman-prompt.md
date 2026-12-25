# Prompt for making MetaHuman characters

> **Dropped by the owner on 2026-12-26.** Do not use this route. Faces are made
> as [faces](faces.md) says: Krea for a new face, P-H3-Image to copy a reference.
> This page is kept as a record.

Give this to a Claude Code session on the owner's PC. The route it uses is in
[MetaHuman characters](metahuman.md).

## Reusable prompt

Replace NAME with the person. Keep one person to a session or a step.

    Read AGENTS.md, then docs-project/textures/metahuman.md and docs-project/textures/faces.md.
    We are moving all characters to MetaHuman. This person is NAME.
    Unreal 5.8 is at D:\dev\tools\UE_5.8. The trial project is MHTrial, in
    .claude\worktrees\huanyuan_h3_sonnet_v1\.local\cast\mh-trial.
    The tools are in tools-project/faces/metahuman. Set MH_WORK to a folder under .local.

    Do these in order. Work on a branch. Commit each finished step. Do not release.
    1. Run the tools on NAME, from the portrait and the shaved head shape already made. Fix what fails.
    2. Check the eyes are the right colour in the exported eye picture. Fix if not.
    3. Make a light game head: keep only the blink and talk shapes (named blink and aa,
       as the game expects), thin the mesh, and drop the face bones.
    4. Put it in the game as NAME's own head. Check blink and talk in the game, and the file size.
    5. Give NAME hair that works in a web game.
    6. Build review.html with old head, new head and portrait, close up, front, three-quarter
       and side. Score shape and surface, not lighting.
    7. Update docs-project/textures/metahuman.md with what you learned.

    Rules: one heavy job at a time on this PC. Unreal steps run on this PC only. Do not make new
    portraits for other people; the owner stopped that. Do not edit Kwong Wing or the Fable zone.
    Stop and report when NAME is in the game, or when three tries bring no gain.

## The first run

The barber was the test person (2026-12-26). That run used the prompt above with
the trial results in export-fit\barber_bald, and started step 3 from
barber_bald_Head.fbx.

During that run the owner added the goal: all characters moved to MetaHuman.
The other rules still applied.
