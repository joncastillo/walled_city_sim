// The model view combines individual attempts without reordering area histories.
const shapeName = /(?:^|[^a-z])(?:huanyuan|hunyuan|hy3d)(?=$|[^a-z])/i

function isShape(shot) {
  if (shot.phase) return shapeName.test(shot.phase)
  return [shot.model, shot.view, shot.stage].some(value => value && shapeName.test(value))
}

export function shapeRows(rows) {
  const result = []
  for (const row of rows) {
    const shots = row.shots.filter(isShape)
    if (!shots.length) continue
    const source = shots.find(s => s.stage === 'Original') ||
      row.shots.find(s => s.stage === 'Original') || row.refs[0]
    const attempts = shots.filter(s => s !== source)
    // Keep equal timestamps and undated legacy attempts in their recorded order.
    if (attempts.every(s => Number.isFinite(Date.parse(s.timestamp)))) {
      attempts.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
    }
    const status = row.status || row.cloud || 'Pending'
    result.push({ ...row, hunyuan: status, source, attempts })
  }
  return result
}

// Keep each model's fixed views together even when another worker posts mid-draft.
export function shapeSets(images) {
  const other = [], drafts = new Map()
  const angles = ['front', '55 degrees', '90 degrees']
  for (const image of images) {
    const match = /^(.*?\bDraft \d+)(?:\s*\/\s*(.*))?$/i.exec(image.stage || '')
    if (!match) {
      other.push(image)
      continue
    }
    const [, name, detail] = match
    const key = image.draft || name
    if (!drafts.has(key)) drafts.set(key, {name, views: [], models: []})
    const draft = drafts.get(key)
    const angle = angles.indexOf(image.view?.toLowerCase())
    if (image.glb && angle < 0) {
      const prior = draft.models.find(model => model.image.glb === image.glb)
      const model = {image, detail: image.decision || detail || 'Inspect'}
      if (!prior) draft.models.push(model)
      else if (image.decision) Object.assign(prior, model)
    } else {
      const prior = draft.views.find(v => v.image.src && v.image.src === image.src && v.image.view === image.view)
      if (!prior) draft.views.push({image, angle: angle < 0 ? angles.length : angle})
      else if (!detail) prior.image = image
    }
  }
  for (const draft of drafts.values()) {
    draft.views.sort((a, b) => a.angle - b.angle)
    draft.views = draft.views.map(v => v.image)
  }
  return {other, drafts: [...drafts.values()]}
}
