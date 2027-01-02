# Maintain the tool directory

The index covers tracked programs, pages, styles, tests and migrations in
`tools/` and `project/tools/`. A group may include older commands outside
its folder. This keeps imports, release hooks and cache keys stable.

1. Stage new files so Git lists them. Write a short purpose at the top
   of each program. Add the folder to the nearest `catalog/folders.txt`.
   Use a group title, a goal and an optional command from the checkout root.
2. Put overrides in `catalog/descriptions.txt`. Give paths relative to
   the corresponding tools root. Use two vertical bars after a path to
   keep the existing folder. See [Kowloon entries](../../project/tools/catalog/README.md).
3. Put any setup or safety notes above the `<!-- tool directory -->`
   marker in the folder README. The builder replaces the section below it.
4. From the checkout root, run the commands below. Check the changed
   descriptions, aliases and guides. Commit the data and guides with the code.

       python tools/catalog/build.py --write
       python tools/catalog/build.py --check
       python tools/catalog/test_catalog.py
       node tools/catalog/check-directory.mjs

Python 3.11 and Git are enough for the first three steps. The browser test
uses Playwright, Chrome and WebKit. The indexer reads source text without
loading modules or running the commands it lists.

<!-- tool directory -->

## Find a command

Find a command, follow its callers and check whether the guide still matches the checkout.

Example from the checkout root

    python tools/catalog/build.py --check

- [build.py](build.py) Build the offline directory, check it for drift or print a short list of matching files.
- [check-directory.mjs](check-directory.mjs) Test the directory offline in Chrome and WebKit on wide and small screens.
- [index.html](../index.html) Browse the tool directory without a server.

[Browse the group and check its usage](../index.html#folder=tools/catalog).
