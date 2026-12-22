// Group shots by revision, in the order each revision first appears.
const numbered = /\b(?:revision|round|draft|trial|pass|attempt)\s+\d+/i

function named(shot) {
  const stage = shot.stage || 'Unnamed'
  if (/^(?:original|masked input|source)\b/i.test(stage)) return 'Original'
  const match = stage.match(numbered)
  if (match) return match[0]
  const first = stage.split(' / ')[0]
  return /\s\d+$/.test(first) ? first : null
}

export function batches(shots) {
  // A check reuses the picture it scored, so keep it with that revision.
  const owner = new Map()
  for (const shot of shots) {
    const name = named(shot)
    if (name && shot.src && !owner.has(shot.src)) owner.set(shot.src, name)
  }
  const groups = new Map()
  for (const shot of shots) {
    const name = named(shot) || owner.get(shot.src) || shot.stage || 'Unnamed'
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name).push(shot)
  }
  return [...groups].map(([name, list]) => ({ name, shots: list }))
}
