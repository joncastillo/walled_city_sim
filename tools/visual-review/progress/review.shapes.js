// The model view combines individual attempts without reordering area histories.
const shapeName = /(?:^|[^a-z])(?:huanyuan|hunyuan|hy3d)(?=$|[^a-z])/i

function isShape(shot) {
  if (shot.phase) return shot.phase === 'hunyuan'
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
