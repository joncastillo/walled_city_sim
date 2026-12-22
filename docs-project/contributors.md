# Outside contributors

Anyone can help through the [contributor page](../progress/contribute.html)
at `/progress/contribute.html` on the public site. Nothing counts or
appears until the owner accepts it.

| Way | What the person sends |
| --- | --- |
| Agent tokens | Their own Claude Code or Codex does one task and opens a pull request |
| Reference photo | An image, what it shows and where it came from |
| Place note | What should change, and whether they lived there, visited or researched it |
| Server money | A gift through the owner's payment link. The owner records it |

The service is [api.js](../tools-project/contribute/api.js) inside the site
Worker. Records use the tables in [schema.sql](../tools-project/contribute/schema.sql).
Test changes with `node --test tools-project/contribute/api.test.mjs`.

## Lend an agent

The agent runs on the contributor's computer under their own login. The
project never receives their keys. No admin rights or open ports are needed.

1. Fork and clone the repository, then run `npm ci`.
2. Join once. The cap is the most tokens to give each week.

       node tools-project/contribute/client.mjs join "Your Name" --weekly-tokens 2000000

3. Open Claude Code or Codex in the checkout and ask it to run
   `node tools-project/contribute/client.mjs claim`, do the task it prints
   on a new branch and open a pull request from the fork.
4. Submit with the model, the tokens used, the pull request and one capture.

       node tools-project/contribute/client.mjs submit --task ID --model MODEL --tokens N --link URL --image FILE

A claim lasts six hours. After that the task returns to the queue. Token
counts are the contributor's own report. Read them from `npm run usage`.

## To do

The service is built and tested but not live. Nothing exists on Cloudflare yet.

- [ ] Read the Anthropic and OpenAI terms on lending subscription usage.
- [ ] Run the owner setup below and add the bindings.
- [ ] Choose a payment page and set `CONTRIBUTE_GIVE_URL`.
- [ ] Move to the Workers paid plan before inviting many people.
- [ ] Add a captcha to joining.
- [ ] Build the site and check the page in a browser and on a phone.
- [ ] Read token counts from session logs instead of the contributor's report.
- [ ] Offer a percent cap where the tool reports a weekly percentage.
- [ ] Let people mark a spot inside the game for a place note.
- [ ] GPU help: check the computer, install ComfyUI headless and hand out model jobs.

## Owner setup

The service answers "not open yet" until these exist. Run them once.

    npx wrangler d1 create kowloon-contributors
    npx wrangler d1 execute kowloon-contributors --remote --file tools-project/contribute/schema.sql
    npx wrangler r2 bucket create kowloon-contributions
    npx wrangler secret put CONTRIBUTE_ADMIN_KEY

Add the bindings `DB` (D1) and `FILES` (R2) to `wrangler.jsonc`. Set the
variable `CONTRIBUTE_GIVE_URL` to a payment page to open server gifts.

## Owner review

Send the admin key as a bearer token to `/api/contribute/`.

| Call | Use |
| --- | --- |
| `POST tasks` with title, brief, needs, previous | Queue a task. `previous` is the before image address |
| `GET pending` | List what awaits review |
| `GET file/NAME` | View an upload before it is public |
| `POST review` with id, accept, completed | Accept or reject. `completed` is the finished image address |
| `POST gifts` with name, cents | Credit a server gift in US cents |

Treat every upload and pull request as untrusted. Check the photo's rights
and source before copying it into References. Run the usual checks on a
pull request before merging. Rejecting token work reopens its task.

## Limits

Five new accounts per address per day. Forty submissions per contributor
per day. Images are JPEG, PNG or WebP up to 8 MB. Boards cache for a minute.
