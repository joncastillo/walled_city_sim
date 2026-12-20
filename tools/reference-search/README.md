# Find a reference for an object

Run from the repository root. Build once, then search by object name,
a game screenshot cropped to the object, or both.

    python tools/reference-search/search.py build
    python tools/reference-search/search.py search --text "pipe rack"
    python tools/reference-search/search.py search --image .local/roller.jpg --text "noodle roller" --limit 5

Build reads the checkout selected by .local/private-board-source.txt, or
this checkout if unset. Use build --source PATH to select a checkout.
It indexes the reference cutouts in its .local/reviews/*/studies-*.json.
Run build after editing manifests. Unchanged image vectors are reused.
The SQLite file lives under .local/reference-search. Use --index PATH
before the command to keep indexes for different checkouts.

Text search matches words in object and photo labels, giving rarer words
more weight. Image search compares DINOv2 crop embeddings by cosine
similarity. Supplying both averages the two scores. The JSON results include
the edition/study ID, object, full photo, crop, source manifest and crop box
(normalized x, y, width, height). Open the crop and full photo before choosing.
Confirm the location, period and viewing angle. Record unresolved differences.
Use the retrieval score only to shortlist sources.

Requires Python with numpy, Pillow, torch, torchvision and transformers.
On a new machine, install these in a virtual environment and cache the pinned
model once using the Hugging Face CLI:

    hf download facebook/dinov2-base --revision f9e44c814b77203eaa57a6bdbbd535f21ede1415 --include config.json preprocessor_config.json model.safetensors

Build and search run offline. Text-only queries do not load the image model.

## Use the reference during generation

After inspecting the candidates, give the selected reference to the active
Blender or scene agent. For example:

    python tools/reference-search/search.py context lane-20261220/pipes-1

The agent reads the JSON, opens both image paths with its image viewer, and
uses that evidence while building and comparing the object. Save the packet
in the local scene checklist or review folder. If the digest changes after
a rebuild, inspect the revised crop before carrying old scores forward.
