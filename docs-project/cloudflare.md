# Cloudflare scene services

Agents share one project across checkouts. The game loads its own assets
and runs without Cloudflare credentials.

| Service | Resource | Contents |
| --- | --- | --- |
| D1 | `kowloon-scenes` | Tasks, leases, scores, references, settings and asset hashes |
| R2 | `kowloon-scene-assets` | Private files keyed by SHA-256 |
| Vectorize | `kowloon-image` | 768-dimensional DINOv2 vectors, cosine similarity |
| Vectorize | `kowloon-text` | 1024-dimensional Qwen vectors, cosine similarity |

## Connect a checkout

Install Python 3.11+ and Node.js with npm. Supply `CLOUDFLARE_API_TOKEN`
through the agent's secret store. Use a token scoped to the project account
with D1, R2 and Vectorize access. Writing records, registering assets and
indexing require edit access. Keep the token out of Git and browser code.

Set `CLOUDFLARE_ACCOUNT_ID` if the token sees multiple accounts or cannot
list accounts. Set `SCENE_D1_ID` to skip the database name lookup.

    npm ci
    python tools/workflow/scene.py audit
    python tools/workflow/scene.py report lane-20261220
    python tools/workflow/scene.py index lane-20261220 labels "pipes"
    python tools-project/cutout-search.py north-block/pipes-1

Use [scene commands](../docs/DATABASE_how_to_manage.txt) for claims and
[reference search](../tools/reference-search/README.md) for model setup.
Each agent needs a distinct ID. No tunnel or shared drive is required.

For a separate project, create dedicated resources first. Set
`SCENE_D1_NAME`, `SCENE_BUCKET` and `SCENE_VECTOR_PREFIX` before running
`init`. The prefix gets `-image` and `-text` suffixes. Match the dimensions
and metric above. Clear any existing `SCENE_D1_ID` override.

## How writes work

D1 holds the authoritative records. The CLI loads a snapshot into an
in-memory Miniflare D1 binding to evaluate the command. It publishes the
writes in one D1 batch guarded by the snapshot revision. A concurrent
change causes a conflict. Use the CLI for edits so the revision advances.
A cold command reads the scene tables. Monitor D1 row usage when running
multiple agents. Storage and request allowances are shared across projects.

File uploads and vector updates happen separately. A failed D1 write can
leave an unlinked object. Check the record before retrying. Vectorize can
take time to return a newly submitted match.

## Migration on 2026-12-22

The transfer covered four scenes, 1,152 distinct registered files, 468
image vectors and 314 text vectors. The old reference index is archived
in R2 under the key recorded in D1's `archive` row for
`legacy/reference-search.json.gz`.

Five events whose tasks had been deleted are in `historical_task_events`.
The source already marked `public/references/section-1.jpg` missing.
Of 279 cutout records, 206 had image vectors for 148 distinct crops.
The other 73 still need indexing.
