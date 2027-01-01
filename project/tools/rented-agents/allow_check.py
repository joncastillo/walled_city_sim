"""Print every built file in dist/ that the release would refuse, one per line as "UNEXPECTED name". Exit 1 if any.

    python tools/rented-agents/allow_check.py

Run the same file check as tools/publish.mjs without starting a release.
"""
import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def refused(root=ROOT):
    ran = subprocess.run(['node', 'tools/deploy-files.mjs'], cwd=root, capture_output=True,
                         text=True, encoding='utf-8', errors='replace')
    output = (ran.stdout + ran.stderr).strip()
    return output or (f'Deploy file check exited with {ran.returncode}' if ran.returncode else '')


if __name__ == '__main__':
    found = refused()
    if found:
        print(found)
        sys.exit(1)
