# Task: bring this checkout up to date with main

You are Claude Sonnet on a rented machine. Other workers changed the game while this checkout was being worked on.

1. Run: git fetch -q origin main && git merge --no-edit origin/main
2. If the merge conflicts, or `npx tsc --noEmit` or `npm run -s check:modules` then fails, repair it so that both
   sides' intent survives: keep the other workers' improvements and this checkout's. Never drop another worker's
   change to make this one fit. If two versions of the same object exist, keep the better parts of both in one.
3. Never edit project/world/kowloon/buildings/kwong-wing. Do not edit project/world/kowloon/ground/tung-tau-tsuen/fable-zone unless
   a merge conflict is inside it; then keep main's side there.
4. Commit. Do not push. Append one line to /workspace/fable/out/status.txt:
   reconcile | - | <what conflicted and how you settled it> | -
5. Exit. Do no other work.
