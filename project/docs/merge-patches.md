# Merge the helpers' patches

How to start the review page, accept patches and put them on main. Written
for the owner on 2026-12-26.

## What you need to know first

- Each completed task can send a private Git patch to Cloudflare R2. The
  contribution record refers to the uploaded patch. The merge tool reads
  it from the service and applies accepted changes to the source files.
- Two programs work together on this PC:
  - **The page** shows the patches and takes your clicks. It only asks.
  - **The loop** does the work: it merges, runs every check and pushes to
    main. Without the loop, no button on the page does anything.
- Both read and write the merge data in `.local\fable-fleet` of the
  folder they run in. This data is not in Git, because it holds keys.
  `git pull` does not bring it.
- The loop pulls `main` before each round in its own worktree at
  `.local\contributor-merge`. It pushes the commit it validated. If
  `main` advances during the checks, the next round pulls and checks again.

## Where to run it

In the folder that holds the merge data. Since 2026-12-26 that is the main
folder:

    D:\dev\projects\walled_city_sim

A spare copy from 2026-12-26 is in `D:\backup\fable-fleet-merge-data`.
To use another folder, copy the whole `fable-fleet` folder into its
`.local` first. Never commit it.

Open the rental controls, machine list and merge review directly on the PC
running the local server.

## Start

Start the local Admin page from the repository root with the merge data.

    npm run admin

Open the address printed in the terminal and check the folder and branch at the top.
Admin tries http://127.0.0.1:8790/ first. If that port is busy it uses a free one.
Choose the tool server port and press
**Start tool server**. Merge review, Vast fleet and Rented machines share that
server. To require a specific Admin port, run `npm run admin '--' --port 8792`.

The **Build and deploy** card runs the existing browser, scenery, website dry run or
Unreal build scripts for this checkout. It shows the current job and the end
of its log. Build logs are under `.local/admin-builds/`. The website option
packages and checks the site.

The current job shows elapsed time, estimated local finish time and one
bar per major step. Admin reads the log for step changes and counts rooms
and uploaded files when available. Other percentages use estimated durations.
The full release separates lighting, the browser build and each scenery tier,
so the number of bars differs from the command count in the log. Refreshing
the page keeps progress while the same Admin server is running. Only a
successful exit completes the job.

Choose one **Target** for the four actions. Start Admin on clean main to
publish. Check the command, commit and destination before confirming.

- **Build** prepares the selected target locally. Client-only and website
  builds run the release checks without publishing.
- **Deploy** requires a completed **Browser game and scenery packs** build
  for the current commit. It verifies and uploads the files without rebuilding.
- **Build & Deploy** builds and publishes the game, client or website.
  Client-only releases reuse live packs and reject scenery changes.
- **Cancel** asks before stopping the running job and its child processes.
  A cancelled job may leave incomplete files. Published changes stay live.

The **Mode** dropdown applies to the browser stages of **Build** and
**Build & Deploy**. **Resume** is the default. It checks the clean commit,
build settings and output hashes before reusing the browser build or a
completed Phone, Mid or Ultra pack. The current pack starts over after an
interruption and can reuse cached pieces. Checkpoints survive an Admin restart
in the same checkout. A dirty checkout or missing checkpoint needs a rebuild.
**Clean** replaces the browser output and reruns selected exports without
the compressed piece cache. **Deploy** only checks and uploads existing files.

Game releases can push the confirmed commit to main. Watch the log in the
card. See [releases](releases.md) for prerequisites and verification.

For the same tools from a terminal:

    npm run admin '--' --list-builds
    npm run admin '--' --build browser
    npm run admin '--' --start-tools 8791

The build list shows the platform targets supported on this computer. Admin
and its terminal build command share a per-checkout lock. Wait for a build
started directly with npm before starting another build in that checkout.

To start the controller directly, run:

    python project\tools\rented-agents\merge_page.py

That is enough. When you press **Check and merge approved patches** and no loop runs, the
page starts the loop itself, in the background. Started this way the loop
merges only what you accepted, and its lines go to
`.local\fable-fleet\push.log`.

To watch the loop work, start it yourself in a second window before you
press the button:

    python -X utf8 project\tools\rented-agents\push_loop.py 30

It prints one line when it starts, then stays quiet until a round runs.
The number is the minutes between automatic rounds. Never run two loops in
one folder.

