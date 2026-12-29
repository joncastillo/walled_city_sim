# Kowloon Finder

Scan Greg Girard's [Instagram profile](https://www.instagram.com/gregforaday/)
for Walled City references. The extension runs only when you click it. It uses
Chrome's local storage and the visible Instagram page. There is no model, paid
API, private endpoint, cookie reader, image download or remote processing.

## Use

1. In Chrome, open `chrome://extensions`, enable Developer mode and choose
   **Load unpacked**. Select the folder containing `manifest.json`. For a
   source checkout use the `extension` subfolder. Extract the ZIP first.
2. Open Greg's profile in English. Start from the newest row or scroll to
   the period you want. Click **Kowloon Finder** and **Scan captions**.
3. Choose 25, 100 or **To the end**. Leave this tab visible. Instagram
   must load each post to reveal its caption. Switching tabs or interacting
   outside the panel pauses the scan. Stop if Instagram shows a limit.
4. Open the highlighted photo numbers to check the strongest leads. **Review
   all** also includes photos whose labels omit the place name. Numbers and
   counts come from the caption. Topic labels and years are clues extracted
   locally from each numbered entry. Verify them against the actual carousel.
5. **Save links** exports JSON. Close and reopen the panel to continue.
   After a reload, start on the profile to skip previously checked tiles.
   **Clear history** removes all post IDs and matches saved by this extension.

Direct Walled City mentions, broader Kowloon references and book references
are separate. A title in a list of books can be unrelated. A posting date
does not tell you when a photograph was taken. The panel shows the date of the last post checked. A coauthored
post reached through Greg's grid is labelled Shared if another account
is credited first. A post with verified media and a matching date link but no readable caption
goes into the separate unread list. Three in a row, an unrelated author or
ambiguous navigation pauses the scan. A single post opened from a
permalink may lack the **Next post** button. Return to the profile to continue.
Verify location, address and reuse rights separately.
Follow the [photo research workflow](../../../agentic_workflows/subtasks/photo-research.md).

## Test

Run `node --test project/tools/kowloon-finder/*.test.mjs` from the repository
root. Set `KOWLOON_CHROMIUM` to a Chromium executable if the default Playwright
browser is unavailable. Tests use local fixtures, including a delayed post
change, a carousel arrow, unrelated comments, a different author, saved
history and an exported set. They make no requests to Instagram.
