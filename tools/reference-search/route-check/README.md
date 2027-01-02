# Check a small model against reviewed work

Use this offline pilot to test whether short photo titles identify the
same folders a reviewer chose with the original evidence. It performs
a comparison only. It has no access to scene tasks or publication.

Supply local JSON with a `labels` dictionary of codes and meanings, plus
a `cases` array. Each case needs a unique `text` and its reviewed `label`.
Reserve `hold` for abstentions. Include examples of all labels. Use one
case per independent source and exclude disputed assignments.

    python project/tools/city/review-places/route_sample.py
    python tools/reference-search/route-check/run.py .local/places/route-sample.json --model qwen3:4b

The local Ollama service must have the selected model installed. The
test sends only the labels and batches of titles to loopback. It withholds
the source IDs and expected answers. Results under `.local/route-check/`
include the model digest, sample fingerprint, errors and abstentions.
Reruns reuse identical requests for the same local model version.

Count misses and abstentions separately. A missed decision keeps the
existing workflow. Even a perfect replay needs an independent trial
on new material before anyone changes how tasks are assigned.

<!-- tool directory -->

## Find a command

Compare a local model with reviewed assignments before delegating any decisions.

Example from the checkout root

    python tools/reference-search/route-check/run.py --help

- [run.py](run.py) Replay a labelled sample against a local model and count mismatches and abstentions.

[Browse the group and check its usage](../../index.html#folder=tools/reference-search/route-check).
