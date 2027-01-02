-- Contributor records for the public site. Apply with wrangler d1 execute (see docs/contributors.md).
-- user_id is the person's account in D1 shared-accounts, the sign-in shared by the owner's sites. token_hash is the script key.
-- A weekly budget is weekly_cap in tokens or weekly_usd in US dollars at API prices. Zero for both means no limit.
-- hardware is what the contributor's computer reported at its last claim, with the number of agents it suits.
-- agents is how many may work side by side. Zero lets the script decide. Each agent claims under its own slot number.
-- nick is the name others see. It is not the username, and the person changes it in their settings.
-- avatar is the picture others see: face:SEED for a chosen cartoon, a stored file name for the person's own picture,
-- or empty for the cartoon made from their record. avatar_new is an uploaded picture that waits for the owner.
-- colour is the colour chosen for their speech bubbles, such as #63c7d9, or empty for the colour of their cartoon.
-- mode says how the helper takes tasks: auto, or manual for only the tasks picked on the page. paused stops it.
-- seen is when the helper last asked for a task or reported a step.
CREATE TABLE IF NOT EXISTS contributors(id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  token_hash TEXT NOT NULL UNIQUE, weekly_cap INTEGER NOT NULL DEFAULT 0, tools TEXT NOT NULL DEFAULT '',
  blocked INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, look TEXT NOT NULL DEFAULT '{}',
  weekly_usd REAL NOT NULL DEFAULT 0, hardware TEXT, agents INTEGER NOT NULL DEFAULT 0, user_id INTEGER,
  nick TEXT, avatar TEXT NOT NULL DEFAULT '', avatar_new TEXT, colour TEXT,
  -- trusted: 1 only for the owner's rented machines (set by the machine route). Never set from a person's request.
  trusted INTEGER NOT NULL DEFAULT 0,
  mode TEXT NOT NULL DEFAULT 'auto', paused INTEGER NOT NULL DEFAULT 0, seen TEXT,
  -- session names the helper's current run and session_at is when that run began, for the timer on the page.
  session TEXT, session_at TEXT,
  -- What the person set for the helper on their page: use_tools is claude, codex or both, use_model the Claude model,
  -- reserve the share of their own AI allowance, in percent, that the helper leaves untouched.
  -- ready lists the AI tools the helper found on the computer. limits is what those tools last said is used of the allowance.
  use_tools TEXT, use_model TEXT, reserve INTEGER NOT NULL DEFAULT 0, ready TEXT, limits TEXT,
  -- The AI usage limit a helper has hit (session or week) and until when. beyond_weekly: the box that says to wait
  -- out a weekly limit. owner: 1 only for the owner's account, set by hand; rented machines follow its box.
  beyond_weekly INTEGER NOT NULL DEFAULT 0, limit_kind TEXT, limit_until TEXT, owner INTEGER NOT NULL DEFAULT 0, use_models TEXT,
  refine_limit INTEGER NOT NULL DEFAULT 3 CHECK(refine_limit BETWEEN 3 AND 10));
CREATE UNIQUE INDEX IF NOT EXISTS contributors_user ON contributors(user_id) WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS helper_stop_requests(
  contributor TEXT NOT NULL REFERENCES contributors(id), session TEXT NOT NULL,
  PRIMARY KEY(contributor, session));

