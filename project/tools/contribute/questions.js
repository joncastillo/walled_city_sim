// Feedback is private to the contributor who picked the task.
import { INTERACTIVE_ANSWER_CREDITS as CREDIT } from './shop.js'

export const REVIEW_HOURS = 6
export const REVIEW_LIMIT = 10
const automatic = 'Automatic continuation'

// A queued draft lives on the original helper's computer until it submits or is cancelled.
export const parkedReview = (task = 'tasks') => `exists (
  select 1 from helper_questions q where q.task=${task}.id and q.contributor=${task}.contributor
  and q.stage='accuracy' and json_type(q.choices)='object')`
const idPattern = /^[a-f0-9-]{36}$/
const choices = {
  accuracy: [['yes', 'Looks accurate'], ['change', 'Needs a correction'], ['unsure', 'Not sure']],
  rendering: [['shape', 'Adjust the shape'], ['materials', 'Refine the materials'], ['details', 'Improve the details']],
  characters: [['likeness', 'Refine the likeness'], ['movement', 'Adjust the movement'], ['details', 'Improve the details']],
  narration: [['wording', 'Revise the wording'], ['delivery', 'Adjust the delivery'], ['sound', 'Improve the sound']],
  other: [['accuracy', 'Improve accuracy'], ['clarity', 'Make it clearer'], ['details', 'Refine the details']],
}

function options(stage, kind, raw) {
  const defaults = stage === 'accuracy' ? choices.accuracy : choices[kind] || choices.other
  if (stage === 'accuracy') return defaults
  let labels
  try { labels = JSON.parse(raw || 'null') } catch {}
  if (!Array.isArray(labels) || labels.length !== 3) return defaults
  const cleaned = labels.map(label => typeof label === 'string' ? label.trim().slice(0, 90) : '')
  return cleaned.every(Boolean) && new Set(cleaned).size === 3 ? cleaned.map((label, index) => [String(index + 1), label]) : defaults
}

function previewType(bytes) {
  const start = String.fromCharCode(...bytes.slice(0, 16))
  if (bytes[0] === 255 && bytes[1] === 216) return 'image/jpeg'
  if (bytes[0] === 137 && start.slice(1, 4) === 'PNG') return 'image/png'
  if (start.startsWith('RIFF') && start.slice(8, 12) === 'WEBP') return 'image/webp'
  if (start.startsWith('RIFF') && start.slice(8, 12) === 'WAVE') return 'audio/wav'
  if (start.startsWith('OggS')) return 'audio/ogg'
  if (start.startsWith('ID3') || (bytes[0] === 255 && (bytes[1] & 224) === 224)) return 'audio/mpeg'
}

export async function clearQuestions(env, task, contributor) {
  const { results } = await env.DB.prepare('delete from helper_questions where task=? and (? is null or contributor=?) returning preview')
    .bind(task, contributor ?? null, contributor ?? null).all()
  for (const file of new Set(results.map(row => row.preview).filter(Boolean))) await env.FILES.delete('questions/' + file)
}

// A draft has one deadline for both stages. A lost helper can restart during
// the review. A new claimant gets the original task, never a stranger's draft.
export const incompleteReview = `exists (select 1 from helper_questions first
    where first.task=tasks.id and first.contributor=tasks.contributor and first.stage='accuracy'
    and (first.answer is null or (first.answer like 'Needs a correction%' and not exists
      (select 1 from helper_questions final where final.task=first.task and final.contributor=first.contributor
        and final.stage='changes' and final.answer is not null))))`

// The single-draft helper stored a list. A queued draft also supplies the
// follow-up options, so a correction can be reviewed while the helper is busy.
function unpack(row) {
  const data = JSON.parse(row.choices)
  return Array.isArray(data) ? { choices: data } : data
}

export async function pendingReviews(env, who, now) {
  const row = await env.DB.prepare(`select count(*) n from helper_questions q join tasks t on t.id=q.task
    where q.contributor=? and t.state='claimed' and t.contributor=q.contributor
    and q.answer is null and q.expires>?`).bind(who.id, now).first()
  return row.n
}

