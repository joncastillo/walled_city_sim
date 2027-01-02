# Find a tool

Open [the directory](index.html) in a local checkout. It works offline.
Press `/` to search. Pick a task or filter by tool set, file type or usage.
Select a file to see its purpose, command when available, guide, source
and up to four places that mention it. Bookmark a group or a search to
return to it. The directory only copies text and opens local files.

In a terminal at the checkout root, try

    python tools/catalog/build.py --find "meter" --limit 4
    python tools/catalog/build.py --find "check-objects"

Start with a group guide before running commands. Check the working
directory, replace capitalised inputs and review any changes to files,
databases, workers or deployments.

## What the labels mean

- Package means a script in the root package file calls the tool.
- Referenced means a tracked file mentions its path, name or import.
- Documented means a written guide or maintained example mentions it.
- Unconfirmed means the scan found no clear use. A manually run test,
  migration or study may still be useful. Check its history before removal.
- Compatibility points to an earlier command or format that still works.
- Restricted means the project limits who can use the tool.

These labels describe evidence in this checkout. They cannot prove a
command ran recently. The scan can miss dynamic imports, external jobs
and files over 500 KiB. It skips scene data and generated guides.

## Add or update a tool

Keep reusable code here and [Kowloon tools](../project/tools/README.md)
under `project/tools/`. Give each new tool a folder, a short purpose and
a working example where practical. Keep helper modules and tests beside it.
Use [the directory guide](catalog/README.md) to refresh the index and
folder guides after staging new files. Store private results in `.local/`.
