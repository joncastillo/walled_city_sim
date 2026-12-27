// A new edition starts with an empty Progress, Checklist and Scoring. Usage, References and Textures are shared.
// The newest edition is shown first. ?edition=earlier shows the record from before editions.
import editions from './editions.json'

const asked = new URLSearchParams(location.search).get('edition')
export const edition = asked === 'earlier' ? null : editions.find(e => e.id === asked) || editions.at(-1)
