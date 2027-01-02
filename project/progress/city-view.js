const pictures = {
  city: new URL('./backgrounds/arrival.webp', import.meta.url),
  about: new URL('./backgrounds/survey.webp', import.meta.url),
  help: new URL('./backgrounds/recollections.webp', import.meta.url),
  credits: new URL('./backgrounds/residents.webp', import.meta.url),
}

// Leave the previous photo opaque until its replacement has loaded and faded in.
function stillPictures(backdrop) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let requested
  async function show() {
    if (!backdrop.classList.contains('still')) return
    const section = document.body.dataset.pageBackground
    if (!pictures[section] || requested?.dataset.section === section) return
    const next = new Image()
    requested = next
    next.alt = ''
    next.dataset.section = section
    next.src = pictures[section].href
    try { await next.decode() } catch {
      if (requested === next) requested = null
      return
    }
    if (requested !== next) return
    const previous = backdrop.querySelectorAll('img')
    backdrop.append(next)
    if (previous.length && !reduced.matches) {
      await next.animate({ opacity: [0, 1] }, { duration: 420, easing: 'ease-in-out' }).finished
    }
    for (const image of previous) image.remove()
  }
  new MutationObserver(show).observe(document.body, { attributes: true, attributeFilter: ['data-page-background'] })
  return show
}

// Keep the renderer at the same size and stacking level. Only the panels above it fade.
export function cityView(review) {
  const root = document.documentElement
  const waiting = () => root.classList.contains('intro-pending')
  let timeout
  function ready() {
    clearTimeout(timeout)
    root.classList.remove('intro-pending')
  }
  const backdrop = document.querySelector('.page-backdrops')
  const back = document.getElementById('back-to-apartments')
  const picker = document.getElementById('view-quality')
  const [low, high] = picker.querySelectorAll('button')
  const origin = 'https://kowloon-test.joncastillo.dev'
  // When the film itself is the top page, draw only these layers on its existing canvas.
  if (parent !== window && location.hash === '#over-film') {
    const local = 'http://127.0.0.1:5460'
    const host = document.referrer.startsWith(local + '/') ? local : origin
    document.body.style.background = 'transparent'
    backdrop.hidden = true
    back.hidden = false
    back.onclick = () => parent.postMessage('kowloon-return', host)
    parent.postMessage('kowloon-layers', host)
    return
  }
  const showPicture = stillPictures(backdrop)
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const limited = !motion || navigator.connection?.saveData || navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2
  const key = 'kowloon.quality'
  let preference
  try { preference = localStorage.getItem(key) } catch { /* Storage is optional. */ }
  const scene = document.createElement('iframe')
  scene.title = 'Rebuilding Kowloon Walled City'
  scene.tabIndex = -1
  scene.allowFullscreen = true
  scene.allow = 'autoplay'
  const panels = () => document.querySelectorAll('body > main, .welcome-news, #news-and-chat-panel, #back-to-apartments')
  function present(active) {
    backdrop.classList.toggle('playing', active)
    backdrop.setAttribute('aria-hidden', String(!active))
    scene.tabIndex = active ? 0 : -1
    for (const item of panels()) item.inert = active
    if (active) scene.focus({ preventScroll: true })
    else if (!back.hidden) back.focus({ preventScroll: true })
  }
  let returnRequested = false
  function load(mode) {
    returnRequested = false
    back.hidden = !mode
    back.removeAttribute('aria-busy')
    scene.classList.remove('ready')
    scene.src = origin + '/?intro' + (mode ? '&' + mode : '')
    if (!scene.isConnected) backdrop.append(scene)
  }
  function quality(live, initial = false) {
    low.setAttribute('aria-pressed', String(!live))
    high.setAttribute('aria-pressed', String(live))
    if (!live) {
      backdrop.classList.add('still')
      showPicture()
    }
    if (live) {
      const intro = initial && waiting() && !location.hash && !location.search
      if (intro) timeout = setTimeout(() => quality(false), 10000)
      else ready()
      load(intro ? '' : 'apartment&behind')
    } else {
      ready()
      returnRequested = false
      back.hidden = true
      present(false)
      scene.remove()
    }
  }
  function choose(live) {
    if (live === scene.isConnected) return
    preference = live ? 'high' : 'low'
    try { localStorage.setItem(key, preference) } catch { /* Use it for this page. */ }
    quality(live)
  }
  low.onclick = () => choose(false)
  high.onclick = () => choose(true)
  // The film also serves an inline video on phones without WebGPU.
  const phone = matchMedia('(pointer: coarse) and (max-width: 700px), (pointer: coarse) and (max-height: 500px)')
  high.disabled = !navigator.gpu && !phone.matches
  if (high.disabled) high.title = 'Live 3D needs WebGPU'
  picker.hidden = false
  back.onclick = () => {
    // An early click should land on the menu as soon as its first frame is ready.
    if (!scene.classList.contains('ready')) {
      returnRequested = true
      back.setAttribute('aria-busy', 'true')
      return
    }
    scene.contentWindow.postMessage('kowloon-return', origin)
    present(true)
  }
  window.addEventListener('message', event => {
    if (event.origin !== origin || !scene.isConnected || event.source !== scene.contentWindow) return
    if (event.data === 'kowloon-unavailable' || (event.data === 'kowloon-slow' && preference !== 'high')) {
      quality(false)
    } else if (event.data === 'kowloon-seen') {
      ready()
    } else if (event.data === 'kowloon-close') {
      ready()
      present(false)
      load('apartment&behind')
    } else if (event.data === 'kowloon-ready' || event.data === 'kowloon-intro') {
      scene.classList.add('ready')
      backdrop.classList.remove('still')
      back.hidden = false
      back.removeAttribute('aria-busy')
      if (event.data === 'kowloon-intro') present(true)
      else if (returnRequested) back.click()
      ready()
      returnRequested = false
    } else if (event.data === 'kowloon-review' || event.data === 'kowloon-apartment') {
      present(false)
      if (event.data === 'kowloon-review') review.open()
    }
  })
  const still = location.hash.startsWith('#review-scene') || ['#low', '#still'].includes(location.hash)
  if (location.hash === '#low') {
    try { localStorage.setItem(key, 'low') } catch { /* Storage is optional. */ }
    history.replaceState(null, '', '/#city')
  }
  quality(!still && !high.disabled && (preference === 'high' || (!limited && preference !== 'low')), true)
}
