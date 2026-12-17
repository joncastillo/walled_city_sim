# Releases

The site is an independent Wrangler static assets Worker at https://kowloon.joncastillo.dev/. The homepage Worker is untouched.

This checkout has a local Git post-commit hook. It runs node tools/publish.mjs on main. After 20 first-parent commits since the last successful release, it checks the clean worktree, seams, local usage, build and deployment file list. A failed deployment keeps the previous baseline. The next commit retries.

Use npm run release for a manual release and a new baseline. It requires local Codex counters, Python, Chrome, Node 22, dependencies and a cached authenticated Wrangler CLI. The hook and .local/last-release stay on this machine. Other clones do not publish automatically.

Only dist is public. Never include local usage CSV files, account data or reference photographs. npm run report refreshes the local public summary without deploying.
