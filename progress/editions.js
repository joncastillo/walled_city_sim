// A new edition starts with an empty Progress, Checklist and Scoring. Usage, References and Textures are shared.
// The newest edition is shown first. ?edition=earlier shows the record from before editions.
import editions from './editions.json'

const asked = new URLSearchParams(location.search).get('edition')
export const edition = asked === 'earlier' ? null : editions.find(e => e.id === asked) || editions.at(-1)

export function pickEdition(select) {
  for (const e of [...editions].reverse()) select.add(new Option(e.label, e.id))
  select.add(new Option('Earlier record, up to 20 December 2026', 'earlier'))
  select.value = edition?.id || 'earlier'
  select.onchange = () => {
    const url = new URL(location.href)
    url.searchParams.set('edition', select.value)
    location.assign(url)
  }
}
