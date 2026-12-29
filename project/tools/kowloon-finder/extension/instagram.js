// Read only the current post. The photo grid's alt text describes objects,
// and "Next" inside a carousel advances a photo instead of changing posts.
globalThis.kowloonInstagram = (() => {
  const account = '/gregforaday/'
  const visible = node => node.checkVisibility({ visibilityProperty: true }) &&
    node.getClientRects().length && !node.closest('[hidden], [inert], [aria-hidden="true"]')

  function urlOf(anchor) {
    const url = new URL(anchor.href, location.href)
    return url.origin === location.origin ? url.pathname : ''
  }

  function post(path) {
    const m = /^\/(?:[\w.]+\/)?(p|reel)\/([A-Za-z0-9_-]+)\/?$/.exec(path)
    return m && { id: m[2], link: 'https://www.instagram.com/' + m[1] + '/' + m[2] + '/' }
  }

  function firstTile(checked) {
    if (location.pathname !== account && location.pathname !== account.slice(0, -1)) return
    const tiles = Array.from(document.querySelectorAll('main a[href], [role="main"] a[href]')).filter(a => {
      const path = urlOf(a)
      const box = a.getBoundingClientRect()
      return path.startsWith(account) && post(path) && visible(a) &&
        box.bottom > 0 && box.top < innerHeight && box.width > 60 && box.height > 60
    })
    return { found: tiles.length, next: tiles.find(a => !checked.has(post(urlOf(a)).id)) }
  }

  function nextPost() {
    const targets = new Set()
    for (const node of document.querySelectorAll('[aria-label="Next post"], button, [role="button"]')) {
      const button = node.closest('button, [role="button"]')
      if (!button || !visible(button) || button.matches(':disabled, [aria-disabled=true]')) continue
      const label = node.getAttribute('aria-label') || node.innerText?.trim()
      if (label === 'Next post') targets.add(button)
    }
    return targets.size === 1 ? [...targets][0] : null
  }

  function caption(root, byline) {
    const follows = node => Boolean(byline.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)
    // A caption heading can contain links to hashtags. Never search the comment list.
    const heading = [...root.querySelectorAll('h1, h2')].find(node =>
      visible(node) && follows(node) && !node.contains(byline) &&
      !node.closest('header, [role="comment"]') && !node.querySelector('a[href^="/gregforaday/"]') &&
      !node.matches(':has(> a:only-child:not([href*="/explore/"]))'))
    if (heading?.innerText.trim()) return heading.innerText.trim()

    // Standalone posts sometimes put the caption in a span just after
    // the repeated byline and publication time. Stay inside that row.
    const second = [...root.querySelectorAll('a[href]')].find(a =>
      follows(a) && a.innerText.trim() === byline.innerText.trim() && urlOf(a) === urlOf(byline))
    if (!second) return
    const row = second.closest('li') || second.closest('div:has(time)')
    if (!row || row === root || row.querySelectorAll('time').length !== 1) return
    const time = row.querySelector('time')
    if (!time || !(second.compareDocumentPosition(time) & Node.DOCUMENT_POSITION_FOLLOWING)) return
    const span = [...row.querySelectorAll('span[dir="auto"]')].find(node =>
      visible(node) && !node.closest('a,button,time,[role="button"]') &&
      Boolean(time.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING))
    return span?.innerText.trim()
  }

  function current(fromProfile = false, allowEmpty = false) {
    if (location.origin !== 'https://www.instagram.com') return
    const item = post(location.pathname)
    if (!item) return
    const dialog = [...document.querySelectorAll('[role="dialog"],dialog')].find(visible)
    const area = dialog || document.querySelector('main, [role="main"]')
    if (!area) return
    const root = [...area.querySelectorAll('article')].find(visible) || area
    const links = [...root.querySelectorAll('a[href]')].filter(visible)
    // Photo tags can appear before the byline. A tagged printer on a book
    // cover, for example, is not the person who posted the caption.
    const byline = root.querySelector('header')
    const author = links.find(a => (!byline || byline.contains(a)) &&
      /^\/[a-z0-9_.]+\/$/i.test(urlOf(a)) && a.innerText.trim())
    if (!author) return
    const owner = urlOf(author)
    if (owner !== '/' + author.innerText.trim().toLowerCase() + '/') return
    const shared = owner !== account
    // A collaboration on Greg's grid can credit another account first. Accept
    // one only after Next post in a confirmed profile dialog, with its own
    // matching dated permalink and an explicit coauthor line.
    const header = author.closest('header')
    if (shared && (!fromProfile || !dialog || !header ||
        !/\band\s+(?:\d+ others?|[\w.]+)/i.test(header.innerText))) return
    // React can update the address before replacing the previous caption.
    const stamps = links.filter(a => a.querySelector('time') && post(urlOf(a)))
    if (stamps.some(a => post(urlOf(a)).id !== item.id)) return
    if (shared && !stamps.some(a => urlOf(a).startsWith(owner))) return
    const text = caption(root, author)
    if (root.matches('[aria-busy="true"]') || /(?:\.\.\.|\u2026)\s*more$/i.test(text)) return
    // No caption is distinct from a caption that does not match. A visible
    // author, media and dated permalink must all agree before logging a gap.
    if (!text && (!allowEmpty || !header || !stamps.some(a => urlOf(a).startsWith(owner)) ||
        ![...root.querySelectorAll('video, img')].some(m => visible(m) && m.clientWidth > 90 && m.clientHeight > 90))) return
    const time = stamps[0]?.querySelector('time') || root.querySelector('time')
    const date = time?.dateTime?.match(/^\d{4}-\d{2}-\d{2}/)?.[0]
    return { ...item, text: text || '', date, shared, dated: stamps.length > 0 }
  }

  return { current, firstTile, nextPost }
})()
