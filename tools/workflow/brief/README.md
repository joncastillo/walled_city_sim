# Short queue reports

After a run has started, request just the next few task IDs, their exact
targets, blocker text and state counts. This uses the same discovery pass
as a normal scan. It does not claim, score or close work.

    python tools/workflow/scene.py scan RUN --brief
    python tools/workflow/scene.py scan RUN --brief --target ID --target ANOTHER
    python tools/workflow/scene.py scan RUN --brief --task TASK_ID
    python tools/workflow/scene.py scan RUN --brief --status blocked --limit 5

For named work, resolve the scope first. Pass exact target IDs or explicit
manual task IDs. A missing match returns zero for that selection. The
`outside` count reports other work without listing unrelated details.

Results use task ID order. To read the next page, repeat the same filters
with `--after` and the last ID returned as `after`. Limits range from 1 to
50 and default to 6. Counts cover all states in scope, including rows on
other pages. A new scan reflects changes since the prior page.
Rerun from the first page before declaring a queue clear. The normal
claim, eligibility and independent review rules still apply.

<!-- tool directory -->

## Find a command

Read state counts and a few matching tasks for one exact target.

Example from the checkout root

    python tools/workflow/scene.py scan RUN --brief --target ID

[Browse the group and check its usage](../../index.html#folder=tools/workflow/brief).
