// The browser can discard a tab before WebGL reports a lost context.
export function recoveryMode(requested: boolean, interrupted: string | null) {
  if (interrupted === 'safe') return 'pause'
  return requested || interrupted === 'low' ? 'safe' : 'normal'
}

export function allowStartup(status: HTMLElement) {
  const url = new URL(location.href)
  let interrupted = null
  try { interrupted = sessionStorage.getItem('loading-textures') } catch { /* Optional. */ }
  const mode = recoveryMode(url.searchParams.get('safe') === '1', interrupted)
  if (mode === 'normal') return true
  url.searchParams.set('safe', '1')
  history.replaceState(history.state, '', url.href)
  if (mode === 'safe') return true

  // Ask for a tap before allocating a renderer or loading any scene data again.
  const retry = document.createElement('a')
  retry.href = url.href
  retry.textContent = 'Try lighter graphics again'
  retry.onclick = () => {
    try { sessionStorage.removeItem('loading-textures') } catch { /* Optional. */ }
  }
  let stage = ''
  try { stage = sessionStorage.getItem('startup-stage') || '' } catch { /* Optional. */ }
  status.replaceChildren('Lighter graphics stopped' + (stage ? ' during ' + stage.replace(/\.+$/, '') : '') + '. ', retry)
  status.hidden = false
  return false
}