// The private receipt contains no draft, answer or media. Keep a single
// reward per person and task. A second valid stage raises its ceiling to 20.
// The older submission trigger skips the existing reward on conflict.
async function answerQuestion(env, who, row, now, answer) {
  const receipt = crypto.randomUUID()
  const statements = [
    env.DB.prepare(`update helper_questions set answer=?
      where id=? and contributor=? and answer is null and expires>? and exists
      (select 1 from tasks where id=helper_questions.task and state='claimed' and contributor=helper_questions.contributor)`)
      .bind(answer, row.id, who.id, now),
    env.DB.prepare(`insert into contributions(id,contributor,kind,state,at,task,private)
      select ?,q.contributor,'decision','credited',?,q.task,1 from helper_questions q
      join contributors c on c.id=q.contributor
      where changes()=1 and q.id=? and q.contributor=? and q.answer=? and q.expires>? and c.user_id is not null
      and not exists (select 1 from interactive_rewards where contributor=q.contributor and task=q.task)`)
      .bind(receipt, now, row.id, who.id, answer, now),
    env.DB.prepare(`insert into interactive_rewards(contributor,task,contribution,tokens)
      select contributor,task,id,? from contributions where id=? on conflict(contributor,task) do nothing`)
      .bind(CREDIT, receipt),
  ]
  const correction = row.stage === 'accuracy' && answer.startsWith('Needs a correction')
  const followUp = correction && unpack(row).followUp
  if (followUp) {
    statements.push(env.DB.prepare(`insert into helper_questions(id,task,contributor,stage,draft,choices,created,expires,preview,media)
      select ?,q.task,q.contributor,'changes',q.draft,?,?,q.expires,q.preview,q.media from helper_questions q
      join tasks t on t.id=q.task and t.contributor=q.contributor and t.state='claimed'
      where q.id=? and q.answer=? and q.expires>? on conflict(task,contributor,stage) do nothing`)
      .bind(crypto.randomUUID(), JSON.stringify(followUp), now, row.id, answer, now))
  }
  if (row.stage === 'changes') {
    statements.push(env.DB.prepare(`update interactive_rewards set tokens=?
      where contributor=? and task=? and tokens=? and exists
        (select 1 from contributions where id=interactive_rewards.contribution and kind='decision')
      and exists (select 1 from helper_questions q join tasks t on t.id=q.task
        where q.id=? and q.answer=? and q.expires>? and t.contributor=q.contributor and t.state='claimed')
      and exists (select 1 from contributors where id=? and user_id is not null)`)
      .bind(CREDIT * 2, who.id, row.task, CREDIT, row.id, answer, now, who.id))
  }
  if (!correction) {
    // Leave time to finish and submit after a last-minute response.
    statements.push(env.DB.prepare(`update tasks set lease_until=? where id=? and contributor=?
      and state='claimed' and exists (select 1 from helper_questions where id=? and answer=? and expires>?)`)
      .bind(new Date(Date.parse(now) + REVIEW_HOURS * 36e5).toISOString(), row.task, who.id, row.id, answer, now))
  }
  const [saved, , first, second] = await env.DB.batch(statements)
  if (!saved.meta.changes) return null
  return CREDIT * (first.meta.changes + (row.stage === 'changes' ? second.meta.changes : 0))
}

