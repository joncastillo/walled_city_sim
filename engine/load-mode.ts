import { appleMobile } from './quality'

// How much of the world stays loaded. The choice is read once at startup,
// because the street is grouped differently when parts of it can unload.
export type LoadMode = 'full' | 'scene' | 'distance'
// An iPhone loads by distance whatever is chosen (engine/ready-made/), so it has no menu and a saved choice does not count.
const fixed = typeof navigator !== 'undefined' && appleMobile(navigator)
const modes: LoadMode[] = ['full', 'scene', 'distance']

function chosen(): LoadMode {
  if (typeof location === 'undefined') return 'full'
  let value = new URL(location.href).searchParams.get('loading')
  if (!value && !fixed) {
    try { value = localStorage.getItem('loading') } catch { /* Use the default. */ }
  }
  return modes.includes(value as LoadMode) ? value as LoadMode : 'full'
}

export const loadMode = chosen()

// The menu remembers the choice and restarts, like the texture setting.
export function loadSetting(select: HTMLSelectElement) {
  select.value = loadMode
  select.hidden = fixed
  select.onchange = () => {
    if (!confirm('Changing how the world loads restarts the game. Restart now?')) {
      select.value = loadMode
      return
    }
    const url = new URL(location.href)
    try {
      localStorage.setItem('loading', select.value)
      url.searchParams.delete('loading')
    } catch { url.searchParams.set('loading', select.value) }
    location.assign(url.href)
  }
}
