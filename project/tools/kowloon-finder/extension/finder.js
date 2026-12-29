(() => {
  if (globalThis.kowloonPanel?.host.isConnected) {
    globalThis.kowloonPanel.toggle()
    return
  }
  const { current, firstTile, nextPost } = globalThis.kowloonInstagram
  const { match } = globalThis.kowloonCaptions
  const host = document.createElement('div')
  const panel = host.attachShadow({ mode: 'closed' })
  panel.innerHTML = `
    <style>
      :host { all: initial; position: fixed; right: 60px; bottom: 68px; z-index: 2147483647; }
      :host([hidden]) { display: none }
      section { box-sizing: border-box; width: min(344px, 95vw); max-height: 80vh; overflow: auto;
        font: 14px/1.45 system-ui,sans-serif; background: #faf8f1; color: #182d28;
        border-radius: 15px; box-shadow: 0 9px 50px #1029234d; padding: 18px; border: 1px solid #cfd4cb }
      @media (max-width: 550px) { :host { right: 2.5vw } }
      header, footer, div { display: flex; align-items: center; justify-content: space-between; gap: 8px }
      header { font: bold 19px Georgia,serif }
      small { color: #496158; font-size: 12px }
      p { margin: 12px 0 }
      button, select { color: inherit; border-radius: 8px; background: transparent; padding: 8px;
        border: 1px solid #c9d1c9; font: 600 13px system-ui,sans-serif; cursor: pointer }
      button:disabled { opacity: .55; cursor: default }
      #scan { flex: 1; background: #155244; color: white; border-color: #155244 }
      #close { border: none; font: 14px system-ui; padding: 6px }
      #status { font-size: 13px }
      ul { list-style: none; padding: 0; margin: 0 0 10px; max-height: 34vh; overflow: auto }
      summary { cursor: pointer; font-size: 13px; color: #496158 }
      li { border-top: 1px solid #d4d9d1; padding: 8px 0 }
      a { color: #155244; display: inline-block; margin: 0 10px 0 0; padding: 4px 0 }
      footer { border-top: 1px solid #d4d9d1; padding-top: 10px }
    </style>
    <section aria-label="Kowloon Finder">
      <header>Kowloon Finder<button id="close" aria-label="Close and stop">Close</button></header>
      <small>@gregforaday &middot; Local caption search</small>
      <p id="count">0 checked &middot; 0 matches</p>
      <small id="position"></small>
      <div>
        <button id="scan">Scan captions</button>
        <select aria-label="Batch size" id="limit">
          <option value="25">25 posts</option><option value="100">100 posts</option>
          <option value="Infinity">To the end</option>
        </select>
      </div>
      <p id="status" role="status">Start from a post or the first visible thumbnail.</p>
      <ul aria-label="Matching posts"></ul>
      <footer><button id="reset">Clear history</button><button id="save" disabled>Save links</button></footer>
      <small>Saved on this computer. No AI or uploads.</small>
    </section>`
  document.documentElement.append(host)
  const ui = selector => panel.querySelector(selector)
  const checked = new Set()
  const results = []
  const gaps = []
  const names = { city: 'Walled City', district: 'Kowloon area', book: 'Book reference' }
  let run
  let lastId
  const storage = chrome.storage.local
  const prefix = 'gregforaday/'

  function link(title, url) {
    const a = document.createElement('a')
    a.textContent = title
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
  }

  function display(id, hit) {
    checked.add(id)
    if (hit?.noCaption) {
      gaps.push(hit.source)
      ui('#save').disabled = false
    } else if (hit) {
      const { source, numbered, posted } = hit
      const row = document.createElement('li')
      const title = (hit.shared ? 'Shared / ' : '') + names[hit.kind] + ' / ' + (posted || id)
      row.append(link(title, source), document.createElement('br'))
      for (const slide of hit.slides) {
        slide.link = source + '?img_index=' + slide.number
        row.append(link('Photo ' + slide.number, slide.link))
      }
      // A caption can identify the location once, then simply say "hair salon".
      // Keep every numbered view reachable without claiming a location for it.
      if (numbered && (numbered > hit.slides.length || hit.notes?.length)) {
        const group = document.createElement('details')
        const summary = document.createElement('summary')
        summary.textContent = 'Review all ' + numbered + ' listed photos'
        group.append(summary)
        for (let i = 1; i <= numbered; i++) {
          const note = hit.notes?.find(n => n.number === i)
          const label = note ? [i, ...note.tags, ...note.years].join(' / ') : String(i)
          group.append(link(label, source + '?img_index=' + i))
        }
        row.append(group)
      }
      ui('ul').prepend(row)
      results.push(hit)
      ui('#save').disabled = false
    }
    ui('#count').textContent = (checked.size - gaps.length) + ' checked / ' + results.length + ' matches' +
      (gaps.length ? ' / ' + gaps.length + ' unread' : '')
  }

  function record(post) {
    lastId = post.id
    ui('#position').textContent = post.date ? 'Reached posts from ' + post.date : ''
    const hit = post.text ? match(post.text) : { noCaption: true }
    if (hit) {
      hit.source = post.link
      if (post.shared) hit.shared = true
      if (post.date) hit.posted = post.date
    }
    display(post.id, hit)
    // Record only the ID for a miss, never the text or comments.
    return storage.set({ [prefix + post.id]: hit })
  }

  async function findTile(signal) {
    let grid = firstTile(checked)
    let idle = 0
    while (!signal.aborted && grid?.found && !grid.next && idle < 4) {
      ui('#status').textContent = 'Skipping posts you already checked...'
      const top = scrollY
      window.scrollBy(0, Math.round(innerHeight * 0.7))
      await new Promise(resolve => setTimeout(resolve, 700))
      idle = top === scrollY ? idle + 1 : 0
      grid = firstTile(checked)
    }
    if (grid?.next && !signal.aborted) {
      ui('#status').textContent = 'Reading captions. You can stop at any time.'
      return advance(grid.next, null, signal)
    }
  }

  function stop(status) {
    run?.abort()
    run = null
    ui('#status').textContent = status
    ui('#scan').textContent = checked.size ? 'Continue' : 'Scan captions'
    ui('#limit').disabled = false
    ui('#reset').disabled = false
  }

  // Wait for a new stable author caption and URL before counting a navigation.
  // A timeout stops the scan instead of repeatedly clicking through a prompt.
  async function advance(button, old, signal) {
    let last
    const limit = performance.now() + 10000
    button.click()
    while (!signal.aborted && performance.now() < limit) {
      await new Promise(resolve => setTimeout(resolve, 350))
      if (signal.aborted) return
      const next = current(Boolean(old), performance.now() >= limit - 4000)
      if (next && next.id !== old?.id && (next.text !== old?.text || next.dated) &&
          next.id === last?.id && next.text === last.text) return next
      last = next
    }
  }

  async function scan() {
    if (run) return stop('Paused. Your matches are still here.')
    run = new AbortController()
    const { signal } = run
    const pause = event => {
      if (event.isTrusted && !event.composedPath().includes(host)) stop('Paused while you browse.')
    }
    document.addEventListener('pointerdown', pause, { capture: true, signal })
    document.addEventListener('keydown', pause, { capture: true, signal })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop('Paused while this tab is hidden.')
    }, { signal })
    const target = checked.size + Number(ui('#limit').value)
    ui('#limit').disabled = true
    ui('#reset').disabled = true
    ui('#scan').textContent = 'Stop'
    ui('#status').textContent = 'Reading captions. You can stop at any time.'
    let missing = 0
    let item = current()
    if (!item) item = await findTile(signal)
    while (!signal.aborted) {
      if (!item) return stop('Open a post by @gregforaday with its full caption, then try again.')
      if (!checked.has(item.id)) {
        await record(item)
        if (signal.aborted) return
      } else if (lastId && lastId !== item.id) {
        return stop('Already checked this post. Resume from the profile.')
      }
      missing = item.text ? 0 : missing + 1
      if (missing >= 3) return stop('Three captions unavailable. Check Instagram before continuing.')
      if (checked.size >= target) return stop('Batch complete. Continue to check older posts.')
      const next = nextPost()
      if (!next) return stop('No Next post button. Open a thumbnail from the profile to continue.')
      item = await advance(next, item, signal)
      if (!signal.aborted && !item) return stop('Paused. Could not verify a new caption by @gregforaday.')
    }
  }

  ui('#scan').disabled = true
  ui('#reset').disabled = true
  storage.get(null).then(records => {
    for (const [key, hit] of Object.entries(records)) {
      if (key.startsWith(prefix)) display(key.slice(prefix.length), hit)
    }
    ui('#scan').disabled = false
    ui('#reset').disabled = false
    if (checked.size) ui('#status').textContent = 'Resume from the profile to skip previously checked posts.'
  }).catch(() => stop('Cannot open local history. Reload the tab and try again.'))

  ui('#reset').onclick = async () => {
    if (!checked.size || !confirm('Clear saved post IDs and links from Kowloon Finder?')) return
    ui('#scan').disabled = true
    await storage.remove([...checked].map(id => prefix + id))
    checked.clear()
    results.length = 0
    gaps.length = 0
    lastId = undefined
    ui('ul').replaceChildren()
    ui('#save').disabled = true
    ui('#scan').disabled = false
    ui('#status').textContent = 'History cleared.'
    ui('#position').textContent = ''
    ui('#count').textContent = '0 checked / 0 matches'
  }
  ui('#scan').onclick = () => scan().catch(() => stop('Scan paused. Check the open post and local storage.'))
  function toggle() {
    if (!host.hidden) stop('Paused. Your matches are still here.')
    host.hidden = !host.hidden
  }
  globalThis.kowloonPanel = { host, toggle }
  ui('#close').onclick = toggle
  ui('#save').onclick = () => {
    const matches = results.map(hit => ({
      ...hit,
      review: Array.from({ length: hit.numbered || 0 }, (_, i) => hit.source + '?img_index=' + (i + 1)),
    }))
    const data = { account: 'gregforaday', checked: checked.size - gaps.length, unread: gaps, matches }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const download = document.createElement('a')
    download.href = url
    download.download = 'kowloon-references.json'
    download.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
})()
