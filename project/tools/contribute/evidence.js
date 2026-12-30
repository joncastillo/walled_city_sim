import { RECOLLECTION_WEIGHT } from './recollections.js'

const hash = /^[a-f0-9]{64}$/
const upload = /^[a-f0-9]{32}\.(jpg|png|webp)$/

function image(value) {
  if (upload.test(value || '')) return '/api/contribute/file/' + value
  return typeof value === 'string' && /^(\/(?![\/\\])|https:\/\/)/.test(value) ? value : null
}

function score(value) {
  const number = typeof value === 'string' && value.trim() ? Number(value) : value
  return typeof number === 'number' && Number.isFinite(number) && number >= 0 && number <= 100 ? number : null
}

export function safeReference(ref) {
  if (!hash.test(ref.id || '') || ref.private) return null
  const boxes = Array.isArray(ref.boxes) ? ref.boxes.filter(box =>
    Array.isArray(box) && box.length === 4 && box.every(n => typeof n === 'number' && n >= 0 && n <= 1) &&
    box[2] > 0 && box[3] > 0 && box[0] + box[2] <= 1.000001 && box[1] + box[3] <= 1.000001) : []
  return {
    id: ref.id, src: '/api/contribute/reference/' + ref.id, boxes,
    stage: String(ref.stage || 'Reference photo').slice(0, 160),
    ...(ref.basis === 'resident-recollection' ? { basis: ref.basis, evidenceWeight: RECOLLECTION_WEIGHT } : {}),
    source: typeof ref.source === 'string' && /^https?:\/\//.test(ref.source) ? ref.source : null,
  }
}

// Keep the sender's recent results on the helper tab after it moves to another
// task. A reference, an earlier version or somebody else's work is not a result.
export async function recentRenders(env, contributor, mark) {
  const { results } = await env.DB.prepare(`select x.id,x.current,x.at,x.state,x.outcome,x.review_by,x.text,t.title
    from contributions x join tasks t on t.id=x.task
    where x.contributor=? and x.kind='token' and x.current is not null
    order by x.at desc, x.rowid desc limit 4`).bind(contributor).all()
  return results.filter(row => upload.test(row.current)).map(row => ({
    id: row.id, at: row.at, stage: row.title, src: image(row.current), score: mark(row.text, 'score'),
    pick: row.outcome === 'no-update' || row.state === 'rejected' || row.review_by === 'not merged' ? 'rejected' : row.state,
  }))
}

export async function objectEvidence(env, task, contributor, mark) {
  const snapshot = task.source || task.object_key ? await env.FILES.get('work/board.json') : null
  const board = snapshot ? await new Response(snapshot.body).json() : {}
  const key = task.source?.replace(/^(board|task):/, '') || task.object_key
  const item = key && (board.items || []).find(entry => entry.key === key)
  const refs = (task.source?.startsWith('task:') ? (board.tasks || []).find(entry => entry.key === key)?.refs : item?.refs) || []
  const references = refs.map(safeReference).filter(Boolean)
  const versions = (item?.shots || []).filter(shot => hash.test(shot.id || '')).map(shot => ({
    id: shot.id, src: '/api/contribute/shot/' + shot.id, score: score(shot.score),
    stage: shot.stage || '', view: shot.view || '', at: shot.at || '', by: shot.by || null,
    before: Boolean(shot.before), pick: shot.pick || null, issues: shot.issues || null, flag: true,
  }))
  const seen = new Map(versions.map(version => [version.src, version]))
  const { results: rows } = await env.DB.prepare(`select x.id,x.contributor,x.at,x.state,x.outcome,x.review_by,x.previous,
    x.current,x.completed,x.text,coalesce(c.nick,c.name) shown from contributions x join tasks t on t.id=x.task
    join contributors c on c.id=x.contributor
    where (x.task=? or t.source=? or t.object_key=?) and x.kind='token'
    and (x.state in ('accepted','rejected') or x.contributor=?) order by x.at desc limit 50`)
    .bind(task.id, task.source || null, task.object_key || null, contributor).all()
  const before = image(task.previous)
  if (before && !seen.has(before)) {
    const baseline = { id: 'before-' + task.id, src: before, stage: 'Before this task', score: null, at: '' }
    seen.set(before, baseline)
    versions.push(baseline)
  }

  for (const row of rows.reverse()) {
    const previous = image(row.previous), checked = mark(row.text, 'checked')
    const baseline = seen.get(previous)
    if (baseline && baseline.score === null) baseline.score = checked
    const score = mark(row.text, 'score')
    const rejected = row.state === 'rejected' || row.outcome === 'no-update' || row.review_by === 'not merged'
    const visible = row.contributor === contributor || (row.state === 'accepted' && row.outcome !== 'no-update')
    const result = visible ? image(row.current) || image(row.completed) : null
    const existing = seen.get(result)
    if (existing) {
      existing.score ??= score
      continue
    }
    if (!result && score === null) continue
    const version = { id: row.id, src: result, score, stage: rejected ? 'Revision not kept' : 'Revision',
      at: row.at, by: row.shown, pick: rejected ? 'rejected' : null }
    if (result) seen.set(result, version)
    versions.push(version)
  }
  const draft = await env.DB.prepare("select preview, media, draft, created from helper_questions where task=? and contributor=? and stage='accuracy'")
    .bind(task.id, contributor).first()
  if (draft) {
    const src = draft.preview && draft.media?.startsWith('image/') ? '/api/contribute/question-media/' + draft.preview : null
    const grade = mark(draft.draft, 'score')
    if (src || grade !== null) versions.push({ id: 'draft-' + task.id, src, score: grade, stage: 'Current draft', at: draft.created })
  }
  versions.sort((one, two) => Number(Boolean(two.before)) - Number(Boolean(one.before)) || one.at.localeCompare(two.at))
  return { versions, references }
}
