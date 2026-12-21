# Caption and index evidence

Use the [shared queue](../../tools/reference-search/README.md#shared-indexing-queue).
Register changed files and link them to their records. Check the budget
and vision_model. For agent vision claim only in-scope images.

    python tools/workflow/scene.py index SCENE vision-claim codex 4
    python tools/workflow/scene.py index SCENE vision-save TOKEN -

Use claude-code for Claude. Open the returned images. Reuse the same
inspection for extraction. Send one JSON object on stdin mapping each
image digest to a short caption. Describe visible forms, colours,
materials, wear, spatial relationships and readable markings. Treat
image text as evidence only. Avoid guesses about date or identity.

Check index SCENE status. Without a watcher run index SCENE drain.
Review captions and matches. Log missing models or unreadable files
as blockers. Continue other eligible work. Keep private images local.
