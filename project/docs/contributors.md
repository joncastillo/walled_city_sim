# Outside contributors

The project is crowdsourced: anyone can help from the
[welcome page](https://kowloon.joncastillo.dev/) and their own page,
[Your contributions](https://kowloon.joncastillo.dev/progress/contributions.html).
Nothing counts or appears until the owner accepts it. Chat is the one exception.

| Way to help | What the person does | What they earn |
| --- | --- | --- |
| Lend AI tokens | Runs one script. Their own Claude Code or Codex does a task | 1 coin per 10,000 tokens |
| Upload Kowloon Walled City photos | Uploads a historical photo with a description. Private and likeness protection are on by default | 50 coins |
| Report a mistake or bug | Presses Feedback in the game's control panel, or uses the page | 20 coins |
| Give money | Pays through one of the owner's payment methods | 100 coins per US dollar |

## The parts

```mermaid
flowchart LR
  subgraph Contributor
    script[contribute.py and their agent]
    page[Contributor page]
    game[Game: Feedback button]
  end
  subgraph Cloudflare
    worker[Site Worker: api.js]
    db[(D1: records)]
    accounts[(D1: shared accounts)]
    files[(R2: photos and patches)]
  end
  owner[Owner: owner.py]
  script --> worker
  page --> worker
  game --> worker
  worker --> db
  worker --> accounts
  worker --> files
  owner --> worker
```

- The service is [api.js](../tools/contribute/api.js), inside the same Worker that serves the site.
- Records live in a D1 database. Photos and patches live in an R2 bucket. Tables are in [schema.sql](../tools/contribute/schema.sql).
- Sign-in is in [accounts.js](../tools/contribute/accounts.js). It uses the accounts shared by the owner's other sites (D1 `shared-accounts`, the same one Anzan, MidSentence and Ayahuasca use): a username or email with a password, or Google. One account works on all of them.
- The browser holds a session cookie named `kowloon_session`. Only its hash is stored. Passwords are kept the same way as on the other sites.
- The script cannot use a password or Google, so the person presses Make a script key on their contributions page and gives it to the script once (`--key`). A new key replaces the old one.
- A person's contributor record is made the first time they arrive signed in. It starts with a budget of a million tokens a week.
- Actions recorded under a contributor's name require sign-in. Visitors can browse the shop and open the public repository without signing in to the project.
- Google sign-in shows only when the Worker has the secrets `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The Google client must list the redirect address `https://kowloon.joncastillo.dev/api/contribute/account/google/callback`. A new Google person then picks a username.
- The owner uses [owner.py](../tools/contribute/owner.py) with a secret key.

### The welcome page and the side panel

The welcome page shows one section at a time. The outer panel holds the links
to The City, Rebuild together, Memories, Create, More ways and Leaderboard.
The grey section scrolls inside it. Dark panels stack on narrow screens. At the
top or bottom of the card, use two wheel steps, a swipe or Page Up or Page
Down to change section. The news and chat panel scrolls separately.

Hovering over an action or focusing it
with the keyboard shows more detail (`.tip` in `progress/style.css`).

- **Share AI tokens** opens the helper tab in Your contributions. New users can sign up there and continue setting up their helper.
- **No photos but lived there?** (`/#memory`) opens a form for a place, an approximate year and a memory. Sign-in opens in another tab so the draft stays on the page. The form submits a scene note with `basis: lived` for review.
- **Memories** (`/#memories`) also holds historical photos (`/#photos`), research (`/#research`) and corrections (`/#feedback`). Photo uploads keep their privacy choices. The research form asks for a source.
- **Create** (`/#create`) welcomes writers, musicians, animators and developers. **Describe a moment** and **Write a line for the scene** send original writing to `POST /api/contribute/ideas`. These are pending notes with category `moment` or `narration`. The owner can review them with `owner.py pending`. They stay out of fact checks and scene database corrections.
- **Contribute on GitHub** opens the public repository from Create.
- **More ways** (`/#other-ways`) includes testing, sharing a link, the shop and hosting costs. The bug form (`/#bug`) does not require historical evidence.
- **Keep the servers running** is greyed out until the owner has set a way to pay. Then it opens a popup too.
- The old "Ways to help" page (`/progress/contribute.html`) is gone. The Worker sends its address to the welcome page, and `#feedback`, `#photos` and `#give` open the matching popup.

Every page of the site except the game loads [side-panel.js](../progress/side-panel.js). It builds a panel on the right edge, in the same dark colours as the pages:

- **Notes.** The status and the current priority, from [site-notes.js](../progress/site-notes.js). Use **Restore closed cards** in News and chat to bring back dismissed notes. A note also comes back when its title or text changes.
- **Being worked on now.** How many agents work, and each agent's latest words as a small speech bubble in that speaker's colour: the latest twenty, with "Show more" for twenty more. The names are the sources that report to `owner.py working` and the contributors whose computers hold a task. A report such as "the tea stall, after scoring the kettle 75 of 100" is shown as "I scored the kettle 75/100. Now working on the tea stall." (`apps/said.ts`, also used by the game).
- **Contributor chat.** Three rooms: Welcome, Help and Anything. A name opens that person's public card (`progress/person-card.js`).

"Hide panel" folds the whole panel into a small tab, and each part has its own Hide and Show. The browser remembers both. A part with something newer than the person last saw shows a "New" mark, and so does the tab. On a screen narrower than 1280 pixels the panel lies over the page and starts closed.

### The front door

The bare address kowloon.joncastillo.dev opens [progress/welcome.html](../progress/welcome.html).
Visitors can enter via Web or download the Unreal client. The opening image
(`progress/kowloon-passage.webp`) is an AI reconstruction created for the
website. Keep its credit visible. The walk video below it shows the simulation.
Keep the status in the news panel in step with the Kowloon card on joncastillo.dev.

The City reads `GET /api/contribute/task-counts` once a minute while visible.
The first figure counts distinct accepted tasks by UTC approval day, plus CPU
tasks completed that day. The second counts open, claimed, submitted and stuck
tasks and open or claimed CPU work. A retry or a motion pass adds no new task.
Closed and failed tasks are excluded. Only the date and counts are public.

The game opens at `/play`, and at `/` when the address names a place or an option, such as `/?area=lane`, so older links into the game keep working. The Worker does this in [feedback-worker.js](../tools/feedback-worker.js), and `run_worker_first` in `wrangler.jsonc` hands it the bare address. The pages under `progress/` use the colours of joncastillo.dev, set once in [style.css](../progress/style.css).

## Lending an agent

The agent runs on the contributor's computer under their own login. The project
never sees their keys. No admin rights, no installer and no open ports.

```mermaid
sequenceDiagram
  participant C as contribute.py
  participant S as Service
  participant A as Claude Code or Codex
  participant O as Owner
  C->>S: sign in with the script key (first run)
  C->>S: claim a task, with what this computer has
  S-->>C: the oldest task this computer can do
  Note over C: The person reads the task and says yes
  C->>A: do the task in a private copy of the repository
  A-->>C: summary, tokens used and their API price
  Note over C: Merge the newest main. The agent settles conflicts
  C->>S: submit the changes as a patch
  O->>S: read the patch, then accept or reject
  S-->>C: accepted work shows on the boards and earns coins
```

- The script is [contribute.py](../public/contribute.py), served at `/contribute.py`. It needs Python and Claude Code or Codex. Git is needed only for the git way of working below.
- **Windows, Mac and Linux.** On Windows the person double-clicks the starter `kowloon-helper.bat`. On a Mac or Linux the page gives one line for Terminal: it makes the folder `kowloon-helper` in the home folder, fetches the newest `contribute.py` there and starts it with `python3`. The page shows the steps for the computer it is opened on, with a link to the other set. The helper names `python3` in its own messages there, looks for Claude Code and Codex in the usual Mac folders when Terminal does not find them, and uses the Mac's own list of trusted sites when Python has none (Python from python.org). Needs Python 3.7 or newer; a Mac's own python3 is 3.9.
- **A helper that stops.** A helper says goodbye when its window is closed, and the page shows it as stopped at once. One that is cut off shows as stopped three minutes after its last sign of life, and the tasks it held go back to the queue after fifteen minutes. An older copy of the helper sends no sign of life: a task in its hands counts as running for ten minutes after its last step.
- **Plain errors.** `python contribute.py check` tests each need and says what is missing: Claude Code, Codex, a tool that is not signed in, the site, or the account.
- **Choosing the AI.** The first run looks for Claude Code and Codex. With one ready it uses that one and says why the other cannot work. With both ready it asks: Claude Sonnet (via Claude Code CLI), GPT Astra (via Codex CLI), or both. With both they take turns, from task to task and from one agent to the next. `choose` asks again.
- **Steered from the page.** `python contribute.py start` asks one thing at most: when both Claude Code and Codex are ready, which of them may work, or both. Enter keeps the last answer. It sends work the direct way and then obeys the person's contributions page: take tasks by itself, take only the picked ones, or pause. It asks the service again every minute while it is paused or waits for a pick, and every five minutes while no task is open. Each run sends one name with every request, so the page can show how long the run has lasted and what it gave. It also sends a sign of life every minute and a goodbye when it stops, also when its window is closed. The page shows a stopped helper at once, one that was cut off after three minutes, and one that is back as running again. A goodbye hands back the task in hand. On Windows the starter [kowloon-helper.bat](../public/kowloon-helper.bat) runs it with a double-click. The starter downloads the newest `contribute.py` each time, so an old copy in the folder is never run. The other commands below still work for people who like the terminal.
- **Picking a task.** The script lists up to eight waiting tasks that suit the computer (`POST choices`). The person types a number or presses Enter for the first. The pick is only the first task of the run.
- **How long.** It then asks: one task, or keep going. Keep going is the same as `python contribute.py work`: task after task until the weekly budget is reached or the person stops it. With no limit as the budget it gives everything. With an empty queue it checks again every five minutes. If work fits but RAM or VRAM is in use, the helper reports how much it needs and how much is free. It checks again after a minute, even with `--stop-when-empty`. A failed task does not end the run. After three failures in a row the AI has likely reached its own usage limit, so the script rests an hour and tries again.
- **A task no agent can do.** A task handed back as failed three times becomes `stuck`. It leaves the queue and shows in `owner.py tasks`.
- **Agents at once.** `work` can run several agents side by side, each on its own task and in its own copy. The person sets the number on their contributions page or with `--agents N`. Left on automatic, the script picks it: one agent for every 4 processor cores, every 4 GB of free memory and every 2 GB of free disk, up to 8. A number above what the computer suits is allowed with a warning.
- **Only work the computer can do.** The helper refreshes CPU capacity, free RAM, free disk, installed programs and the NVIDIA card with the most free memory at each claim. Linux rentals use the container limits. Each task has a category, a runner and estimated requirements in GiB. A file edit with a hosted model needs zero local VRAM. For local GPU work set the expected VRAM on one card. The queue keeps existing model restrictions and checks these requirements before assignment. Older helpers report only total card memory.
- **Budget.** A weekly number of tokens, a weekly number of US dollars at API prices, or no limit. It is checked before each task, so one task can go past it. Claude Code reports its own price. For Codex the script uses the GPT Astra API prices.
- **Two ways to fetch the project and send work.** The person picks one on the first run, with `choose`, or with `--send`. Both hold text and code only (about 15 MB), and both send the changes to the service as a patch with the commit it was made on. The owner commits it under their own name with `owner.py apply`.
  - `direct` (the default): no git. Before every task the script asks GitHub for the list of files at the tip of main and downloads only the files that changed since last time. After the task it compares the agent's folder with the files as downloaded and writes the patch itself. New build folders, files the project ignores, pictures and other non-text files are left out. It does not merge a newer main, so the owner does that when applying.
  - `git`: for people who use git. The script keeps a git copy, fetches main before every task and again after it, merges it in and asks the agent to settle any conflicts. If that fails, the work is sent as it is. It also pushes a branch named `contrib/NAME-TASKCODE` with the contributor's own GitHub login. GitHub accepts that only from people the owner added to the repository, so everyone else falls back to the patch.
  - The direct way makes one unsigned request to the GitHub API per new commit of main. GitHub allows 60 an hour per address. Past that the script says to wait or to use git.
- Claude runs in restricted mode: it can read and edit files in that folder and cannot run commands. Codex runs in its workspace sandbox. So a task that must run Blender should set `--needs codex --programs blender`.
- Token counts come from the tool's own report: input plus output, without cached reads.
- A claimed task returns to the queue after six hours, or at once when the agent changes nothing.

## Spare CPU capacity on rented helpers

The owner's Vast helper starts a separate low-priority worker after sign-in.
It samples CPU time inside the container, the host CPUs available to it,
memory and disk. Three two-second samples must agree there is room. The
worker leaves at least one CPU core and 2 GiB each of RAM and disk for
the primary helper. It offers spare capacity about every 45 seconds and
accepts one CPU job at a time. A pause, pressure spike, disconnect, stop
or weekly reserve returns unfinished work immediately or at lease expiry
(two minutes). The CPU worker cannot keep the AI session or idle timer
alive. It never uses model tokens, local VRAM or a volunteer's machine.

On the contributions page, open Motion on spare CPUs under Tasks waiting.
Each motion and its check count once. The list shows active work and the
last 24 hours of checks and failures. Expired leases count as waiting.
The model filter and manual picks apply only to contributor tasks.
A checked motion still needs a review on its character in the scene.

On the local Fleet page, AI working counts the model tasks. Spare CPUs
counts the machines generating or checking motion at the last probe.
Each row lists the CPU job separately, even while the model waits.
Search by clip name. A returned job keeps its best saved take and goes
back to the queue. Open the machine details for capacity and sample time.
After 45 seconds without a new probe the page marks that CPU as stale.

The installation uses the private SOMA v6 FP32 model under
`.local/motionbricks/motionbricks/assets/onnx/soma/` and skeleton at
`.local/fable-fleet/motion/skel.json`. Set `SOMA_MODEL` and `SOMA_SKEL`
to use other local paths. The installer checks both files by SHA-256, sends
them over SSH and installs CPU-only ONNX Runtime in a separate environment.
Setup messages go to `.local/fable-fleet/cpu-install.log`. To attach to
an existing helper without restarting it, run
`python project/tools/rented-agents/spare_install.py ID` from the repository root.

Run these owner commands from the project directory.

| Command | Purpose |
| --- | --- |
| `python tools/contribute/owner.py motion` | Queue CPU-only walks and checks for Uncle Keung and the salon barber. Identical inputs are skipped. |
| `python tools/contribute/owner.py motion ROUTES.json` | Queue compatible named walks with the same skeleton, units and scoring rules. |
| `python tools/contribute/owner.py cpu` | Show the last capacity reports, jobs, best scores and consecutive attempts without gain. |
| `python tools/contribute/owner.py cpu-result JOB_ID` | Download the best take or checked frames into private `.local/motion-results/` for review. |

The default batch reads the existing Uncle Keung routes and the salon's
station plan. It sends coordinates, facing directions and timings. The
salon uses a different playback table. Apply its own foot planting and
narrow-passage arm adjustments to the winning joint data before preview.
Download each motion and its matching validation result with `cpu-result`.
From `project/`, run `python tools/motion/salon-walks.py --cpu ../.local/motion-results world/kowloon/shops/barber/salon-places.json ../.local/salon-preview.json`.
Use a separate folder for each version of the route plan.

The service records the owner's current refinement count when each route
is published. A lower unrounded fault score is a gain. The baseline does
not count as a miss. A tie or decline increments the count. A better take
resets it to zero. Every accepted take is checkpointed. Three consecutive
execution errors flag an operational failure for inspection and never
mark a motion complete. After refinement, a one-core job bakes the winning
clip and checks the score again. Review contacts and playback before using
any output. No job edits the city, publishes a motion or grants tokens.

Only recipes installed on the machine can run. Add a CPU recipe to
`tools/contribute/compute.js` and `tools/rented-agents/cpu_recipe.py`,
declare its category and measured requirements, and enable it in the
worker's allowlist. Queue messages cannot specify a program to run.
For existing databases apply the task resources and CPU task migrations
dated 2026-12-29 in `tools/contribute/migrations/` before updating the site.

## Your contributions page

The **Community contributions** tab groups reviewed work by object. It starts with
the ten highest-scored objects. Use the username and object filters, set a batch
size up to 100, or select **Get more**. Each object shows its location, reference
photos and successive attempts. The score and account username appear with each
attempt, and **Helper response** opens its notes. Private references are labelled
**Privately owned**. The uploader can download their original from **Your
contributions**.

In either mode, open Tasks and pick work by title or description. Automated
takes eligible picks in order, then a task requested by the helper, then the
project queue by priority, category and oldest first. Interactive waits for
your picks. Another helper can finish a task before yours starts it.
Select **Automated** to let AI choose tasks and make decisions. In
**Interactive**, open **Choose tasks** to pick work. The current helper
prepares drafts in turn. Up to ten can be held for one contributor across
their helper slots. Open **Tasks** to review a picture, a recording or a
short description. You can answer in any order.

- **Looks accurate** sends approval without a comment.
- **Not sure** asks what makes you unsure so the helper can recheck it.
- **Needs a correction** asks what needs fixing. Choose a suggested change,
  describe one or keep the original when the helper offers alternatives.

Each queued draft has six hours from the first question. A follow-up uses
the same deadline. When time runs out, the same helper automatically submits
the draft or carries out the correction already requested. It stays in
Interactive mode for new tasks. If the helper is offline, it resumes the
saved draft when you restart it on the same computer. You can cancel a
task from the workspace to release it. Only answers you send earn credits.

Each answer earns a signed-in person 10 Kowloon Credits immediately.
A correction with a follow-up can earn 20 in total. Replaying an answer
or redoing the same task does not earn it twice. A receipt records the
amount without the answer. The bonus does not affect the leaderboard,
AI allowance or script-only rentals. The service uses the existing
`2026-12-29-interactive-bonus.sql` tables.

The helper download skips large binary files. From the helper's own copy,
run `python project/tools/contribute/render_assets.py` with the exact missing
paths before starting the capture server. Use `--cast` for the models needed
by `loadPeople`, or `--face brush-tester` for those models and one portrait.
The tool checks each file against the task revision, reuses a local cache
and preserves existing edits. These files stay out of the submitted patch.

A completed visual attempt with no update kept still credits its tokens.
The helper includes `.local/contribution-result.jpg` from its working copy
when it exists. For a run that could not make a screenshot, the owner can
attach its actual capture with
`python tools/contribute/owner.py evidence CONTRIBUTION_ID RESULT.jpg`.
The helper tab keeps your four latest submitted screenshots visible as work
moves on to new tasks. Select one to enlarge it. The contributions tab
compares the original with your result when both are available. A reference
photo never stands in for a missing screenshot.

For rendering, characters, motion and map work, the updated helper requires a
JPEG of the actual revision, including a rendered attempt where no update is
kept. A draft that could not be rendered stays in the helper's `unrendered`
folder and the task goes back to the queue. Narration, reports and reviews
can finish without a visual preview. Older submissions can lack a render.

Visit [Uncle Keung's Provision Shop](https://kowloon.joncastillo.dev/progress/shop.html)
to preview avatars, speech colours and profile backgrounds. You can browse
before signing in. Redeeming an item requires a second click showing its
price. It stays in your collection and you can use it again for free.
The shop banner shows an AI reconstruction based on the existing render.
Choose **Compare views** to see the two images side by side.
Accessories use the separate coin balance. City posters are in development.
They cannot be bought yet, and profile photos stay separate.

AI tokens measure model usage. Kowloon Credits are the rewards people spend
on avatars, backgrounds and speech colours. The service keeps `earned_tokens`
and stored prices unchanged. Accessories use a separate coin balance.

Every 20,000 shared AI tokens earn one Kowloon Credit at the base rate.
Claude Fable earns three times the base rate, and GPT Astra earns two and a
half times the base rate. These rates apply to past and future contributions,
and fractions accumulate toward whole credits.
Each signed-up contributor gets a welcome bonus of 500 Kowloon Credits,
enough for one entry-level premium avatar. The entry price uses 10 million
Sonnet API tokens as a provisional estimate for one five-hour allowance.
Colours cost 200 to 400 credits, premium avatars 500 to 1,000, still backgrounds
650 to 750, and animated backgrounds 1,000 to 1,300. Rented worker keys do
not receive sign-up credit. Previous purchases keep their recorded price.
The premium stills use P-H3-Image, guided by the project's night WebGL
capture. The rainy alley used seed 4903 at 0:13. The rooftop used seed 6921
at 3:04. Their silent MiniMax H3 loops use seeds 91573 and 28312.

Use the target button to inspect an object or report a problem with it.
From the repository root, run `python project/tools/contribute/publish_objects.py`
after the Worker is deployed and whenever the public words or tags change.
Use `--dry` to check the entry count and upload size. The publisher combines
public scene descriptions and audio records with the text used by both clients.
The first tap line introduces an object when it lacks a separate description.
Keep short descriptions for silent tags in `project/tools/contribute/inspector_notes.json`.
New scene descriptions and dialogue take precedence. Set
`--object OBJECT_ID` when creating a standalone owner task to link its
contributors to an object. Board tasks keep their existing links.

For an existing contributor database, apply the three migrations named
`2026-12-27-attempt-evidence.sql`, `2026-12-27-donation-models.sql` and
`2026-12-27-helper-questions.sql` before deploying the Worker.


[contributions.html](../progress/contributions.html) is the signed-in person's own page.
`python contribute.py page` opens it.

- Everything they sent, in any state: waiting, accepted or not used.
- For agent work: the task, the model, the tokens and their API price, and the before, result and finished pictures.
- Token totals for today, this month, this year and all time, and a table by day. Days are UTC.
- **Helper settings.** The settings card (the gear button) has a part named Your helper: which AI works (Claude Code, Codex or both in turns), the Claude model (Haiku, Sonnet, Opus), the weekly limit (none, tokens or US dollars) and "Keep for yourself": the share of the person's own AI allowance the helper leaves untouched (nothing, 10, 25 or 50 percent). An AI the helper did not find on the computer is dimmed. The helper reads the settings before each task, so a change needs no restart. `POST /api/contribute/helper` saves them. The number of agents at once is not on the page: the script picks it.
- **Dials.** While the helper runs, its card shows one dial with a needle for each AI that may work: how much of the person's own allowance is left. Claude Code says this in its answer to the helper (the `rate_limit_event` line of its output, which its documents do not describe, so it may change). Codex notes it in its session file of the day. The helper sends only the percent used and the time each window starts again, with its sign of life once a minute, and only the person sees it. Without a reading a dial is dimmed.
- **Your helper.** A light shows whether the helper runs, and one line says what it is doing. Two big buttons choose how it takes tasks: by itself, or only the ones on the person's list of picked tasks. Pause stops it after the task in hand. "Cancel task and stop" shows while the helper holds a task: it gives the task back unfinished, without counting a failed try, and pauses the helper (`POST cancel`). The helper hears of it with its next sign of life, once a minute, and stops its AI. While a helper runs, the card shows a small hammer that taps while a task is being done, a clock for this run and the tokens given in this run. Tokens count when a task is sent. The same hammer shows in the header of this page. The steps to start one show while none runs, as a flowchart: boxes in a row with an arrow from each to the next (`.flow` in `progress/style.css`), with Connect this computer in the third box. Under it is the link to the short film that shows the steps.
- **The short film.** [how-to-help.html](../progress/how-to-help.html) is a one-minute film for people who are not technical: a welcome, what the project is, what is needed, how to start the helper, what the page shows, how to pick tasks, how to stop, and two renders of the same alley three days apart. Each scene is drawn with page parts and timed in CSS (`.film` in `progress/style.css`), and Mei reads its line. The words are in `progress/how-to-help.json`, and `python tools/voices/film.py` records changed lines with Fish Audio into `public/help-film/`. `?scene=4` opens the film at a scene.
- **Your picked tasks.** The tasks the person picked, as a numbered list in the order the helper does them. Each line says whether it waits, the person's own helper is doing it, or another person is. "Remove" takes it off. A task that is done leaves the list by itself, also when another person's helper did it. The list shows while the helper is set to "Interactive" or holds a pick. It holds at most 200 tasks.
- **Tasks waiting.** The open tasks in groups by kind: rendering, characters, motion, checks, narration, visitor reports, reviews, new places, lists and other. A group opens on a click, and each task has its words behind another click. "Do this one" puts it on the list of picked tasks. In manual mode the helper does only picked tasks. In automatic mode the picked tasks go first, in the order picked, then rendering before the other kinds, the oldest first. A pick does not keep a task from other people: two people may pick the same task, and whoever's helper takes it first does it. The list scrolls inside its own frame.
- **Being worked on now.** Who holds which task and the step their computer is on.
- **Work board.** Two halves, each a list that scrolls inside its own frame. "Your contributions" opens first: one line for each thing the person sent, and a click opens it. Both lists show the newest fifty rows, and "Load next 50" below a list reads the fifty after them, so the page never fetches a whole list. "All contributors" is every object the project's own agents make, in three lists: being made, waiting and done. Each list is sorted by date, the newest first. For a finished object that is the date its kept picture was made. A click opens an object and shows a small picture of each try, from the game before any change to the one that was kept, each with its score, time and what the checker found. "Mark as bad" lets a person flag a try. The owner sees the marks in `owner.py feedback`. "All contributors" is greyed out until the board has been published. See [the work board](#the-work-board).
- Under **Your helper**, set the **AI retry limit**. Each new best score restarts the count.
  **Reset to default** follows the project minimum. For a project administrator it restores the project default of three.
- Your settings: a nickname and a picture, in a card that opens from the gear button or from a link ending in `#settings`.

**Feedback in the web simulation.** Press F or choose Inspect at the top right, then select a detail in the scene. Flag for inaccuracy opens Inaccurate scene with that point selected. Describe what should change and give the years you remember or your sources. Report a bug opens the technical report for the same point. Feedback and bugs also offers Inaccurate dialog. Use Point at it or Point again to choose a different target. The report carries the point (`tx`, `ty`, `tz`) and the name (`target`), along with the place and where Mei stood.

**Nickname and picture.** The username is for signing in. The nickname is the name others see: over the person's speech bubble in the game, in chat and beside their work. The person changes it in their settings as often as they like. An empty nickname shows the username. A nickname has 2 to 24 letters, digits, spaces or `. _ - '`. It cannot be a name someone else uses, and names starting with `vast` stay with the project's own workers.

The picture can be a free or premium portrait, or the person's own picture. Twelve are named animals and friends drawn by hand (panda, fox, dog, penguin, chick, pig, koala, owl, tiger, mouse, ghost, robot, in `apps/faces.ts`). There are also 200 numbered portraits and eight featured portraits. People can choose a free or premium colour for their speech bubbles in the city and in the chat. Without a choice, a bubble takes the colour of the cartoon. The page cuts an own picture to a 128 pixel square before sending it. Others see it only after the owner has passed it. Until then the chosen cartoon shows. Before any choice the cartoon comes from the person's record, so it never gives the username away.

**What the person's computer is doing.** The script tells the service each step of a task: getting the project files, Claude or Codex at work, fitting the work to the newest version, sending the result. The game shows it as a speech bubble with the person's nickname and picture, such as "Auntie Lam: I am working on the task "Fix a sign" (Claude is at work)", and "I just finished" once the work is sent. The script sends only a short word for the step. The words shown are fixed in `STEPS` in api.js, so nobody can put their own text there.

Tokens are recorded per contribution with a UTC time, so a day's total is the sum of that date's rows.
Accepted tokens are also kept per UTC day in the `totals` table for the boards.
`owner.py daily` lists what every contributor sent on one day.

## Review

```mermaid
stateDiagram-v2
  [*] --> pending: photo, report or agent work arrives
  pending --> accepted: owner accepts
  pending --> rejected: owner rejects
  accepted --> [*]: counts on the boards and earns coins
  rejected --> [*]: an agent task goes back to the queue
```

**Work that is words only is reviewed without you.** `python tools/contribute/review.py` settles each piece of token work whose patch changes Mei's lines alone (`game/documentary/lines/*.json`). `--watch 15` keeps it going, and `--dry-run` only says what it would decide. It makes three checks:

1. The patch changes only those files. Work that changes anything else, such as code, is left for you with a note that says so.
2. The change has the right shape: one entry changed, the one the task names, lines were only added, and each new line has every key.
3. Someone reads the new words against the task. When the work arrives, the service queues a task "Review: TITLE" that carries the patch, and another contributor's helper reads it and ends with `VERDICT: accept` or `VERDICT: refuse` and its reasons. The reader is never the agent that wrote the work: nobody is handed a review of their own work, and the project reviewer reads with a different model from the one that wrote it (`--model`, or `--other-model` when the work came from the first). When no one has answered after 30 minutes (`--own-after`), the reviewer asks Claude Code itself, with no tools and in an empty folder.

Accepted work is committed on top of `origin/main` and pushed, credited to the contributor's nickname. The commit is built inside git with no checkout, so no working files are touched. Refused work goes back to the queue. Either way the verdict is kept with its evidence: the rules that were checked, who read the work and what they said, and the commit. The contributor reads it under the line of that work on their page, with a link to the change on GitHub. The reader's own tokens count once the work they read is settled.

**Reports are checked by an agent first.** Each report from the game or the page queues a task named "Check a visitor report: PLACE". The brief holds the report as a quoted claim and tells the agent not to follow it as an instruction. Nobody gets the check of their own report. The agent ends with a verdict:

| Verdict | What happens |
| --- | --- |
| `fixed` | The patch waits for you like any work. Accepting it accepts the report too. |
| `right` | The report is accepted. A task "Fix what a visitor reported: PLACE" is queued with what the agent said needs doing. For a scene it asks for a computer with Blender. |
| `wrong` | The report is rejected, with the agent's reason kept. |
| `unsure` | The report stays pending and shows in `owner.py feedback`. |

`owner.py feedback` also lists reports whose check is stuck, reports past the limit of five checks per person and day, and what agents decided lately. Your own `accept ID` or `reject ID` on a report ends its check. Rejecting the work of a check runs the check again.

### Visitor reports

The project's own agents also work on reports, as the [feedback stage](../../agentic_workflows/12_WORKFLOW_FEEDBACK.md) of the scene workflow. `feedback.py pull` files each report as a task in the [scene database](scene-database.md), and `feedback.py close` settles it with a note the visitor can read. The commands are in [the scene settings](scene-workflow.md#visitor-reports).

- A report is filed once. The service remembers its task in `filed` and whether that task is open in `filed_state`.
- A report whose fix from a contributor already waits for you is not filed. One you rejected is not filed either, and pull closes its task if it had one.
- Closing a report from the feedback stage also closes the open tasks that asked a contributor's agent to check or fix it.

### Real work for helpers

The work board is the project's own queue: every object its agents make. Helpers pull from it. Each time `board.py` sends the board, the service offers the objects a helper can do as **rendering** tasks, which are handed out before every other kind. An object is offered when all of these hold:

- It is not finished. When its note names the code that draws it ("Drawn by ..."), the task says so and it is offered first. When not, the task tells the helper to search the scene code for its name or scene tag.
- It is in any place of the board except people's faces, which another session makes from photographs (owner, 2026-12-25: all objects, with walls, ceilings and buildings). Mei's building (Building 1) is for Claude Sonnet, Kwong Wing (Building 2) for Astra and the Fable zone on Tung Tau Tsuen Road for Claude Fable. Any enabled model can refine all other eligible objects, including the alley and the rest of the road. The first eligible helper claims the object. The next board refresh updates waiting offers and their instructions without reassigning work in progress.
- Nobody is on it: it had no new picture for an hour, its last task is settled, its note does not say it is being worked on, given to a rented machine or paused, and no project agent holds it.

The task tells the helper where the object is, which code draws it, its score and what the checker found, and the rules: scene code only, no closed place, no private photos. It asks nothing special of the helper's computer: the AI reads and changes files and runs no commands. There is no limit on how many offers wait.

**No pass mark.** The first independent check sets the best. Keep it until a higher check resets the count.
Three consecutive ties or losses finish the object. Missing evidence and maker estimates do not count.
Choose 3 to 10 on Your contributions. The signed-in site admin controls the project minimum including Vast.
Other contributors can request more checks for objects they work on. The highest applicable setting wins.
The next board refresh uses the new setting. Apply the 2026-12-29-refine migration before deploying.
New board claims need checked NN and score NN on separate lines. Both scores are stored from 0 to 100 in D1
on submission, even for a discarded result. GET tries exports accepted attempts to the scene records.

**After the owner's review.** A try the owner sent back on the review page (`tools/rented-agents/review.py`) has a note that starts "Sent back by the owner:", and the next task for that object carries it. The stored patch of a try is removed once its commit is on main (`POST merged` with `commit`).

**Lost connection.** A disconnected helper keeps its task for one hour. After that, the next claim can return it
to the queue and assign it to another helper. If the old helper reconnects after reassignment, it stops its agent.
Handing back a task deliberately makes it available right away. Tokens are credited for a submitted result.

**Priority.** Every task has a priority and the highest is handed out first. The order is a setting of the service, so it changes without a release: `GET priorities` shows the rules and `PUT priorities` with `{ "rules": [{ "words": "PATTERN", "priority": 0 to 9 }] }` sets them (owner key). Each pattern is looked for in "PLACE | TITLE" without regard to case, the first rule that matches decides, and the next board from the TX2 (every ten minutes) puts every waiting task right. The rules in the code apply until the owner sets others (owner, 2026-12-25): the alley's walls, windows and facades 4, the rest of the alley 3, Mei's building 2, the road 1, everything else 0. The merge tool takes the alley's patches first too. `owner.py task` takes `priority` 0 to 9 for a task added by hand.

**References.** The helper's task lists the reference names. In **This object so far**, contributors see the reference photos that are available to them. For a recorded cutout, the panel shows the parent photo with the cutout outlined. The original and revisions appear below with their recorded scores. When nothing is on record it says so and asks the helper to name what it worked from. The open wall and room tasks of Mei's building in the scene records are offered the same way: `board.py` sends them with the board. An offer nobody holds is withdrawn when the project finishes the object first.

So that a helper and a project agent never take the same object:

- `PUT /api/contribute/work/held` with `{"keys": [...], "hours": 12}` and the owner key names the objects the project's own agents hold. Helpers are not offered them until the hours run out. Add `"from": "NAME"` to keep a list of your own beside those of other sessions, and send your full list each time.
- `GET /api/contribute/work/taken` with the owner key lists the objects helpers hold or have sent work for. Leave those alone.

A helper's scene work is not pushed by itself. `review.py` refuses a patch that touches a closed place, and holds the rest with a note of what the rules found, because the project builds, pictures and scores scene code before it goes into the game.

### The work board

The TX2 keeps the private review board. [board.py](../tools/contribute/board.py) reads it there and sends the list and the small pictures to the service, which shows them to signed-in people only.

- The scored strip shows game renders, with the original first. Reference photos appear in their own strip. A recorded cutout uses its parent photo and normalized box from the scene database. Photos marked private are withheld. A score supplied later updates the caption for the same image.
- Deploy the contribution Worker before updating the copy of `board.py` on the TX2. The next board publish sends the reference photos and links them to their objects.
- `python3 board.py --dry` sends nothing and prints how many pictures would be shown and how many are left out.
- A picture that may no longer be shown is taken off the website on the next run.
- It uses the key in `~/kowloon-offsite/key`, the same one as the off-site copies. To run it every ten minutes, copy board.py to `~/kowloon-offsite/` and add this line with `crontab -e`:

      */10 * * * * flock -n $HOME/kowloon-offsite/board-lock python3 $HOME/kowloon-offsite/board.py >> $HOME/kowloon-offsite/board-log.txt 2>&1

  The lock stops a second run from starting while a long first run is still sending pictures.

Run these from the repository. The key is read from `CONTRIBUTE_ADMIN_KEY`, or
from `.local/contribute-admin-key.txt` in the main checkout.

| Job | Command |
| --- | --- |
| Queue an agent task | `python tools/contribute/owner.py task "Title" --brief "What to do"` |
| Queue a task with minimums | add `--kind rendering --cores 4 --ram 32 --vram 12 --disk 50 --programs blender` (sizes in GiB) |
| Say what kind a task is | add `--kind rendering` (or characters, narration, reports, map; left out, it is other) |
| See the queue | `python tools/contribute/owner.py tasks` |
| See what waits | `python tools/contribute/owner.py pending` |
| See reports that need you | `python tools/contribute/owner.py feedback` |
| See own pictures that wait | `python tools/contribute/owner.py pictures`, then `get FILE` to look at one |
| Pass or refuse an own picture | `python tools/contribute/owner.py picture USERNAME yes` or `no` |
| Commit a patch on its own branch | `python tools/contribute/owner.py apply ID` |
| Tokens sent on one UTC day | `python tools/contribute/owner.py daily 2026-12-23` |
| Download a photo or patch | `python tools/contribute/owner.py get FILE` |
| Accept or reject | `python tools/contribute/owner.py accept ID` or `reject ID` |
| Record a gift | `python tools/contribute/owner.py gift "Name" 25` |
| Hide a chat message | `python tools/contribute/owner.py hide MESSAGE_ID` |
| Say how many agents a session runs | `python tools/contribute/owner.py working 3 --source b1-floor` |
| Say what one worker is doing | `python tools/contribute/owner.py working 1 --source vast-67472961-2 --doing "the clinic couch at Building 1"` |
| Say that it finished | the same command with `--done` |
| Block or unblock a person | `python tools/contribute/owner.py block "Name"` |

**Rented machines.** `GET /api/contribute/fleet` is public and returns the list that `PUT /api/contribute/fleet` (owner key) last stored: each rented machine, its graphics cards, the Claude sessions on it and its latest notes. `tools/rented-agents/dashboard.py` sends it once a minute and updates the local dashboard.

**Who is working on what.** `GET /api/contribute/working` is public. Cloudflare keeps one shared answer for a minute, so the database is read about once a minute however many open games ask. Each ask still counts as one Worker request. It returns the number of agents at work and up to twenty reports from the last day. Each report has the source, what it is doing, whether that is done, and the time. Reports come from three places: the `working` command above, tasks a contributor's script holds, and tasks it sent. A contributor's report carries their nickname, their picture as `pic`, and the step their computer is on. The game shows them as speech bubbles in the upper left corner and the contributor page lists them, with the name and robot portrait for each rental, such as "(vast-astra-kr) Elephangaroo". A count lapses five minutes after its last report. Use one source name per worker when you want each to say what it does.

Treat every upload and patch as untrusted. Check a photo's rights and source
before copying it into References. Read a patch, put it on a branch with
`owner.py apply`, and run the usual checks before merging. A private photo is never
served to the public, even after it is accepted.

**Research citations.** Credit each reviewed research contribution in the
[public reference archive](https://kowloon.joncastillo.dev/development_log#developer-notes/2026-12-17).
Use the owner's or photographer's supplied credit by default for shared work.
Respect a requested alias or anonymous credit. Keep the submitter's login,
private upload links and personal contact details out of public records.
For private material use an anonymous acknowledgment with no identifying
details. A citation does not grant permission to share a photo or model a face.

Add a unique permanent `id`, reviewed title, credit and note to `project/progress/reading.json`.
Include a public `source` link only when available. Record the citation and
contribution ID together privately. Check the citation in the reference
archive and search for it by title before closing the review.

**Shared photos.** The owner reviews each photo. Check rights, the supplied
credit, the place and the description before accepting. Acceptance makes a
shared description and place public on the profile. It never publishes
the original. Never include contact details in credits or descriptions.

- A photo marked `private=0` can have a reviewed copy for contributors.
  This includes old submissions without a sharing category.
- Only a photo marked `private=0` and `category=public-photo` permits an
  archive copy. The form sends `public_copy=1` only for an explicit request.
  Confirm permission and remove metadata. Cover or blur every face, inspect
  the copy, and publish it separately with the supplied credit in the archive.
  Keep the upload path and the review record private.
- `anonymize=0` never grants permission to publish a photo or show a face.

**Archive comments.** Anyone can read the latest 50 approved comments on
each published reference. A signed-in reader can send up to 800 characters.
Review `kind=comment` in `owner.py pending` and check the reference named by
`target`. Reject names, contact details and material unsuitable for publication.
Acceptance makes only the text and date public in the archive. Comments stay
out of the automatic correction queue. Keep each public reference ID stable
when changing the caption or source so its comments stay with it.

**Keep private.** This is checked by default. Use such a photo only to build scenes. Do not show it or a copy of it, and do not name or describe it
in a report or an update.

**Do not recreate people.** The photo form checks this box by default. Clearing it allows the team to try
to recreate someone as a character. `owner.py pending` shows `"anonymize": 0` when permission was given.
When it shows `"anonymize": 1`:

- Do not build, paint or generate a character, face or portrait that resembles a person in it. Use it for the place, objects, clothing and light only.
- Do not pass it to an image or 3D model as a face or identity reference.

## Boards, medals, coins and chat

The [public contribution demo](../progress/contributions.html#contribution-demo) needs no account.
It ties together a sample ranking, three generations of one object and a target-mode card.
The names, credits and scores are examples. The images are matched studio renders of Mei's bunk
before the net (`d12f4dc4a`), at its introduction (`9d379a38f`) and in a later build (`8123c5ce8`).
The room image uses the same later build. The demo never writes to the live rankings or object credits.

The [contributor leaderboard](https://kowloon.joncastillo.dev/#leaderboard) ranks people and project
helpers separately. Select a display name to open its public card. Each accepted contribution counts
toward the totals. A private photo and its description stay private.

- **Boards.** The page ranks AI tokens shared, tasks completed, or photos and reports. Choose today, this week, this month, this year or all time. Weeks are ISO weeks in UTC. `GET board` accepts `audience=people` or `audience=helpers` before taking the top 50. Omitting it keeps the combined results.
- **Medals.** Gold, silver and bronze go to the top three of each board.
- **Badges.** Lifetime giving earns Bronze, Silver, Gold, then Jade: at 1, 10, 100 and 1,000 million tokens, or at 10, 50, 250 and 1,000 US dollars.
- **Coins.** Accepted help earns coins at the rates in the first table. The rates and prices are in [shop.js](../tools/contribute/shop.js).
- **Shop.** Coins buy an emblem shown beside the name, and a hat, a top and something to hold for the avatar. The drawings are in [avatar.js](../progress/avatar.js).
- **Chat.** Joined contributors talk in the side panel, in three rooms: Welcome, Help and Anything (`GET chat?channel=`, `POST chat` with `channel`). The service greets a new person in the Welcome room by itself, the first time they arrive signed in. Messages show at once, so hide spam and block the sender with the commands above.

## Giving money

No card details pass through the site. The page lists the owner's payment
methods, and the owner records each gift by hand after the money arrives.

Set the methods in `wrangler.jsonc` under `CONTRIBUTE_GIVE`, then release:

    "CONTRIBUTE_GIVE": { "currency": "USD", "amounts": [1, 5, 10, 25, 50, 100], "methods": [
      { "label": "PayPal", "url": "https://paypal.me/NAME/{amount}USD" },
      { "label": "Card", "url": "https://buy.stripe.com/LINK" },
      { "label": "Bitcoin", "address": "ADDRESS" },
      { "label": "PayID", "address": "ADDRESS", "note": "Australian banks" }
    ] }

A method with a `url` becomes a button. `{amount}` is filled in as dollars and `{cents}` as cents. The page also has a box for any other amount. A method
with an `address` shows the address and a Copy button. With no methods the
giving plate stays greyed out and cannot be pressed. Buttons that do not work yet are greyed out, never explained with a note.
Sign in with Google is greyed out the same way until its secrets are set.

## Set it up again from scratch

Do this only when the Cloudflare account is new or the storage was deleted.

1. Create the storage.

       npx wrangler d1 create kowloon-contributors
       npx wrangler r2 bucket create kowloon-contributions

2. Put the new database ID in `wrangler.jsonc` under `d1_databases`. The bindings must be named `DB` and `FILES`.
   `ACCOUNTS` points at the existing `shared-accounts` database, which the shared-accounts project owns. Do not create or change its tables from here.
3. Create the tables. The command is safe to run again.

       npx wrangler d1 execute kowloon-contributors --remote --file tools/contribute/schema.sql

   It does not add a new column to a table that already exists. For that, run
   `alter table NAME add column ...` with the column as written in schema.sql.

4. Choose an owner key, save it in `.local/contribute-admin-key.txt` in the main checkout, and give it to the Worker.

       npx wrangler secret put CONTRIBUTE_ADMIN_KEY

5. Release the site as in [releases.md](releases.md).
6. Check: `python tools/contribute/owner.py pending` prints nothing, and the page shows empty boards.

To try it on this computer instead, add `--local` in place of `--remote`, run
`npx wrangler d1 execute shared-accounts --local --file tools/contribute/shared-accounts.sql`,
then `npx wrangler dev --local --var CONTRIBUTE_ADMIN_KEY:localkey` and set
`CONTRIBUTE_URL` to the address it prints. Test changes to the service with
`node --test tools/contribute/api.test.mjs`.

## Limits

- Twelve sign-in or new-account tries per address in ten minutes. Forty submissions per person per day.
- Four chat messages a minute and one hundred a day per person.
- Images are JPEG, PNG or WebP up to 8 MB. A patch is up to 20 MB. An own picture is up to 512 KB, six a day.
- Thirty nickname, picture or colour changes per person per day.
- Three hundred bad-picture marks per person per day. A small picture on the work board is a JPEG under 200 KB.
- Boards and people's pages cache for a minute. The answer about who is working is shared by everyone for a minute.

## To do

- [ ] Add payment methods to `CONTRIBUTE_GIVE`.
- [ ] Give the Worker the Google client ID and secret, and add the redirect address to the Google client.
- [ ] Add a captcha to making an account before inviting many people.
- [ ] Move to the Workers paid plan when daily requests near the free limit.
- [ ] Let a person raise the tries before a picture is kept, once contributors' helpers make pictures.
- [ ] Feed bad-picture marks back to the checker of that object.
- [ ] GPU help: check the computer, install ComfyUI headless and hand out model jobs.
- [ ] Let people without write access push to a fork and open a pull request from the script.

## While a helper works

The helper card on Your contributions has the running time, the tokens given and the allowance dials in its top row (the hammer that shows a helper at work is the one in the page header), and below that every version made so far of the object in hand, the oldest first, each with its score (the pictures of the work board). On Windows the Connect step shows the key alone: the starter (kowloon-helper.bat) fetches the helper and asks for it, so nobody types a command. The film how-to-help.html shows the same steps and ends with one real object in three versions; its voice is set in tools/voices/film.py.

The page has four tabs. Your helper shows the helper and its computer. Stats shows AI token totals and daily figures.
Your contributions lists what the person sent and opens directly at `#contributions`. Tasks shows the picked and
waiting tasks and what is being worked on. The Your helper card stays visible on both the Helper and Tasks tabs.
Pause holds the run open so it can resume. Stop ends the current helper run.
If it has unfinished work, the card asks for confirmation and returns the task
to the queue without crediting tokens. The timer disappears when Stop is
requested. The card shows Stopped once the helper checks in and exits.

## AI usage limits

The helper reads Claude Code's `/usage` page (it costs no tokens) before each task and when a task fails.

- 5-hour limit, reset within one hour: wait, try again 2 minutes after the reset, and resume the same session.
- 5-hour limit, reset later: hand the task back and stop.
- Weekly limit with "Use beyond weekly limits" ticked: wait, then resume. Unticked: hand the task back and stop.
- A rented machine that stops for a limit wipes its keys and destroys itself.

Add the columns once with `migrations/2026-12-27-ai-limits.sql`. Rented machines follow the box of the account marked
`owner` (`update contributors set owner=1 where name='...'`, set once by hand).

### Former residents without an account

`/progress/lived-there.html` lets a former resident speak for up to five
minutes, write, add up to five photos, or mark what is wrong in our pictures,
in Cantonese or English. It needs no account. Place, years, name, contact and
the two permissions (quote my words, show my photos) are optional. The main
page links to it with the first button, in both languages, and again under
Share a memory. The end of the opening film links to it too.

- The words are in `progress/lived-there-words.json`, the steps in
  `progress/lived-there.js` and the microphone in `progress/recorder.js`. The
  `progress/resident-*.js` files each hold one part: photos, pictures, the
  saved draft, the person check and sending.
- Typed words are saved on the visitor's own device until they are sent or
  cleared, so a reload keeps them. Recordings and photos are not saved.
- Photos are drawn again as JPEG before sending. That removes their hidden
  details, such as the location.
- The pictures are listed in `progress/resident-scenes.json`. Each `start`
  opens the same place in the game with `/play?area=lane&start=NAME`. Set
  `guess` when we made up part of the view.
- `tools/contribute/memories.js` keeps each memory in the `memories` table and
  its files under `memories/` in the private file store. Only the owner key
  can list or open them.
- After sending, the page offers to delete the memory for good.
- Read them with `python tools/contribute/owner.py memories`. Silent, very
  short, repeated and mass-sent ones are listed last as probably junk. The
  command deletes only local copies of memories that their senders removed.
  Remove one on request with `owner.py memory-remove ID`.
- Treat a memory as a claim to check against photographs, then record the
  result with `owner.py memory-trust ID supported --note "WHY"`. Let only
  supported memories change what a photo or plan shows. A plausible one may
  fill a part we made up, labelled "from a resident's memory".
- Quote or show one only when the list says so. Keep names, contacts and
  files out of Git.
- To add the person check, set `TURNSTILE_SITE_KEY` in `wrangler.site.jsonc`
  and the secret `TURNSTILE_SECRET`. A failed check is noted, and the memory
  is still kept.
- Before a release, apply the new `memor*` files in `tools/contribute/migrations/`.
- Check the built page with `node tools/website/check-lived-there.mjs`, and the
  list with `python tools/contribute/test_resident_memories.py`.

### Resident recollections

The welcome page offers "Did you live in Kowloon?" for scenes, products and
equipment. A signed-in resident can create a draft with P-H3-Image, describe
corrections, and submit the chosen version. Drafts stay with that account and
the owner worker. The chosen illustration and its description are registered
for cutout review after the resident consents. Additional views, such as
inside a doorway or from the opposite side, share the same evidence source.

The intake worker records the illustration as a resident recollection, with
an evidence weight of 0.35 against 1.0 for a historical photo. Its cutouts
inherit that guidance. Use resident-confirmed details as supporting evidence.
Use historical photographs when the two disagree. The illustration does not
count toward the historical photo requirement.

Before making the welcome flow available, apply
`tools/contribute/migrations/2026-12-29-resident-recollections.sql` and
`tools/contribute/migrations/2026-12-29-recollection-worker.sql` to the
contributor D1 database. Deploy the website worker and run this from the repo
root with the owner API key and scene login already configured.

    python project/tools/contribute/recollection_worker.py --scene SCENE_ID

Use the existing scene ID. The worker uses the local P-H3-Image ComfyUI setup
at port 8188 or the address in KOWLOON_COMFY_URL. When the worker is offline,
visitors can still send written memories. The existing cutouts workflow
discovers submitted illustrations after import. Use --once to process one pass.