## Review and merge

1. Open http://127.0.0.1:8791
2. Conflicted patches come first, then pending review, then accepted patches.
   Each card shows the helper's words and scores and what the patch changes.
   The page shows pictures on record and before or result screenshots when
   they are available.
3. Press **Accept**, or **Send back** with a reason. Send back tells the
   service at once and offers the object to a helper again.
4. Press **Check and merge approved patches**.
   The loop applies approved patches in a separate checkout and publishes only after
   all checks pass. A failed manual round keeps the staged work and its approvals.
   Each patch keeps its own commit with the contributor's nickname and submission time.
   **Bulk review actions** contains the separate **Send all conflicted back** action.
   Use it only to close those submissions and reopen their tasks.
5. Watch the loop window or scroll through the page's Merge status. Within 20 seconds a
   round prints, in this order:
   - `main ready ...`: the pulled commit
   - `contributors ...`: which patches went in, which were left and why
   - `step: tsc`, `step: modules`, `step: seams`, `step: build`
   - `PUSHED` and the commit, or `NOT PUSHED` and the check that failed
6. A round takes about 20 minutes. The seam step is the long quiet one,
   about 11 minutes, because it loads the whole game.

The same lines go to `.local\fable-fleet\push.log`.

If the scene check runs out of startup time, the page offers **Retry checks**.
The retry uses the same review decisions and starts from the latest main.
The worker allows up to 15 minutes for the test browser to start the game.
**Open check output** shows the full error when a check reports a real failure.

## Rules while a round runs

- The loop switches Git hooks off for its own commits, so merging on
  branch main does not start a release with every patch.
- Do not bake, build, release or use Git by hand in that folder. The loop
  merges, takes failed rounds back and pushes by itself.
- Do not start a second loop in the same folder.
- Close the game and other heavy programs: the seam step needs the
  graphics card and several GB of memory.

## Merge without reviewing

The file `.local\fable-fleet\merge-mode.json` decides this. The
"Automatic" switch on http://127.0.0.1:8791/machines changes the same file.

- `{"auto": false}`: the loop merges only what you accepted. This is the
  setting since 2026-12-26.
- `{"auto": true}`: at each automatic round the loop merges up to 16
  waiting patches of the owner's own machines, checks them and pushes. No
  one looks at them first.

## After merging