export async function questionRoute(request, env, who, now, path, json, fail) {
  const owned = "q.contributor=? and t.state='claimed' and t.contributor=q.contributor"
  const read = id => env.DB.prepare(`select q.*, t.title from helper_questions q join tasks t on t.id=q.task
    where ${owned} and q.id=?`).bind(who.id, id).first()
  const view = row => row && ({
    id: row.id, task: row.task, title: row.title, stage: row.stage, draft: row.draft,
    choices: unpack(row).choices, until: row.expires, now, answer: row.answer,
    status: row.answer ? 'answered' : row.expires <= now ? 'expired' : 'waiting',
    preview: row.preview ? '/api/contribute/question-media/' + row.preview : null,
    media: row.media,
  })
  if (path === 'question/reviews' && request.method === 'GET') {
    // One private poll for all local drafts, including answers received while offline.
    const { results } = await env.DB.prepare(`select q.task,q.id,q.answer accuracy,f.answer correction,
      q.expires, t.lease_until, json_type(q.choices)='object' and q.expires<=? as timed_out
      from helper_questions q join tasks t on t.id=q.task
      left join helper_questions f on f.task=q.task and f.contributor=q.contributor and f.stage='changes'
      where ${owned} and q.stage='accuracy' and (t.lease_until>? or json_type(q.choices)='object') order by q.expires`)
      .bind(now, who.id, now).all()
    return json({ reviews: results, now, paused: who.paused === 1, limit: REVIEW_LIMIT })
  }
  if (path === 'question/resume' && request.method === 'POST') {
    const { id } = (await request.json().catch(() => null)) || {}
    if (!idPattern.test(id || '')) fail(404, 'Question unavailable')
    const row = await read(id)
    if (!row || row.stage !== 'accuracy' || !unpack(row).followUp) fail(404, 'Question unavailable')
    if (row.expires > now) fail(409, 'This draft is still waiting for your review')
    const held = "exists (select 1 from tasks t where t.id=helper_questions.task and t.contributor=? and t.state='claimed')"
    const until = new Date(Date.parse(now) + REVIEW_HOURS * 36e5).toISOString()
    await env.DB.batch([
      env.DB.prepare(`update helper_questions set answer=? where id=? and answer is null and ${held}`)
        .bind(automatic, row.id, who.id),
      env.DB.prepare(`update helper_questions set answer=? where task=? and contributor=? and stage='changes'
        and expires<=? and answer is null and ${held}`).bind(automatic, row.task, who.id, now, who.id),
      env.DB.prepare("update tasks set lease_until=max(lease_until,?) where id=? and contributor=? and state='claimed'")
        .bind(until, row.task, who.id),
    ])
    const result = await read(row.id)
    if (!result) fail(404, 'Question unavailable')
    const followUp = await env.DB.prepare("select answer from helper_questions where task=? and contributor=? and stage='changes'")
      .bind(row.task, who.id).first()
    return json({ id: row.id, task: row.task, expires: row.expires, accuracy: result.answer, correction: followUp?.answer ?? null })
  }
  if (path === 'question/inbox' && request.method === 'GET') {
    const { results } = await env.DB.prepare(`select q.*, t.title from helper_questions q join tasks t on t.id=q.task
      where ${owned} and q.answer is null and q.expires>? order by q.created,q.id`).bind(who.id, now).all()
    return json({ questions: results.map(view) })
  }
  if (path === 'question/active' && request.method === 'GET') {
    const row = await env.DB.prepare(`select q.*, t.title from helper_questions q join tasks t on t.id=q.task
      where ${owned} and q.answer is null and q.expires>? order by q.created limit 1`).bind(who.id, now).first()
    return json(view(row))
  }
  if (path === 'question' && request.method === 'POST') {
    const form = await request.formData()
    const task = String(form.get('task') || ''), stage = form.get('stage')
    if (!idPattern.test(task) || !['accuracy', 'changes'].includes(stage)) fail(400, 'Name a task and a question')
    // A retry may arrive after a mode change. It must return the same private
    // question without starting another review or restarting the clock.
    const prior = await env.DB.prepare(`select q.*,t.title from helper_questions q join tasks t on t.id=q.task
      where ${owned} and q.task=? and q.stage=?`).bind(who.id, task, stage).first()
    if (prior) return json(view(prior), 201)
    if (stage === 'accuracy' && who.mode !== 'manual') fail(409, 'Automated helpers make their own decisions')
    const picked = await env.DB.prepare(`select t.kind,t.lease_until from tasks t join picks p on p.task=t.id and p.contributor=t.contributor
      where t.id=? and t.state='claimed' and t.contributor=?`).bind(task, who.id).first()
    if (!picked) fail(404, 'No picked task is held by this helper')
    if (picked.lease_until && picked.lease_until <= now) fail(409, 'This task has expired')
    const draft = String(form.get('draft') || '').trim().slice(0, 1600)
    const choices = options(stage, picked.kind, form.get('options'))
    const available = JSON.stringify(stage === 'accuracy' && form.get('queued') === '1'
      ? { choices, followUp: options('changes', picked.kind, form.get('options')) } : choices)
    const id = crypto.randomUUID()
    let expires = new Date(Date.parse(now) + REVIEW_HOURS * 36e5).toISOString()
    let preview = null, media = null
    const image = form.get('preview')
    if (stage === 'accuracy' && image && typeof image !== 'string' && image.size <= 8 * 2 ** 20) {
      const bytes = new Uint8Array(await image.arrayBuffer())
      media = previewType(bytes) || null
      if (media) {
        preview = id
        await env.FILES.put('questions/' + preview, bytes, { httpMetadata: { contentType: media } })
      }
    } else if (stage === 'changes') {
      const first = await env.DB.prepare("select * from helper_questions where task=? and contributor=? and stage='accuracy'")
        .bind(task, who.id).first()
      if (!first?.answer) fail(409, 'Answer the accuracy question first')
      if (first.expires <= now) fail(409, 'This review has expired')
      if (!first.answer.startsWith('Needs a correction')) {
        // Older helpers always ask twice. Finish an accepted or uncertain draft immediately.
        return json({ ...view(first), status: 'answered', answer: 'Keep current draft' }, 201)
      }
      expires = first.expires
      preview = first.preview
      media = first.media
    }
    const insert = env.DB.prepare(`insert into helper_questions(id,task,contributor,stage,draft,choices,created,expires,preview,media)
      select ?,id,contributor,?,?,?,?,?,?,? from tasks where id=? and state='claimed' and contributor=?
      and (lease_until is null or lease_until>?) on conflict(task,contributor,stage) do nothing`)
      .bind(id, stage, draft, available, now, expires, preview, media, task, who.id, now)
    await env.DB.batch([insert, env.DB.prepare(`update tasks set lease_until=? where id=? and state='claimed'
      and contributor=? and exists (select 1 from helper_questions where id=?)`).bind(expires, task, who.id, id)])
    const saved = await env.DB.prepare('select id from helper_questions where task=? and contributor=? and stage=?')
      .bind(task, who.id, stage).first()
    if (preview === id && saved?.id !== id) await env.FILES.delete('questions/' + id)
    if (!saved) fail(409, 'This task has expired')
    return json(view(await read(saved.id)), 201)
  }
  const id = path.slice(path.indexOf('/') + 1)
  if (!idPattern.test(id)) fail(404, 'Question unavailable')
  const row = await read(id)
  if (!row) fail(404, 'Question unavailable')
  if (path.startsWith('question-media/') && request.method === 'GET' && row.preview === id) {
    if (row.expires <= now) fail(404, 'Preview unavailable')
    const file = await env.FILES.get('questions/' + id)
    if (!file) fail(404, 'Preview unavailable')
    return new Response(file.body, { headers: { 'content-type': row.media, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
  }
  if (request.method === 'GET') return json(view(row))
  if (request.method !== 'POST' || !path.startsWith('question/')) fail(404, 'Question unavailable')
  if (row.answer || row.expires <= now) fail(409, 'This question has closed')
  const answer = await request.json().catch(() => null)
  const option = unpack(row).choices.find(([key]) => key === answer?.choice)
  const other = String(answer?.other || '').trim().slice(0, 800)
  const explain = row.stage === 'accuracy' && ['change', 'unsure'].includes(answer?.choice)
  const saved = (option && option[1] + (explain && other ? '\n' + other : '')) ||
    (answer?.choice === 'other' && row.stage === 'changes' && other) ||
    (answer?.choice === 'skip' && row.stage === 'changes' && 'Keep current draft')
  if (!saved) fail(400, 'Choose an answer or write what should change')
  const credits = await answerQuestion(env, who, row, now, saved)
  if (credits === null) fail(409, 'This question has closed')
  return json({ ...view(await read(id)), credits })
}
