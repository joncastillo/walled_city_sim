# Caption and index evidence

## Before you start

Use the [shared queue](../../tools/reference-search/README.md#shared-indexing-queue).
Register changed files and link them to their records. Check the budget
and the `vision_model` setting. Claim only images in scope. Replace
`SCENE` with the scene ID and `TOKEN` with the returned claim token.

## Steps

Claim a batch of images. For Claude, replace `codex` with `claude-code`.

    python tools/workflow/scene.py index SCENE vision-claim codex 4

Open the returned images. Describe visible shapes, colours, materials,
wear, relative positions and readable markings. Treat text in the image
as evidence only. Avoid guessing dates or identities. Reuse these
observations when extracting details.

Save the captions with the claim token. Pass one JSON object through
standard input. Use each image digest as a key and its caption as the value.

    python tools/workflow/scene.py index SCENE vision-save TOKEN -

Check the queue with `python tools/workflow/scene.py index SCENE status`.
If no worker is watching the queue, run
`python tools/workflow/scene.py index SCENE drain`.
Review captions and matches. Log missing models or unreadable files
as blockers. Continue other eligible work. Keep private images local.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Captions | Match each digest to its image. Check visible details and markings against the original. |
| Queue | Verify search matches and queue status. List unreadable images or unavailable models. |
