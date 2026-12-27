# Find a reference for an object

Configure the [scene database](../../project/docs-project/scene-database.md). The scene
tools read its records, fetch missing assets and query Qdrant.
Label search only needs the records. For semantic search install numpy,
Pillow, torch, torchvision and transformers. Cache the relevant model.

    ollama pull qwen3-embedding:0.6b
    hf download facebook/dinov2-base --revision f9e44c814b77203eaa57a6bdbbd535f21ede1415 --include config.json preprocessor_config.json model.safetensors

## Shared scene database

    python tools/workflow/scene.py index lane-20261220 labels "pipe rack"
    python tools/workflow/scene.py index lane-20261220 search "pipe rack"
    python tools/workflow/scene.py index lane-20261220 search "" .local/render.jpg
    python tools/workflow/scene.py index lane-20261220 search "pipes" .local/render.jpg

The scene selects model settings. Search spans the shared library, both
photo origins, cutouts and object renders. Use index SCENE build to fill gaps or
choose image or text for one encoder. Use rebuild to recompute current vectors.
Descriptions supply text. Register changed images before indexing.

## Shared indexing queue

Prefix the commands below with `python tools/workflow/scene.py`.
Register new or changed files with `asset` and link
them to photos, cutouts or object renders. The queue follows the scene database
catalog changes, including changed descriptions. It does not scan folders.

    index SCENE status
    index SCENE vision-claim codex 4
    index SCENE vision-save TOKEN '{"DIGEST":"Red wooden door with two brass hinges"}'
    index SCENE drain

The active Codex or Claude Code session opens the returned local paths.
Use `claude-code` for Claude. Request 1 to 12 images. Append an asset ID
after the limit to target one image. Scene items come before shared
library items. Check scope before inspecting private images. Use the
returned token and actual digest keys. Use - for JSON on stdin. Save
one batch at a time. Omitted items return to pending. Claims expire
after ten minutes. Agent vision uses session tokens.

Original descriptions and sources stay intact. The image_descriptions table
stores observations by file hash, author, model and version. Text search
uses both descriptions. Review generated captions in private Scoring.
Research and Cutouts check captions and both vectors before completion.

Research, Cutouts and Refine workers start an index watcher automatically.
For standalone work use drain for due jobs or watch for continuous polling.
A watcher cannot invoke an agent's vision. For unattended local captions
install a local Ollama vision model and select it explicitly, for example

    set scene SCENE vision_model '"gemma3:4b"'

The local model sees catalog images across the shared library. Restore
the default with '"agent"'. Use '""' to disable captioning. All modes
still need the local DINOv2 and Ollama text models for embeddings.

View shared counts and errors on private Progress. Failed batches retry
after 15 and 60 seconds. After three failures fix the cause, run
`index SCENE retry` then drain. Retry clears failures for the selected
models across the shared catalog. Stop with Ctrl+C or .local/STOP.
Use build or rebuild for manual vector maintenance with watchers stopped.
