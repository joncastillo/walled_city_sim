# Outside contributors

The project is crowdsourced: anyone can help through the
[contributor page](https://kowloon.joncastillo.dev/progress/contribute.html).
Nothing counts or appears until the owner accepts it. Chat is the one exception.

| Way to help | What the person does | What they earn |
| --- | --- | --- |
| Lend AI tokens | Runs one script. Their own Claude Code or Codex does a task | 1 coin per 10,000 tokens |
| Share photographs | Uploads a photo with a description. May mark it private | 50 coins |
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
    files[(R2: photos and patches)]
  end
  owner[Owner: owner.py]
  script --> worker
  page --> worker
  game --> worker
  worker --> db
  worker --> files
  owner --> worker
```

- The service is [api.js](../tools-project/contribute/api.js), inside the same Worker that serves the site.
- Records live in a D1 database. Photos and patches live in an R2 bucket. Tables are in [schema.sql](../tools-project/contribute/schema.sql).
- Contributors never get a password. Joining returns one long token, kept in their browser or by the script.
- The owner uses [owner.py](../tools-project/contribute/owner.py) with a secret key.

## Lending an agent

The agent runs on the contributor's computer under their own login. The project
never sees their keys. No admin rights, no installer and no open ports.

```mermaid
sequenceDiagram
  participant C as contribute.py
  participant S as Service
  participant A as Claude Code or Codex
  participant O as Owner
  C->>S: join (first run): name and weekly token cap
  C->>S: claim a task
  S-->>C: title and brief
  Note over C: The person reads the task and says yes
  C->>A: do the task in a private copy of the repository
  A-->>C: summary and tokens used
  C->>S: submit the changes as a patch
  O->>S: read the patch, then accept or reject
  S-->>C: accepted work shows on the boards and earns coins
```

- The script is [contribute.py](../public/contribute.py), served at `/contribute.py`. It needs Python, git, and Claude Code or Codex.
- The private copy holds text and code only (about 18 MB). Pictures, models and sound are left out.
- Claude runs in restricted mode: it can read and edit files in that folder and cannot run commands. Codex runs in its workspace sandbox.
- The weekly cap is checked before each task. One task can go past it.
- Token counts come from the tool's own report: input plus output, without cached reads.
- A claimed task returns to the queue after six hours, or at once when the agent changes nothing.

## Review

```mermaid
stateDiagram-v2
  [*] --> pending: photo, report or agent work arrives
  pending --> accepted: owner accepts
  pending --> rejected: owner rejects
  accepted --> [*]: counts on the boards and earns coins
  rejected --> [*]: an agent task goes back to the queue
```

Run these from the repository. The key is read from `CONTRIBUTE_ADMIN_KEY`, or
from `.local/contribute-admin-key.txt` in the main checkout.

| Job | Command |
| --- | --- |
| Queue an agent task | `python tools-project/contribute/owner.py task "Title" --brief "What to do"` |
| See what waits | `python tools-project/contribute/owner.py pending` |
| Download a photo or patch | `python tools-project/contribute/owner.py get FILE` |
| Accept or reject | `python tools-project/contribute/owner.py accept ID` or `reject ID` |
| Record a gift | `python tools-project/contribute/owner.py gift "Name" 25` |
| Hide a chat message | `python tools-project/contribute/owner.py hide MESSAGE_ID` |
| Block or unblock a person | `python tools-project/contribute/owner.py block "Name"` |

Treat every upload and patch as untrusted. Check a photo's rights and source
before copying it into References. Read a patch, apply it on a branch with
`git apply`, and run the usual checks before merging. A private photo is never
served to the public, even after it is accepted.

## Boards, medals, coins and chat

- **Boards.** Tokens, money, and photos with reports. Each can show today, this week, this month, this year or all time. Weeks are ISO weeks in UTC.
- **Medals.** Gold, silver and bronze go to the top three of each board.
- **Badges.** Lifetime giving earns Bronze, Silver, Gold, then Jade: at 1, 10, 100 and 1,000 million tokens, or at 10, 50, 250 and 1,000 US dollars.
- **Coins.** Accepted help earns coins at the rates in the first table. The rates and prices are in [shop.js](../tools-project/contribute/shop.js).
- **Shop.** Coins buy an emblem shown beside the name, and a hat, a top and something to hold for the avatar. The drawings are in [avatar.js](../progress/avatar.js).
- **Chat.** Joined contributors talk on the page. Messages show at once, so hide spam and block the sender with the commands above.

## Giving money

No card details pass through the site. The page lists the owner's payment
methods, and the owner records each gift by hand after the money arrives.

Set the methods in `wrangler.jsonc` under `CONTRIBUTE_GIVE`, then release:

    "CONTRIBUTE_GIVE": { "currency": "USD", "amounts": [5, 10, 25, 50, 100], "methods": [
      { "label": "PayPal", "url": "https://paypal.me/NAME/{amount}USD" },
      { "label": "Card", "url": "https://buy.stripe.com/LINK" },
      { "label": "Bitcoin", "address": "ADDRESS" },
      { "label": "PayID", "address": "ADDRESS", "note": "Australian banks" }
    ] }

A method with a `url` becomes a button and `{amount}` is filled in. A method
with an `address` shows the address and a Copy button. With no methods the
page says giving opens soon.

## Set it up again from scratch

Do this only when the Cloudflare account is new or the storage was deleted.

1. Create the storage.

       npx wrangler d1 create kowloon-contributors
       npx wrangler r2 bucket create kowloon-contributions

2. Put the new database ID in `wrangler.jsonc` under `d1_databases`. The bindings must be named `DB` and `FILES`.
3. Create the tables. The command is safe to run again.

       npx wrangler d1 execute kowloon-contributors --remote --file tools-project/contribute/schema.sql

4. Choose an owner key, save it in `.local/contribute-admin-key.txt` in the main checkout, and give it to the Worker.

       npx wrangler secret put CONTRIBUTE_ADMIN_KEY

5. Release the site as in [releases.md](releases.md).
6. Check: `python tools-project/contribute/owner.py pending` prints nothing, and the page shows empty boards.

To try it on this computer instead, add `--local` in place of `--remote`, run
`npx wrangler dev --local --var CONTRIBUTE_ADMIN_KEY:localkey` and set
`CONTRIBUTE_URL` to the address it prints. Test changes to the service with
`node --test tools-project/contribute/api.test.mjs`.

## Limits

- Twenty new accounts per address per day. Forty submissions per person per day.
- Four chat messages a minute and one hundred a day per person.
- Images are JPEG, PNG or WebP up to 8 MB. A patch is up to 20 MB.
- Boards and people's pages cache for a minute.

## To do

- [ ] Read the Anthropic and OpenAI terms on lending subscription usage.
- [ ] Add payment methods to `CONTRIBUTE_GIVE`.
- [ ] Add a captcha to joining before inviting many people.
- [ ] Move to the Workers paid plan when daily requests near the free limit.
- [ ] Offer a percent cap where the tool reports a weekly percentage.
- [ ] GPU help: check the computer, install ComfyUI headless and hand out model jobs.
- [ ] Run one Codex task end to end. Only its output format was checked.