-- previous is an image address from before the work. needs is any, claude or codex.
-- step is what the contributor's computer is doing with the task now (see STEPS in api.js), and step_at when that began.
-- note is the visitor's report this task checks, and fixes is the report this task repairs. tries counts the agents that handed it back as failed. After three it is stuck.
-- requires holds the execution method, cores, RAM, disk, GPU, VRAM and programs. Sizes are in GiB.
CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY, title TEXT NOT NULL, brief TEXT NOT NULL,
  needs TEXT NOT NULL DEFAULT 'any', previous TEXT, state TEXT NOT NULL DEFAULT 'open',
  contributor TEXT REFERENCES contributors, lease_until TEXT, created TEXT NOT NULL,
  requires TEXT NOT NULL DEFAULT '{}', slot INTEGER NOT NULL DEFAULT 0, step TEXT, step_at TEXT,
  note TEXT, tries INTEGER NOT NULL DEFAULT 0, fixes TEXT,
  -- kind groups tasks and sets the order on the page. See resources.js.
  kind TEXT NOT NULL DEFAULT 'other',
  -- model: a task with a model is offered only to a helper set to that model (empty: any).
  model TEXT NOT NULL DEFAULT '',
  -- priority: the higher is handed out first (0 is usual, Mei's building is 2, the alley and the road are 1).
  priority INTEGER NOT NULL DEFAULT 0,
  -- source says where a task came from: board:KEY for an object of the project's work board, or empty.
  source TEXT,
  -- reviews is the contribution this task asks another contributor's helper to read.
  reviews TEXT, object_key TEXT, score_required INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS tasks_note ON tasks(note) WHERE note IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_object ON tasks(object_key) WHERE object_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_state ON tasks(state, created);
CREATE TABLE IF NOT EXISTS helper_questions(
  id TEXT PRIMARY KEY, task TEXT NOT NULL REFERENCES tasks, contributor TEXT NOT NULL REFERENCES contributors,
  stage TEXT NOT NULL, draft TEXT NOT NULL, choices TEXT NOT NULL, created TEXT NOT NULL, expires TEXT NOT NULL,
  preview TEXT, media TEXT, answer TEXT, UNIQUE(task,contributor,stage)
);
CREATE INDEX IF NOT EXISTS helper_questions_inbox ON helper_questions(contributor,expires) WHERE answer IS NULL;
-- Agents the owner runs outside the queue report in here every few minutes, so the game can say how many are at work.
-- doing is what the source says it is working on, done whether that is finished, and at when that last changed.
CREATE TABLE IF NOT EXISTS working(source TEXT PRIMARY KEY, agents INTEGER NOT NULL, until TEXT NOT NULL,
  doing TEXT, done INTEGER NOT NULL DEFAULT 0, at TEXT);

-- kind is token, photo, note or money. Reviewed token work counts even when unused. cents is a gift toward server costs in US cents.
-- at is UTC, so a day of tokens is every token row whose at starts with that date. cost is the API price of the tokens in US dollars.
-- A patch applies on the commit in base. link is a pull request or a pushed contrib/ branch.
-- image, current and patch are stored file names. A private photo is never shown.
-- Faces are hidden before any photo is shown. anonymize 1 also means that no game character is modelled on the people in it. It is 0
-- only when the sender ticked "Use faces for the scene".
-- Reports are bug, scene or dialog. A scene note has a basis of lived, visited or researched.
-- A proposed moment or narration is creative writing and stays out of the historical review queue.
-- place is the name of the spot. x, y, z are metres in the game world and facing is degrees, from where Mei stood.
-- tx, ty, tz is the point the person clicked to show the thing they mean, and target is that thing's name.
-- triage is the verdict of the agent that checked a note: fixed, right, wrong or unsure. triage_note is its reason.
-- filed is the report's task in the project's scene database, and filed_state is open or done.
CREATE TABLE IF NOT EXISTS contributions(id TEXT PRIMARY KEY, contributor TEXT NOT NULL REFERENCES contributors,
  kind TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', at TEXT NOT NULL, task TEXT REFERENCES tasks,
  model TEXT, tokens INTEGER NOT NULL DEFAULT 0, cents INTEGER NOT NULL DEFAULT 0, text TEXT, place TEXT, basis TEXT, source TEXT, link TEXT,
  image TEXT, previous TEXT, current TEXT, completed TEXT, reviewed TEXT, private INTEGER NOT NULL DEFAULT 0, anonymize INTEGER NOT NULL DEFAULT 0, patch TEXT,
  category TEXT, x REAL, y REAL, z REAL, facing REAL, cost REAL NOT NULL DEFAULT 0, base TEXT,
  tx REAL, ty REAL, tz REAL, target TEXT, triage TEXT, triage_note TEXT, triage_at TEXT, filed TEXT, filed_state TEXT,
  -- crowd_* is what another contributor's helper said after reading this work. review_* is the verdict's evidence:
  -- what was checked and who read it. commit_sha is the commit the work went into main with.
  crowd_verdict TEXT, crowd_note TEXT, crowd_by TEXT, review_note TEXT, review_by TEXT, commit_sha TEXT, outcome TEXT,
  before_score REAL CHECK(before_score BETWEEN 0 AND 100), result_score REAL CHECK(result_score BETWEEN 0 AND 100));
CREATE INDEX IF NOT EXISTS contributions_person ON contributions(contributor, state, at);
CREATE INDEX IF NOT EXISTS contributions_state ON contributions(state, at);

-- Award the review when the work arrives, before the private draft and answers are removed.
-- Both submission paths insert a contribution. Retries and repeated passes earn no second bonus.
CREATE TABLE IF NOT EXISTS interactive_rewards(
  contributor TEXT NOT NULL REFERENCES contributors, task TEXT NOT NULL REFERENCES tasks,
  contribution TEXT NOT NULL UNIQUE REFERENCES contributions, tokens INTEGER NOT NULL,
  PRIMARY KEY(contributor,task)
);
CREATE TRIGGER IF NOT EXISTS reward_interactive_review AFTER INSERT ON contributions
WHEN NEW.kind='token' AND NEW.task IS NOT NULL AND NEW.tokens>0
BEGIN
  INSERT INTO interactive_rewards(contributor,task,contribution,tokens)
    SELECT NEW.contributor,NEW.task,NEW.id,10
    WHERE EXISTS(SELECT 1 FROM contributors WHERE id=NEW.contributor AND user_id IS NOT NULL)
      AND 2=(SELECT count(*) FROM helper_questions WHERE task=NEW.task AND contributor=NEW.contributor
             AND stage IN ('accuracy','changes') AND answer IS NOT NULL)
    ON CONFLICT(contributor,task) DO NOTHING;
END;

-- One row per contributor and period: day:2026-12-23, week:2026-W52, month:2026-12, year:2026 or all.
CREATE TABLE IF NOT EXISTS totals(period TEXT NOT NULL, contributor TEXT NOT NULL REFERENCES contributors,
  tokens INTEGER NOT NULL DEFAULT 0, tasks INTEGER NOT NULL DEFAULT 0, photos INTEGER NOT NULL DEFAULT 0,
  notes INTEGER NOT NULL DEFAULT 0, cents INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(period, contributor));
CREATE INDEX IF NOT EXISTS totals_tokens ON totals(period, tokens DESC);

CREATE TABLE IF NOT EXISTS limits(key TEXT PRIMARY KEY, n INTEGER NOT NULL);

-- What a contributor bought with coins. look on the contributor says what is worn. See shop.js.
CREATE TABLE IF NOT EXISTS owned(contributor TEXT NOT NULL REFERENCES contributors, item TEXT NOT NULL, price INTEGER NOT NULL,
  at TEXT NOT NULL, PRIMARY KEY(contributor, item));

-- Pictures on the work board that a person marked as a bad generation. shot is the picture's content name
-- and what says which object and try it shows.
CREATE TABLE IF NOT EXISTS flags(shot TEXT NOT NULL, contributor TEXT NOT NULL REFERENCES contributors, at TEXT NOT NULL, what TEXT,
  PRIMARY KEY(shot, contributor));

-- Messages between contributors. The owner hides a message by setting hidden.
-- channel is the room: welcome, help or anything. auto marks the service's own greeting for a new person.
CREATE TABLE IF NOT EXISTS chat(id TEXT PRIMARY KEY, contributor TEXT NOT NULL REFERENCES contributors, at TEXT NOT NULL,
  text TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, channel TEXT NOT NULL DEFAULT 'anything', auto INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS chat_at ON chat(hidden, at);
CREATE INDEX IF NOT EXISTS chat_room ON chat(channel, at);

-- The tasks a person picked on their page, in the order picked. A pick stays until the task is done or let go.
CREATE TABLE IF NOT EXISTS picks(contributor TEXT NOT NULL REFERENCES contributors, task TEXT NOT NULL REFERENCES tasks, at TEXT NOT NULL,
  PRIMARY KEY(contributor, task));
CREATE INDEX IF NOT EXISTS picks_task ON picks(task);

-- A helper's cancelled task: who gave it up, which agent slot, and when.
CREATE TABLE IF NOT EXISTS cancels(id INTEGER PRIMARY KEY AUTOINCREMENT, task TEXT NOT NULL REFERENCES tasks,
  contributor TEXT NOT NULL REFERENCES contributors, slot INTEGER NOT NULL, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cancels_at ON cancels(at);

-- A CPU lease never occupies an assistant slot or earns model tokens.
CREATE TABLE IF NOT EXISTS cpu_tasks(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, recipe TEXT NOT NULL,
  requires TEXT NOT NULL, input TEXT NOT NULL, parent TEXT REFERENCES cpu_tasks(id),
  state TEXT NOT NULL DEFAULT 'open' CHECK (state IN ('open','claimed','done','failed')),
  contributor TEXT REFERENCES contributors(id), session TEXT, lease TEXT, lease_until TEXT,
  attempts INTEGER NOT NULL DEFAULT 0, misses INTEGER NOT NULL DEFAULT 0,
  patience INTEGER NOT NULL CHECK (patience BETWEEN 3 AND 10),
  best REAL, result TEXT, errors INTEGER NOT NULL DEFAULT 0,
  created TEXT NOT NULL, updated TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS cpu_waiting ON cpu_tasks(state, lease_until, created);
CREATE UNIQUE INDEX IF NOT EXISTS cpu_active ON cpu_tasks(contributor) WHERE state='claimed';

CREATE TABLE IF NOT EXISTS cpu_capacity(
  contributor TEXT PRIMARY KEY REFERENCES contributors(id), seen TEXT NOT NULL,
  status TEXT NOT NULL, hardware TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS recollections (
  id TEXT PRIMARY KEY,
  contributor TEXT NOT NULL REFERENCES contributors(id),
  parent TEXT REFERENCES recollections(id), series TEXT NOT NULL,
  angle TEXT NOT NULL CHECK(angle IN ('main','inside','side','opposite')),
  category TEXT NOT NULL CHECK(category IN ('scene','products','equipment')),
  place TEXT NOT NULL, period TEXT NOT NULL, memory TEXT NOT NULL, correction TEXT NOT NULL,
  state TEXT NOT NULL CHECK(state IN ('queued','painting','ready','failed','submitted','imported')),
  created TEXT NOT NULL, claimed TEXT, image TEXT, asset TEXT, seed INTEGER
);
CREATE INDEX IF NOT EXISTS recollections_work ON recollections(state,created);
CREATE INDEX IF NOT EXISTS recollections_by_person ON recollections(contributor,created);

CREATE TABLE IF NOT EXISTS recollection_worker (
  id INTEGER PRIMARY KEY CHECK(id=1),
  seen TEXT NOT NULL
);
-- What former residents tell on /progress/lived-there.html, without an account. key_hash lets the sender remove it.
CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY, at TEXT NOT NULL, language TEXT NOT NULL, text TEXT NOT NULL,
  place TEXT NOT NULL, period TEXT NOT NULL, name TEXT NOT NULL, contact TEXT NOT NULL, quote INTEGER NOT NULL DEFAULT 0,
  sound TEXT, key_hash TEXT NOT NULL, photos TEXT NOT NULL DEFAULT '[]', show_photos INTEGER NOT NULL DEFAULT 0,
  scene TEXT, verdict TEXT, x INTEGER, y INTEGER, sender TEXT NOT NULL DEFAULT '', digest TEXT NOT NULL DEFAULT '',
  person TEXT NOT NULL DEFAULT 'unknown', trust TEXT NOT NULL DEFAULT 'unchecked', trust_note TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS memories_at ON memories(at);
