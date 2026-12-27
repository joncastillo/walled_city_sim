// Feedback is private to the contributor who picked the task.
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
  const { results } = await env.DB.prepare('delete from helper_questions where task=? and contributor=? returning preview')
    .bind(task, contributor).all()
  for (const file of new Set(results.map(row => row.preview).filter(Boolean))) await env.FILES.delete('questions/' + file)
}

export async function questionRoute(request, env, who, now, path, json, fail) {
  const owned = "q.contributor=? and t.state='claimed' and t.contributor=q.contributor"
  const read = id => env.DB.prepare(`select q.*, t.title from helper_questions q join tasks t on t.id=q.task
    where ${owned} and q.id=?`).bind(who.id, id).first()
  const view = row => row && ({
    id: row.id, task: row.task, title: row.title, stage: row.stage, draft: row.draft,
    choices: JSON.parse(row.choices), until: row.expires, now, answer: row.answer,
    status: row.answer ? 'answered' : row.expires <= now ? 'expired' : 'waiting',
    preview: row.preview ? '/api/contribute/question-media/' + row.preview : null,
    media: row.media,
  })
  if (path === 'question/active' && request.method === 'GET') {
    const row = await env.DB.prepare(`select q.*, t.title from helper_questions q join tasks t on t.id=q.task
      where ${owned} and q.answer is null and q.expires>? order by q.created limit 1`).bind(who.id, now).first()
    return json(view(row))
  }
  if (path === 'question' && request.method === 'POST') {
    const form = await request.formData()
    const task = String(form.get('task') || ''), stage = form.get('stage')
    if (!idPattern.test(task) || !['accuracy', 'changes'].includes(stage)) fail(400, 'Name a task and a question')
    const picked = await env.DB.prepare(`select t.kind from tasks t join picks p on p.task=t.id and p.contributor=t.contributor
      where t.id=? and t.state='claimed' and t.contributor=?`).bind(task, who.id).first()
    if (!picked) fail(404, 'No picked task is held by this helper')
    const prior = await env.DB.prepare('select * from helper_questions where task=? and contributor=? and stage=?')
      .bind(task, who.id, stage).first()
    if (prior) return json(view(await read(prior.id)), 201)
    const draft = String(form.get('draft') || '').trim().slice(0, 1600)
    const available = JSON.stringify(options(stage, picked.kind, form.get('options')))
    const id = crypto.randomUUID(), expires = new Date(Date.parse(now) + 300000).toISOString()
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
      if (!first || (!first.answer && first.expires > now)) fail(409, 'The accuracy question is still open')
      preview = first.preview
      media = first.media
    }
    await env.DB.prepare(`insert into helper_questions(id,task,contributor,stage,draft,choices,created,expires,preview,media)
      values(?,?,?,?,?,?,?,?,?,?) on conflict(task,contributor,stage) do nothing`)
      .bind(id, task, who.id, stage, draft, available, now, expires, preview, media).run()
    const saved = await env.DB.prepare('select id from helper_questions where task=? and contributor=? and stage=?')
      .bind(task, who.id, stage).first()
    if (preview === id && saved.id !== id) await env.FILES.delete('questions/' + id)
    return json(view(await read(saved.id)), 201)
  }
  const id = path.slice(path.indexOf('/') + 1)
  if (!idPattern.test(id)) fail(404, 'Question unavailable')
  const row = await read(id)
  if (!row) fail(404, 'Question unavailable')
  if (path.startsWith('question-media/') && request.method === 'GET' && row.preview === id) {
    const file = await env.FILES.get('questions/' + id)
    if (!file) fail(404, 'Preview unavailable')
    return new Response(file.body, { headers: { 'content-type': row.media, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } })
  }
  if (request.method === 'GET') return json(view(row))
  if (request.method !== 'POST' || !path.startsWith('question/')) fail(404, 'Question unavailable')
  const answer = await request.json().catch(() => null)
  const option = JSON.parse(row.choices).find(([key]) => key === answer?.choice)
  const other = String(answer?.other || '').trim().slice(0, 800)
  const saved = option?.[1] || (answer?.choice === 'other' && other) ||
    (answer?.choice === 'skip' && row.stage === 'changes' && 'Keep current draft')
  if (!saved) fail(400, 'Choose an answer or write what should change')
  const done = await env.DB.prepare(`update helper_questions set answer=?
    where id=? and contributor=? and answer is null and expires>? and exists
    (select 1 from tasks where id=helper_questions.task and state='claimed' and contributor=helper_questions.contributor)`)
    .bind(saved, id, who.id, now).run()
  if (!done.meta.changes) fail(409, 'This question has closed')
  return json(view(await read(id)))
}
