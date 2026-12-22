# Find a reference for an object

Use the shared SQLite index for new work. See the
[cutout search trial](../../docs-project/cloudflare.md) for the local
and hosted image comparison.

## Shared scene database

After init and import, run these commands from the main checkout.
For a fresh index, run the build step once with watchers stopped.

    python tools/workflow/scene.py index lane-20261220 build
    python tools/workflow/scene.py index lane-20261220 labels "pipe rack"
    python tools/workflow/scene.py index lane-20261220 search "pipe rack"
    python tools/workflow/scene.py index lane-20261220 search "" .local/render.jpg
    python tools/workflow/scene.py index lane-20261220 search "pipes" .local/render.jpg

The scene selects model settings. Search spans the shared library, both
photo origins, cutouts and object renders. Use image or text instead of
build for a single encoder. Use rebuild to recompute current vectors.
Descriptions supply text. Register changed images before indexing.

## Shared indexing queue

Run `python tools/workflow/scene.py init` after upgrading. Use that same
command prefix below. Register new or changed files with `asset` and link
them to photos, cutouts or object renders. The queue follows SQLite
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

Original descriptions and sources stay intact. SQLite image_descriptions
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

## Legacy manifests

Run these commands from the repo root. Build reads the study manifests from
the checkout in `.local/private-board-source.txt`, or this checkout if unset.
Use `build --source PATH` to choose another checkout.

For an old manifest, save its crop list in `.local/reviews/<scene>/studies-objects.json`.
Replace `<scene>` with the scene name. Each entry names an object and gives the
paths to the original photo and its crop, relative to the project root:

    [{"id":"chair-1","object":"wooden chair","photo":"photos/room.jpg","cutout":"photos/chair.jpg"}]

With the crop list and images in place, build and search the index:

    python tools/reference-search/search.py build
    python tools/reference-search/search.py search --text "pipe rack"
    python tools/reference-search/search.py search --image .local/roller.jpg --text "noodle roller"

### Search by meaning

Run the caption queue in the active Claude Code or Codex session:

    ollama pull qwen3-embedding:0.6b
    python tools/reference-search/search.py captions

Open each listed crop with the session's image viewer. Describe its visible shape,
material and arrangement in one sentence. Save reviewed items as a JSON array in
`.local/captions.json`, using the supplied digest and the reviewing agent's name:

    [{"digest":"<crop digest>","author":"codex","caption":"Three parallel metal pipes run beneath a shelf."}]

Use `claude-code` for Claude Code. Import any completed batch:

    python tools/reference-search/search.py captions --import .local/captions.json
    python tools/reference-search/search.py search --semantic --text "metal tubes held against brickwork"

Ollama embeds the caption text. Run the queue again to see remaining crops.

Run build and captions again after changing studies. Identical crops share
vectors and captions. Completed caption batches survive an interruption.
Search combines label matches with cosine similarity for the supplied image
and caption query. Check generated descriptions against the photos.

### Reuse the result

    python tools/reference-search/search.py context lane-20261220/pipes-1

Open the crop and full photo. Check shape, dimensions and placement.
If the same object already exists, reuse its component and give each
placement its own transform and interaction state. Record its source file
in the study's optional `component` field as a checkout-relative path.
Rebuild the index to include the link. Save the chosen study ID, crop digest
and camera in the checklist. Keep the target fixed while refining.

### Run repeated searches

Use `batch` to keep the index and image encoder in memory. Send one JSON
query per line on stdin. Each line returns one JSON result on stdout.

    {"text":"pipe rack","limit":3}
    {"image":".local/roller.jpg","text":"noodle roller","limit":5}

Both search commands accept `--semantic` and `--timings`. Timings go to
stderr in seconds. Restart batch after rebuilding to load the new snapshot.

### Setup

Use Python with numpy, Pillow, torch, torchvision and transformers. Cache
the image model once:

    hf download facebook/dinov2-base --revision f9e44c814b77203eaa57a6bdbbd535f21ede1415 --include config.json preprocessor_config.json model.safetensors

The active coding session views the images. Embedding and lookup run locally. SQLite stores the index under
`.local/reference-search/`. Use `--index PATH` before the command to select
a different index.
