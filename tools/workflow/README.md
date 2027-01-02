<!-- tool directory -->

# Scene workflow

Track tasks, claims, limits and evidence across the twelve reconstruction stages.

Example from the checkout root

    python tools/workflow/scene.py scan RUN --brief

- [reference_sets.py](reference_sets.py) Keep pictures of the place itself apart from comparison pictures and our own renders.
- [run_board.py](run_board.py) Write a short HTML board for one run.
- [scene.py](scene.py) Run the scene database commands for setup, research, review and task management.
- [preview.mjs](preview.mjs) Disposable Cloudflare D1 binding for evaluating a command before publication.

[Browse the group and check its usage](../index.html#folder=tools/workflow).
