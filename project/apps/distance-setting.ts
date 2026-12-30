import { readGraphics, saveGraphics } from '../../engine/graphics-preferences'

// Both distance controls can change while playing. Keep links and the next visit in sync.
export function distanceSetting(id: string, key: string, apply: (value: string) => void) {
  const select = document.querySelector<HTMLSelectElement>('#' + id)!
  const saved = new URLSearchParams(location.search).get(key) ?? readGraphics().get(key)
  select.value = saved && [...select.options].some(option => option.value === saved) ? saved : 'auto'
  select.hidden = false
  apply(select.value)
  select.onchange = () => {
    apply(select.value)
    const settings = readGraphics(), url = new URL(location.href)
    for (const values of [settings, url.searchParams]) {
      if (select.value === 'auto') values.delete(key)
      else values.set(key, select.value)
    }
    saveGraphics(settings)
    history.replaceState(history.state, '', url.href)
  }
}
