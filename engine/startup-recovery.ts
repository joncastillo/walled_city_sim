import { lessRoom } from './device-room.ts'
import { ranWell } from './last-place.ts'

// The browser can discard a tab before WebGL reports a lost context.
export function recoveryMode(requested: boolean, interrupted: string | null) {
  if (interrupted === 'safe') return 'pause'
  return requested || interrupted === 'low' ? 'safe' : 'normal'
}

export function allowStartup(status: HTMLElement) {
  const url = new URL(location.href)
  let interrupted = null
  try { interrupted = sessionStorage.getItem('loading-textures') } catch { /* Optional. */ }
  let walking = null
  try {
    walking = sessionStorage.getItem('walking-graphics')
    if (walking) sessionStorage.removeItem('walking-graphics')
  } catch { /* Optional. */ }
  let mode = recoveryMode(url.searchParams.get('safe') === '1', interrupted || walking)
  // It had run well for a while, so it goes on by itself, with less of the world, from where she stood.
  if (mode === 'pause' && walking && ranWell()) mode = 'safe'
  if (mode === 'normal') return true
  url.searchParams.set('safe', '1')
  history.replaceState(history.state, '', url.href)
  if (mode === 'safe') {
    // The page was closed: build less of the world this time.
    if (interrupted || walking) lessRoom()
    return true
  }

  // Ask for a tap before allocating a renderer or loading any scene data again.
  if (walking) {
    try { sessionStorage.setItem('loading-textures', 'safe') } catch { /* Optional. */ }
  }
  const retry = document.createElement('a')
  retry.href = url.href
  retry.textContent = 'Try lighter graphics again'
  retry.onclick = () => {
    lessRoom()
    try { sessionStorage.removeItem('loading-textures') } catch { /* Optional. */ }
  }
  let stage = walking ? 'play' : ''
  try { stage = sessionStorage.getItem('startup-stage') || stage } catch { /* Optional. */ }
  status.replaceChildren('Lighter graphics stopped' + (stage ? ' during ' + stage.replace(/\.+$/, '') : '') + '. ', retry)
  status.hidden = false
  return false
}
