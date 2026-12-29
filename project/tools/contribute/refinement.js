// A helper checks the current version before making a new attempt.
// Keep both readings. Only the next independent check can establish a new best.
export function reading(text, name) {
  const pattern = new RegExp('^[ \\t]*' + name + '[ \\t]*:?[ \\t]+(\\d{1,3}(?:\\.\\d+)?)(?:[ \\t]*/100)?[ \\t]*$', 'gim')
  const last = [...String(text || '').replace(/[*~\x60]/g, '').matchAll(pattern)].at(-1)
  return last && Number(last[1]) <= 100 ? Number(last[1]) : null
}

export function progress(rows, floor) {
  const objects = new Map()
  for (const row of rows) {
    const state = objects.get(row.source) || { best: null, dry: 0, limit: floor }
    objects.set(row.source, state)
    state.limit = Math.max(state.limit, row.refine_limit)
    const checked = row.before_score ?? reading(row.said, 'checked')
    if (checked == null) continue
    if (state.best == null || checked > state.best) {
      state.best = checked
      state.dry = 0
    } else {
      state.dry++
    }
  }
  return objects
}

export const reviewGuide = `Review the current version before editing. Record every score from 0 to 100. There is no pass mark.
Compare the same view at walking distance, at 30 cm in side light and while moving.
Check shape, joins, contact, texture scale, relief, roughness, reflections and wear against the reference.
Where visible, record lighting and whole-scene realism separately from the object score, each out of 100.
Name the shadow, reflection or contact that gives it away. Say unscored for any missing view.
A new best must hold up in motion. Check whether a resident could actually use the object.
Report the largest visible defect and the evidence used. Discard a tie or loss with outcome no-update.
End every attempt, including discarded versions, with two lines. Substitute numbers for NN.
checked NN
score NN`
