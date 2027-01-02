# Scene database

Scene records, files and vectors live on the TX2. A
[small service](../../tools/workflow/database/server.py) in Docker serves them
on port 8787. Every request needs the username and password. The game
loads its own assets and runs without this service.

| Store | Contents |
| --- | --- |
| SQLite, `data/maps/kowloon-persistent.sqlite` | Active area stages, assignments, reviews and worker reservations |
| SQLite, `data/scenes.sqlite` | Shared catalog, source records, asset hashes and older scenes |
| Files, `data/files` | Registered assets named by SHA-256 |
| Qdrant, `scene-image` | 768-dimensional DINOv2 vectors, cosine similarity |
| Qdrant, `scene-text` | 1024-dimensional Qwen vectors, cosine similarity |

The private service opens an installed map through `/maps/kowloon-persistent/raw`.
Use [the area coordinator](../tools/city/areas/README.md). Missing maps stop
the request. The shared catalog stays on `/raw`. Keep pictures, files and
vectors in their shared stores. A source link records the ID and revision.

The active file holds the service graph, object links, estimates by unit,
photo inventory editions and placement history. The older copy of its
queue is archived. Its duplicate jobs are superseded. Before retiring
old content, inspect `run.py retirement` and preserve shared originals,
comparisons, source records and the files used by playable scenes.

- `area_progress` and `area_steps` show a boundary, its next check,
  previous results and holds. `area_history` preserves each decision.
- `area_packets` and `area_reservations` record a worker's assignment and
  the objects, joints or volumes it holds. `area_placements` records approved
  transforms. `area_object_sources` resolves their source records.
- `area_photo_current` selects the indexed edition. `area_photo_checks`
  records each decision and `area_photo_latest` shows the current one.
  The source hash, inventory hash and tile/key together identify a crop.
  The assets table links to the compressed records and generated images.
  Dependencies link a private empty view to the returned studies.
- `kowloon_unit_connections` lists each estimated meter, fuse box,
  circuit, valve and feed. `kowloon_room_connections` joins reviewed
  rooms to those units by building, floor, unit and meter. A missing
  link stays unresolved. A changed feed needs review before publication.

