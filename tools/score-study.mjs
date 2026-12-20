// Record one scored try. Every study score goes through this, so the stall rule is counted, not remembered.
//   node tools/score-study.mjs <studies-file.json> <study-id> <score 0-100> ["comment"]
// A gain is 3+ points over the best: it resets the run. After STALL tries in a row without one the study
// is marked stalled and takes no more scores. Keep the version that scored best.
import { readFileSync, renameSync, writeFileSync } from 'node:fs'

export const GAIN = 3, STALL = 5

const [file, id, raw, comment] = process.argv.slice(2)
const score = Number(raw)
if (!file || !id || !raw || !(score >= 0 && score <= 100)) {
  console.error('Usage: node tools/score-study.mjs <studies-file.json> <study-id> <score 0-100> ["comment"]')
  process.exit(1)
}
const list = JSON.parse(readFileSync(file, 'utf8'))
const study = list.find(s => (s.id || s.key) === id)
if (!study) { console.error('No study ' + id + ' in ' + file); process.exit(1) }
if (study.state === 'stalled') {
  console.error(id + ' is stalled at best ' + study.best + '. Move to another study.')
  process.exit(2)
}
const best = study.best ?? study.score
const gain = best == null || score >= best + GAIN
study.tries = (study.tries || 0) + 1
study.dry = gain ? 0 : (study.dry || 0) + 1
study.score = score
study.best = best == null ? score : Math.max(best, score)
if (comment) study.comment = comment
// A stalled card shows the version that was kept.
if (study.dry >= STALL) { study.state = 'stalled'; study.score = study.best }
writeFileSync(file + '.part', JSON.stringify(list, null, 1))
renameSync(file + '.part', file)
console.log(id + ': ' + score + ', best ' + study.best + ', run without gain ' + study.dry + ' of ' + STALL +
  (study.state === 'stalled' ? '. STALLED: restore the best version and move on.' : ''))
if (gain) console.log('Gain: save this version as the best.')
