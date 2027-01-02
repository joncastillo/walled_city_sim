# Capture static studies

Use [study.py](study.py) for [batched cutout captures](../../../docs/CAPTURE_how_to_run.txt).
The independent [checker](../../../docs/SCORING_how_to_review.txt) grades the matched pair.
Use the commands below for separate image statistics.

## Diagnostic comparisons

Compares game captures with the reference photographs in public/references, after both are brought to the same exposure.

    node tools/realism/capture.mjs <label> <port> barber,salon,keeper,provisions
    python tools/realism/score.py <label> [barber|shop]
    python tools/realism/compare.py public/references/study-9.jpg .local/realism/<label>/salon.png out.png

Each run appends to .local/realism/history.csv. The score is a necessary check, not proof of realism: a person judges the side by side picture. Do not add grain, blur or noise only to raise a number.

Metrics: dark and bright tone (p5, p95, spread), small-scale contrast, fine detail, uneven surface tone across the picture (patch), share of perfectly smooth patches (flat), share of hard edges (crisp), saturation and warm cast.

Score trail for the barber (barber view, salon view, average): baseline 71.0, 34.9, 53.0. Olive walls 70.5, 44.0, 57.2. Fixtures and clutter 72.7, 45.0, 58.9. Re-baked after the wall change 73.6, 50.1, 61.8. A plain gain increase on the baked light lowered the score, because auto exposure removes it.

<!-- tool directory -->

## Find a command

Capture a reference viewpoint and prepare the evidence for an independent score.

- [study.py](study.py) Store matched views, capture missing frames and prepare compact checker pairs.
- [capture.mjs](capture.mjs) Capture a fixed comparison view for a realism study.
- [score.py](score.py) Score game captures against reference photographs.
- [study.mjs](study.mjs) Receive only uncached camera groups from study.py.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/realism).