Daily, off-site and PC copies include each independent SQLite file in the
backup's `map_snapshots` table with its SHA-256 digest. The
[restore command](#backups) unpacks the maps into `data/maps` and removes
the archive table from the restored catalog. Backups made before the split
contain only the original database.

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

The TX2 file is `/mnt/sda/kowloon-db/env`. On Windows the tools
read the saved login if an app was opened before it was set. Restart open
terminals and agents after changing an existing login. Then check the connection.

    python tools/workflow/scene.py audit
    python tools/references/cutout-search.py north-block/pipes-1

The tools refuse plain HTTP outside a private network because it would
expose the password. Do not forward port 8787 on the router.

## Connect from elsewhere

Tailscale puts approved devices on one private network. On the TX2 run

    curl -fsSL https://tailscale.com/install.sh | sh
    sudo tailscale up
    tailscale ip -4

Open the printed link to sign in. Turn off key expiry for the TX2 in the
Tailscale admin page. Install Tailscale on the other device with the same
account, then use the TX2 address starting with 100 in `SCENE_DB_URL`.

Hosted agents such as Codex cloud cannot reach the home network. They
need a public HTTPS address, which is not set up. Agents running on a
home device work once they have the login.

## Set the username and password

On the TX2, open `/mnt/sda/kowloon-db/env` and edit these two lines. Use
a long password without quotes or spaces.

    SCENE_DB_USER=your-name
    SCENE_DB_PASSWORD=your-long-password

Apply it with `sh /mnt/sda/kowloon-db/start.sh`. The old login stops
working at once. To add a separate login for people, set
`SCENE_DB_SECOND_USER` and `SCENE_DB_SECOND_PASSWORD` in the same file.
Both logins have full access, so agents can keep theirs. Then run this from the repository root on each Windows
device that can SSH to the TX2. It copies the login and address, tests
them and saves them without showing the password.

    powershell -ExecutionPolicy Bypass -File tools/workflow/database/login.ps1 USER@TX2_ADDRESS

Reopen terminals and agents. Run the audit command above to check.

## Open the review page

Open the `SCENE_DB_URL` address in a browser and enter the same login. The
`kowloon-review` container rebuilds the page from the shared records every
30 seconds. It works on a phone on the home network or through Tailscale.

Agents share attempts with `npm run review:progress -- --record FILE`. See the
[review guide](../tools/visual-review/progress.md). No local page or
watcher is needed.

### Public address

A Cloudflare tunnel can publish the review page at a public HTTPS address.
It connects out from the TX2, so the router needs no open port. That address
asks for the same login but is view only. It refuses queries, uploads and
vector searches, and blocks an address for 15 minutes after ten wrong
passwords. Agents must keep using `SCENE_DB_URL`. Never point the tunnel at
port 8787, which has full access.

One thing can be written through the public address: a rented worker's patch file, with the upload-only key
`SCENE_WORKER_KEY` from `env` (`PUT /worker-patches/MACHINE/TIME.bundle`, at most 96 MB, the newest 30 of a
machine kept in `data/worker-patches/`). That key reads nothing, and patches are read back only at the home
address with the scene login. Without the key in `env` the route refuses everything.

The tunnel runs in `kowloon-tunnel` when `tunnel/config.yml` exists in
`/mnt/sda/kowloon-db/`. It forwards to `http://kowloon-db:8788`. Keep that
folder and the public address out of Git. To take the page offline, run
`docker stop kowloon-tunnel`.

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
    docker logs kowloon-review

The containers restart with the machine. After changing the password in
`env`, recreate them. The data stays in place.

    sh /mnt/sda/kowloon-db/start.sh

To update the service and review page, run this from the repository root in
Git Bash. Pause agents first, because it restarts the containers.

    sh tools/visual-review/deploy.sh USER@TX2_ADDRESS

Docker does not wait for the external disk at boot. The containers retry
until it appears. To set the order, run this once on the TX2.

    sudo mkdir -p /etc/systemd/system/docker.service.d
    printf '[Unit]\nAfter=mnt-sda.mount\n' | sudo tee /etc/systemd/system/docker.service.d/disk.conf
    sudo systemctl daemon-reload

For a new host, create `app` and `env` first. Put `SCENE_DB_USER` and
`SCENE_DB_PASSWORD` in `env` and limit it to its owner with chmod 600.
Set `SCENE_ROOT` and `SCENE_BACKUPS` to change the folders.

## Backups

The original map and shared catalog are in `data/scenes.sqlite`. New work is
in `data/maps/kowloon-persistent.sqlite`. All three backup routes use the
same snapshot command in the database container. It checks SQLite integrity
and foreign keys and includes every installed map. List required map names
one per line without extensions in `data/required-maps.txt`. This host lists
`kowloon-persistent`. A missing required file stops the snapshot.

The service keeps 14 daily copies as `scenes-YYYYMMDD.sqlite.gz` in
`~/kowloon-db-backups` on internal storage. Each date is in UTC. It checks
the decompressed bytes against the original before retiring the oldest
day. Temporary SQLite files stay on the larger external data disk. New
media are copied to `files` on internal storage each hour while at least
2 GiB stays free.

To recover a daily or off-site copy, use Python 3.11 or later. Supply a
new destination and either a compressed or plain SQLite backup.

    python tools/workflow/database/local_backup.py restore D:/recovery --records D:/backup/scenes-YYYYMMDD.sqlite.gz

Check the two recovered files before switching databases. The catalog
should contain the original `lane-20261220` scene. The persistent database
should contain its own `area_progress` rows, source links and current
assignments. Compare them with the inventory for the backup date. Restore
the matching media to `data/files` and rebuild the vectors with
`index SCENE rebuild`. Keep the live data until the restored copy passes
those checks. Stop the database service before switching folders.

### Off-site copy

Both disks are in one place, so the TX2 also sends a copy off site every
hour, to the private R2 bucket `kowloon-db-backup` on Cloudflare.
[offsite.py](../../tools/workflow/database/offsite.py) does it from cron.

- The `kowloon-db` container makes a fresh snapshot with both maps
  while the service is in use. If that fails, the newest daily copy
  can fill an empty date. It preserves a newer hourly copy already
  stored on that date. The records are sent as
  `db/scenes-YYYYMMDD.sqlite.gz`. A later
  hour replaces the same day's copy, so the bucket holds the newest copy
  of each day. The bucket deletes copies older than 30 days.
- Files: it sends only names the bucket does not have yet, as
  `files/NAME`. A file is named by its content, so it never changes.
- It talks to `/api/backup` on the game's Worker
  ([backup.js](../tools/backup.js)) with its own key, the Worker
  secret `BACKUP_KEY`. That key can add and read copies. It cannot delete.
- On the TX2 the job lives in `~/kowloon-offsite`: `offsite.py`, the key
  in `key` (readable by its owner only), what was sent in `sent.json`
  and one line per run that sent something in `log.txt`.
- One request carries up to 100 MB. When the zipped records pass that,
  the upload must be split.

Set it up on a new host:

    mkdir -p ~/kowloon-offsite && chmod 700 ~/kowloon-offsite
    # copy offsite.py there, and save the key in ~/kowloon-offsite/key with chmod 600
    (crontab -l 2>/dev/null; echo '17 * * * * flock -n $HOME/kowloon-offsite/lock python3 $HOME/kowloon-offsite/offsite.py >> $HOME/kowloon-offsite/log.txt 2>&1') | crontab -

To get a copy back, on any machine that has the key:

    curl -H "authorization: Bearer KEY" https://kowloon.joncastillo.dev/api/backup?prefix=db/
    curl -H "authorization: Bearer KEY" -o scenes.sqlite.gz https://kowloon.joncastillo.dev/api/backup/db/scenes-YYYYMMDD.sqlite.gz
    curl -H "authorization: Bearer KEY" -o NAME https://kowloon.joncastillo.dev/api/backup/files/NAME

Use the [two-map restore command](#backups) above on the downloaded
`.sqlite.gz` file. The compressed records and media are stored separately.

### Copy to this computer

[local_backup.py](../../tools/workflow/database/local_backup.py) saves zips in
`D:/backup`. It needs Python 3.11+ and SSH access to the TX2. Use `--to`
for another folder. The database stays in use while it runs.

    python tools/workflow/database/local_backup.py --host USER@TX2_ADDRESS
    python tools/workflow/database/local_backup.py

The first run makes a full zip and remembers the address in the backup
folder. Each later run makes a small `.patch.zip` with the new files and
the changed parts of the records. Nothing is saved when nothing changed.

- Keep every zip. A patch needs all the zips back to its full backup.
- The ZIP manifest lists the independent maps. An incremental backup
  stops if a map has disappeared since the last manifest. The last line of
  `check` should include both `scenes.sqlite` and `kowloon-persistent`.
- Run it with `--full` now and then, such as monthly. When that zip passes
  `check`, older zips can go.
- Vectors and `extras` are only in full zips. After restoring a patch,
  rebuild the vectors with `index SCENE rebuild`.
- The review page is left out because it is rebuilt from the records. The
  login in `env` and the `tunnel` folder are left out because they are
  secret. Keep your own copy of those.

Check every zip, or rebuild the data in a new folder:

    python tools/workflow/database/local_backup.py check
    python tools/workflow/database/local_backup.py restore D:/restored
    python tools/workflow/database/local_backup.py restore D:/restored --at ZIP_NAME

Restore only writes to the new folder. To use it, stop `kowloon-db` and
copy `data` to the TX2 as described above.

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

## Where each object comes from

In the mapped city `kowloon_meter_slots` assigns a board and position
to each estimated household or shop. Query `kowloon_unit_connections`
for both its power and water branches. The unit's lot and floor may
differ from the host board. A null destination remains unassigned.
See [service evidence and checks](research/services-and-surroundings.md#what-is-stored).

`sources` lists the pictures, plans, films, models and rules we work from. `object_sources` joins every object to
them. `tells` is what the source gave: `place`, `height`, `look` or `colour`. `basis` says how far to trust it:

- `read`: read off this source for this very object.
- `example`: the same sort of thing, seen elsewhere.
- `rule` explains how the model was made. `rule/unrecorded` means an
  applicable source has not been found. A common code file is insufficient.

    python project/tools/city/references.py            count, and stop if a city object has no source
    python project/tools/city/references.py --gaps     write the proposed gap list
    python project/tools/city/references.py --publish  sync generated links
    python project/tools/city/source_review.py         inspect published links offline
    python project/tools/city/references.py ID         the sources of one object

Each reference picture keeps the web page it came from: in `source` for a scene
photo and in `url` for a library picture. Fill empty ones from the gallery list
and the research records. It compares the pictures themselves, so a wrong name
does no harm. Pictures with no known page stay empty and are listed.

    python project/tools/city/provenance.py RECORDS          show the matches
    python project/tools/city/provenance.py RECORDS --write  store them

A picture's ID is its ID in `library`, `photos` or `cutouts`. Add a map
family to `KINDS` or a supported older scene comparison to
`detail_evidence.py`. A direct reading needs a primary reference and a
specific match. Keep look, place, height and colour separate. A position
on an old plan does not establish the appearance of a street fixture.

`kowloon_generated_links` and `kowloon_generated_titles` record what this
importer last wrote. If a person changes a link, its current value wins.
Retiring a generated object leaves other sources and manual corrections
alone. Keep the ledger with database backups. Seed it only with records
verified against the importer's previous output.

Open the private `.local/places/sources.html` or use the small
`sources.json` summary beside it. The HTML reads no remote resources.
See [source coverage](research/source-coverage.md) for the review order.

## Extraction sources

For a `city-04/` task, load the exact original, parent image, review and
view key. The `task_photos` table covers scene photographs. Use the full
list below to include library records, maps and written accounts.

    SELECT x.purpose, x.source, x.parent, x.review, f.view_key, c.description
    FROM kowloon_extraction_sources x
    JOIN catalog c ON c.id=x.source
    LEFT JOIN assets a ON c.asset=a.id AND a.status='ready'
    LEFT JOIN kowloon_reference_frames f ON f.id=x.source AND f.digest=x.digest
    WHERE x.task='city-04/01-fuk-tak' AND a.hash IS x.digest
    ORDER BY x.purpose, x.source;

Read `study` as a lead and `compare` as an appearance study only.
Use `map`, `context` and `note` to check the details. The parent ID
keeps the whole image with its crops. Open the review for the checked
description and placement limits. A shared view key counts once.
Recheck a changed digest before use. See the
[extraction checklist](research/places.md#extraction-order).

## Task statuses

A task is `open`, `working`, `blocked`, `stalled`, `review`, `done` or `superseded`. The database refuses any
other word. Put notes in `blocker`.

## Placement checks

Record [historical placement evidence](scene-workflow.md#historical-placement-evidence)
in the scene notes first. A geometry check cannot verify an address or date.

`placement_checks` says which objects were seen to be placed correctly, and
`placement_versions` numbers each object, room, building and map. A number goes
up when something in it moves or changes, so an old check never covers a new layout.
Only the latest check of each object is kept. Scene commands do not load this table;
read it with `service.query`.

    node tools/placement/placement_rooms.mjs .local/rooms.json
    node tools/placement/placement_harvest.mjs http://localhost:5173 area=lane .local/lane.json
    python tools/placement/placement_record.py lane-20261220 .local/lane.json .local/rooms.json --checker NAME

The last command lists things that touch nothing. Look at the rooms, fix what is
wrong, then run it again with `--write`. Use `preview=block` and `north-block`
for the north block.

Check a batch of planned rooms in Mei Building and Kwong Wing with
`node tools/scene-checks/check-room-geometry.mjs --list` and then pass the affected room IDs
to the same command. It builds the street once, checks each room's position in
its building, and checks seams and wall intersections inside each selected
room. Use `--expect FILE` with a JSON map from room IDs to expected object names
or tags to catch objects missing from their assigned rooms.

Use `--out FILE` before changing the rooms and `--against FILE` afterwards to count
new and moved objects and report new wall intersections. An intersection made
from mesh bounds is a candidate for visual review. New intersections between
boxes fail the comparison.

## Services: power, water and drains

[Wiring, water and drains](services.md) draws the trees.

Three tables say what supplies what, from the street to each lamp and tap (`tools/workflow/021.sql`).

- `service_parts` has one row per cable, fuse, meter, switch, valve, pipe, tank, lamp and appliance. `action` is `cut` for
  a fuse, meter or valve, `flip` for a light switch and `none` for the rest. `basis` is `drawn` or `estimated`.
- `service_feeds` says which part supplies which, and with what: power, water, sewage, rain, gas or signal.
- `service_flips` links a lamp to its switches.

A part works when it is on and each service it needs arrives from at least one source. That one rule covers these cases:

| Case | Result |
| --- | --- |
| Valves or fuses in series | Closing any one stops everything after it |
| A meter switched off | Its own electrical loads stop. Other units and the shared stair circuit stay live |
| Two switches on one lamp | Either one changes it |
| Power cut | The pump stops. Taps run until the roof tank is empty |
| Blocked sewage pipe | The toilets above the block stop, the ones below do not |

Trace an estimated unit in the persistent map.

    python tools/workflow/service_links.py --map kowloon-persistent off building/yi-hok/meters/0-1
    python tools/workflow/service_links.py --map kowloon-persistent cuts building/yi-hok/meters/0-1/room-circuit

Rebuild after moving pipes, cables, meters or appliances. The build fails if a part has no supply, a lamp has no switch or
an appliance has no meter.

    python project/tools/city/connections.py --publish

The game draws the geometry from its tables. The database records logical connections for review.
Each estimated unit has a circuit and a stop valve. Unknown delivery and runoff endpoints
are explicit. Use `connections.py --legacy` to inspect the original authored interiors separately.
See the [source review](research/services-and-surroundings.md).

## Tries and finished objects

Contributor submissions store before_score and result_score in the contributor database on receipt.
Each is from 0 to 100. The scene database receives a copy after the merge round.
Preserve the historical values and leave missing evidence unscored.
An object is refined until its newest tries bring no gain. Two tables keep the record
(`tools/workflow/020.sql`):

- `refine_tries` has one row per try: the object, the number of the try, who made it,
  the model, the tokens, `checked` (the maker's check score of the try before its own),
  `score` (the maker's own score after its work) and `merged` (yes, waiting or dropped).
- `refine_objects` has one row per object: `status` (open or complete), `tries` (how many
  it took), `score` (the best check score), `own_score` (what the last maker gave its own
  work), `completed` (the date) and `object` (its record in `objects`, when one has the
  same name). That record is marked complete with it.

    python tools/contribute/record_tries.py --dry
    python tools/contribute/record_tries.py

The tool reads the tries from the contributor service (`GET tries`) and the older ones
of the rented machines from `.local/fable-fleet/refine.json`. Those older tries carry no
date and are taken as merged. The push loop runs it after every round that reached main.

## Public daily tracker

`npm run report:daily` copies events, scores, the checklist and game renders into
`progress/data/daily/` for the public progress page. It never copies reference
photos. Run it with the database login set, look at the new pictures, and commit. It is
not part of a release, so no picture goes public before someone has seen it.