Merging puts the work on main. Visitors see it only after a release. See
[releases](releases.md#everything-in-one-line). Stop the loop first, or
wait until it is quiet: the bake and the release use the same folder.

## The machines page

http://127.0.0.1:8791/machines lists the rented machines and what each
holds, with **Cancel task and stop** for one machine. It merges nothing.

## The old page is gone

Until 2026-12-26 the first page had **Fetch from workers** and **Merge and
push**. They reached each rented machine and merged its whole branch, which
was the only way before patches. Every machine is a helper now and sends
each finished task to the TX2 as a patch, so the page and that step of the
loop were removed. To save unfinished work from one machine by hand there
is still `python tools\rented-agents\pull.py ID`.

## When something looks wrong

| What you see | Cause | What to do |
| --- | --- | --- |
| A button seems to do nothing | The loop refused the round | Read the last lines of `.local\fable-fleet\push.log` |
| `This checkout has changes of its own. Commit them first.` | The folder has edits that are not committed, for example new light maps after a bake | Stop the loop, run `git status`, commit or put back what it lists, start the loop, press Merge accepted again |
| The loop prints `started` and nothing more | Nothing was asked and automatic is off | Accept patches and press Merge accepted |
| `The merge data is missing` | Wrong folder: it has no merge data | Run it in the folder named above |
| The page says the address is in use | The page runs already | Use the browser tab |
| `NOT PUSHED, seams fails` | A patch makes two faces overlap | Nothing: the loop takes the round back, halves the batch and tries again until the faulty patch is alone and dropped |
| `NOT PUSHED` for another check | The whole output is in `.local\fable-fleet\push-fail.txt` | Fix or send the patch back, then press Merge accepted again |
| You pressed a wrong merge button | A request waits in `merge-requests.json` | Stop the loop, replace the file's contents with `[]`, start the loop |
| A patch is marked merged but is not on main | A round was cut off | `python project\tools\contribute\merge_patches.py --again ID` |

## Stop

Press Ctrl+C in each window. A loop the page started has no window: end
it in Task Manager, or leave it, since it only acts on a button. A round that is cut off pushes nothing.

## Rented fleet page

With `merge_page.py` running, choose **Fleet** on the local review page or open
http://127.0.0.1:8791/fleet. The controls stay above the scrolling list. Each machine
shows its status and a next action. Open its three-dot button for details, logs and
individual controls. **More fleet actions** includes the commands that can end work.

**Rent machines** adds to the current count. Check the quantity, new fleet total and hourly
price limit, then confirm once. The receipt shows progress. **Activity** keeps the latest
requests across page reloads while this controller runs. If a request loses its connection,
check Activity and the machine list before trying again. The list updates as each machine
answers. A provider error leaves the last list visible with a warning.

For GPT Astra, choose it under **Settings**, then save. Rent a machine or use an existing
one. Wait for **Needs sign-in** and choose **Sign in** on the machine.

1. Choose **Get sign-in code**. Fleet starts Codex over SSH on the selected rental.
2. Choose **Copy code and open ChatGPT**. Check that the address is
   [auth.openai.com/codex/device](https://auth.openai.com/codex/device).
   Paste the code and approve only the sign-in you just started.
3. Keep the Fleet dialog open until it confirms sign-in. Closing it while waiting
   cancels the connection. Fleet gives you ten minutes to approve the request.
4. With **Start work automatically after I sign in** checked, watch for **Working**.
   If you opted out, choose **Start helper** when you are ready.

For a sign-in file, open **Need another way to sign in?**. Choose your operating system,
then **Download sign-in file**. Run it on the fleet computer with the same SSH account.
Open the Windows `.cmd` file or type `sh` and a space in Terminal on macOS or Linux,
drag the `.sh` file into the window and press Return. Keep the window open until done.
If device sign-in is disabled, choose **Browser over SSH** before downloading. This uses
[SSH forwarding on port 1455](https://developers.openai.com/codex/auth/#fallback-forward-the-localhost-callback-over-ssh).
Delete the file when done. A replacement rental needs its own sign-in.

Automatic starts requested at rental time or by download wait up to 15 minutes for approval.
The idle limit may end the rental sooner. If the wait expires, choose **Start helper** once
the machine shows that it is signed in.

To withdraw a pending start, open the machine's three-dot button, then **Cancel automatic start**.
Automatic recovery in Settings is a separate choice and works only while the controller runs.
For terminal use, `manage.py rent N --after-login` and `manage.py start ID --after-login` request
the same wait. Without the flag, an unsigned rental stays idle after setup.

Only use a rental you trust. The launcher contains the rental's SSH address and the command
to run there. The SSH key stays on the fleet computer. The login link and code stay out of
the fleet activity log. For a terminal in the checkout, the device-code command is still
`python project/tools/rented-agents/manage.py codex-login ID`.

Each rental stores its own Codex login. It uses the ChatGPT account you approved for that rental.
No OpenAI API key is needed. Automatic replacement is off for Astra because a new rental needs
another sign-in. The idle timer still applies. Destroying a reachable rental wipes its local login.
That cleanup does not revoke the ChatGPT session on OpenAI's side.

**Weekly Codex reserve.** The project's trusted Vast helpers share the owner's
Codex allowance. When any of them reports 7% or less left for the week, the
[contributor service](../tools/contribute/api.js) declines new Codex tasks
across the fleet until that weekly window resets. Work in hand can finish, so
the final percentage may be lower. Five-hour limits, Claude usage and personal
contributor accounts do not trigger this rule.

**Weekly reserve** in Fleet means the helper has stopped taking new work.
The rental still runs. Once work is complete, **Stop** in the Vast console
suspends compute and preserves the disk. Fleet shows **Stopped** and excludes
that machine from the active hourly rate. [Vast still charges for storage](https://docs.vast.ai/guides/instances/manage-instances).
The local **Stop helper** control only ends the helper process. The idle
cleanup policy can then wipe and destroy the rental.

Kwong Wing patches from Astra's Building 2 board tasks go through **Check and merge approved patches** after you
review them. The patch must stay inside the Kwong Wing folder. Reviewed patches that the previous
blanket rule blocked are eligible on the next merge.
