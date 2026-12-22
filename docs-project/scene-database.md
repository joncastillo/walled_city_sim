# Scene database

Scene records, files and vectors live on the TX2. A
[small service](../tools/workflow/database/server.py) in Docker serves them
on port 8787. Every request needs the username and password. The game
loads its own assets and runs without this service.

| Store | Contents |
| --- | --- |
| SQLite, `data/scenes.sqlite` | Tasks, leases, scores, references, settings and asset hashes |
| Files, `data/files` | Registered assets named by SHA-256 |
| Qdrant, `scene-image` | 768-dimensional DINOv2 vectors, cosine similarity |
| Qdrant, `scene-text` | 1024-dimensional Qwen vectors, cosine similarity |

Paths are under `/mnt/sda/kowloon-db`. Qdrant runs in its own container
on an internal Docker network. It has no published port, so all access
goes through the login.

## Connect a checkout

Install Python 3.11+ and Node.js with npm, then run npm ci. Set these
in the environment. Keep the password out of Git and browser code.

| Variable | Value |
| --- | --- |
| `SCENE_DB_URL` | `http://TX2_ADDRESS:8787`. Ask the owner for the address |
| `SCENE_DB_USER` | Username from the TX2 file |
| `SCENE_DB_PASSWORD` | Password from the TX2 file |

The TX2 file is `/mnt/sda/kowloon-db/env`. Restart open terminals and
agents after changing the variables. Then check the connection.

    python tools/workflow/scene.py audit

The tools refuse plain HTTP outside a private network because it would
expose the password. Do not forward port 8787 on the router. For access
from elsewhere, install Tailscale on the TX2 and the other device, then
use the TX2 address from `tailscale ip -4` in `SCENE_DB_URL`.

## Set the username and password

On the TX2, open `/mnt/sda/kowloon-db/env` and edit these two lines. Use
a long password without quotes or spaces.

    SCENE_DB_USER=your-name
    SCENE_DB_PASSWORD=your-long-password

Apply it with `sh /mnt/sda/kowloon-db/start.sh`. The old login stops
working at once. Then save the same values on each Windows device. These
PowerShell commands ask for the value, so it stays out of the history.

    [Environment]::SetEnvironmentVariable('SCENE_DB_USER', (Read-Host 'Username'), 'User')
    [Environment]::SetEnvironmentVariable('SCENE_DB_PASSWORD', (Read-Host 'Password'), 'User')

Reopen terminals and agents. Run the audit command above to check.

## How writes work

The CLI loads a snapshot into an in-memory Miniflare binding to evaluate
the command. It publishes the writes in one transaction guarded by the
snapshot revision. A concurrent change causes a conflict. Use the CLI for
edits so the revision advances. Row reads have no daily limit.

File uploads and vector updates happen separately. A failed database write
can leave an unlinked file. Check the record before retrying.

## Look after the service

Run these on the TX2.

    docker ps --filter name=kowloon
    docker logs kowloon-db
    docker logs kowloon-qdrant

Both containers restart with the machine. After changing the password in
`env`, recreate them. The data stays in place.

    sh /mnt/sda/kowloon-db/start.sh

To update the service, copy `server.py` from `tools/workflow/database/`
to `/mnt/sda/kowloon-db/app/` and `start.sh` to `/mnt/sda/kowloon-db/`.
Then run `start.sh`.

For a new host, create `app` and `env` first. Put `SCENE_DB_USER` and
`SCENE_DB_PASSWORD` in `env` and limit it to its owner with chmod 600.
Set `SCENE_ROOT` and `SCENE_BACKUPS` to change the folders.

## Backups

The service copies the database once per UTC day to
`~/kowloon-db-backups` on the internal storage and keeps 14 copies. New
files are copied to `files` in the same folder each hour while at least
2 GB stays free. The live data is on the external disk. Copy the backups
to another machine from time to time, since both disks are in one place.

To restore records, stop `kowloon-db`, replace `data/scenes.sqlite` with a
backup, delete any `scenes.sqlite-journal` file beside it and start the
container. Copy missing files back to `data/files`. Vectors are not
backed up. Rebuild them with `index SCENE rebuild`.

## Move from Cloudflare on 2026-12-22

The free D1 plan allows 5 million row reads a day for the whole account.
Each cold command read every table, about 18,900 rows, so roughly 265
commands used the allowance. The records were exported at revision 100
and imported here with matching row counts. Files moved from the R2 bucket
`kowloon-scene-assets` and vectors from the Vectorize indexes
`kowloon-image` and `kowloon-text`. Three R2 objects without a digest name
are in `/mnt/sda/kowloon-db/extras`.

The Cloudflare copies are frozen. Checkouts from before this change still
write to them, so update those before running scene commands.

The old reference index is a file whose digest is in the `archive` row for
`legacy/reference-search.json.gz`. Five events whose tasks had been deleted
are in `historical_task_events`. The source already marked
`public/references/section-1.jpg` missing.
