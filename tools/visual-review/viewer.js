// Reusable human review page. Served by blind-server.mjs; reads /manifest.json built from a packet folder.
// Quick comments are guidance only. A full review is a separate export. Nothing here approves a change.
const $ = s => document.querySelector(s)
let M, state, cur = 0, tf = { s: 1, x: 0, y: 0 }, showRef = true, mode = 'quick'
const store = () => 'visual-review:' + M.packetId
const isVideo = f => /\.(mp4|webm)$/i.test(f)

fetch('/manifest.json').then(r => r.json()).then(m => {
  M = m
  state = JSON.parse(localStorage.getItem(store()) || 'null') || { reviewer: '', pairs: {} }
  $('#title').textContent = M.title
  $('#list').innerHTML = M.pairs.map((p, i) => '<a data-i="' + i + '">' + p.title + '</a>').join('')
  $('#list').onclick = e => { if (e.target.dataset.i) go(+e.target.dataset.i) }
  $('#refs').innerHTML = M.refs.map(r => '<figure><img src="/files/' + r.file + '" title="' + r.name + '"><figcaption>' + r.name + '</figcaption></figure>').join('')
  $('#refs').hidden = !M.refs.length
  document.querySelectorAll('#refs img').forEach(i => i.onclick = () => overlay(i.src, i.title))
  if (!M.pairs.length) { $('#saved').textContent = 'No comparison pairs found'; return }
  go(0)
  if (state.pending) save(state.pending)
  else checkRead()
})

const P = () => M.pairs[cur]
const entries = () => mode === 'full' ? (state.formal ||= {}) : state.pairs
const entryKey = p => mode === 'full' && M.criteria ? 'overall' : p.id
const S = () => entries()[entryKey(P())] ||= { vote: '', unlike: '', notes: [], full: { winner: '', reason: '', scores: {} } }
let saving = Promise.resolve(), latest = 0
async function post(path, body) {
  const response = await fetch(path, {
    method: 'POST', headers: { 'X-Review-Packet': M.packetId }, body, keepalive: body.length < 16000,
  })
  if (!response.ok) throw Error('Save failed')
  return response.json()
}
function save(kind = mode) {
  const id = ++latest
  state.pending = kind
  localStorage.setItem(store(), JSON.stringify(state))
  $('#saved').textContent = 'Saving...'
  $('#saved').classList.remove('failed')
  $('#retry').hidden = true
  const body = JSON.stringify({ packet: M.packet, savedAt: new Date().toISOString(), mode: kind, state })
  saving = saving.then(async () => {
    try {
      const { revision } = await post('/draft', body)
      if (revision) state.revision = revision
      if (id !== latest) return
      delete state.pending
      localStorage.setItem(store(), JSON.stringify(state))
      $('#saved').textContent = revision ? 'Queued for agent' : 'Full review draft saved'
    } catch {
      if (id !== latest) return
      $('#saved').textContent = 'Browser only. Check the review server.'
      $('#saved').classList.add('failed')
      $('#retry').hidden = false
    }
  })
  progress()
}
$('#retry').onclick = () => save(state.pending)
async function checkRead() {
  if (!state?.revision || state.pending || mode !== 'quick') return
  const revision = state.revision
  try {
    const status = await (await fetch('/status')).json()
    if (state.pending || mode !== 'quick' || state.revision !== revision) return
    $('#saved').textContent = status.revision !== revision ? 'Another review has updated this packet'
      : status.read === revision ? 'Read by agent' : 'Queued for agent'
  } catch { /* The saved copy remains on disk while the server is offline. */ }
}
setInterval(checkRead, 3000)
function progress() {
  const done = M.pairs.filter(p => entries()[p.id]?.vote).length
  $('#progress').textContent = mode === 'full' && M.criteria ? 'One verdict across all views' : done + ' of ' + M.pairs.length + ' judged'
  document.querySelectorAll('#list a').forEach((a, i) => { a.classList.toggle('done', !!entries()[M.pairs[i].id]?.vote); a.classList.toggle('cur', i === cur) })
}
function go(i) {
  cur = Math.max(0, Math.min(M.pairs.length - 1, i)); tf = { s: 1, x: 0, y: 0 }
  const p = P(), s = S()
  $('#pairName').textContent = p.title
  const panes = [['A', p.A], ['B', p.B]]
  const ref = p.reference || M.reference
  if (ref && showRef) panes.push(['Reference', ref])
  $('#panes').className = panes.length === 3 ? 'three' : ''
  $('#panes').innerHTML = panes.map(([name, f]) => '<div class="pane' + (name === 'Reference' ? ' ref' : '') + '" data-side="' + name + '"><div class="inner">' +
    (isVideo(f) ? '<video src="/files/' + f + '" muted loop playsinline></video>' : '<img src="/files/' + f + '" draggable="false">') +
    '</div><span class="tag">' + name + '</span></div>').join('')
  const video = panes.some(([, f]) => isVideo(f))
  $('#motion').hidden = !video
  document.querySelectorAll('.pane').forEach(wire)
  $('#choices').innerHTML = ['A', 'B', 'Tie', 'Neither'].map(v => '<label class="choice"><input type="radio" name="vote" value="' + v + '"' + (s.vote === v ? ' checked' : '') + '><span>' + ({ A: 'A is closer to the reference', B: 'B is closer to the reference', Tie: 'Tie', Neither: 'Neither is close' })[v] + '</span></label>').join('')
  document.querySelectorAll('input[name=vote]').forEach(r => r.onchange = () => { s.vote = r.value; save() })
  $('#unlike').value = s.unlike; $('#unlike').oninput = () => { s.unlike = $('#unlike').value; save() }
  $('#toggleRef').textContent = showRef ? 'Hide reference' : 'Show reference'
  drawNotes(); fullPanel(); apply(); progress()
}
function apply() {
  document.querySelectorAll('.pane .inner').forEach(el => { el.style.transform = 'translate(' + tf.x + 'px,' + tf.y + 'px) scale(' + tf.s + ')' })
  document.querySelectorAll('.dot').forEach(d => { d.style.transform = 'scale(' + 1 / tf.s + ')' })
}
function mediaRect(pane) {
  const media = pane.querySelector('img,video'), r = media.getBoundingClientRect()
  const w = media.naturalWidth || media.videoWidth, h = media.naturalHeight || media.videoHeight
  if (!w || !h) return
  const scale = Math.min(r.width / w, r.height / h)
  const width = w * scale, height = h * scale
  return { width, height, left: r.left + (r.width - width) / 2, top: r.top + (r.height - height) / 2 }
}
function wire(pane) {
  let down = null
  const media = pane.querySelector('img,video')
  media.addEventListener(isVideo(media.src) ? 'loadedmetadata' : 'load', drawNotes)
  pane.addEventListener('wheel', e => {
    e.preventDefault()
    const r = pane.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = e.deltaY < 0 ? 1.2 : 1 / 1.2, ns = Math.max(1, Math.min(16, tf.s * k))
    tf.x = mx - (mx - tf.x) * ns / tf.s; tf.y = my - (my - tf.y) * ns / tf.s; tf.s = ns
    if (tf.s === 1) { tf.x = 0; tf.y = 0 }
    apply()
  }, { passive: false })
  pane.addEventListener('mousedown', e => { down = { x: e.clientX, y: e.clientY, tx: tf.x, ty: tf.y, moved: false } })
  pane.addEventListener('mousemove', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 4) down.moved = true; if (down.moved) { tf.x = down.tx + dx; tf.y = down.ty + dy; apply() } })
  pane.addEventListener('mouseup', e => {
    const d = down; down = null
    if (!d || d.moved) return
    const r = mediaRect(pane)
    if (!r || e.button !== 0 || e.target.closest('.dot')) return
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    const text = ''
    const v = pane.querySelector('video')
    S().notes.push({ view: P().id, side: pane.dataset.side, x: +x.toFixed(4), y: +y.toFixed(4), zoom: +tf.s.toFixed(2), clipTime: v ? +v.currentTime.toFixed(3) : null, text })
    save(); drawNotes()
    $('#notes .note:last-child input')?.focus({ preventScroll: true })
  })
  pane.addEventListener('mouseleave', () => { down = null })
}
function drawNotes() {
  document.querySelectorAll('.dot').forEach(d => d.remove())
  const s = S()
  s.notes.forEach((n, i) => {
    if (n.view !== P().id) return
    const pane = document.querySelector('.pane[data-side="' + n.side + '"] .inner')
    if (!pane) return
    const r = mediaRect(pane), frame = pane.getBoundingClientRect()
    if (!r) return
    const dot = document.createElement('span')
    dot.className = 'dot'
    dot.textContent = i + 1
    dot.style.left = (r.left - frame.left + n.x * r.width) / frame.width * 100 + '%'
    dot.style.top = (r.top - frame.top + n.y * r.height) / frame.height * 100 + '%'
    pane.append(dot)
  })
  $('#notes').innerHTML = s.notes.map((n, i) => '<div class="note"><b>' + (i + 1) + ' ' + n.side + '</b><input type="text" value="' + n.text.replace(/"/g, '&quot;') + '" data-i="' + i + '"><button data-del="' + i + '">x</button></div>').join('')
  $('#notes').querySelectorAll('input').forEach(inp => {
    inp.placeholder = 'Optional note about this spot'
    inp.oninput = () => { s.notes[+inp.dataset.i].text = inp.value; save() }
  })
  $('#notes').querySelectorAll('button').forEach(b => b.onclick = () => { s.notes.splice(+b.dataset.del, 1); save(); drawNotes() })
  apply()
}
function fullPanel() {
  const el = $('#full'); el.hidden = mode !== 'full'
  if (mode !== 'full') return
  const s = S(), f = s.full, qs = M.questions
  el.innerHTML = '<b>Full independent review (separate from quick comments)</b>' +
    '<label>Reviewer ID<input type="text" id="rid" value="' + (state.reviewer || '') + '"></label>' +
    '<label>Reason: strongest improvement and worst remaining defect<textarea id="reason">' + (f.reason || '') + '</textarea></label>' +
    qs.map((q, i) => '<div class="q"><b>' + q + '</b><div class="row"><input type="number" min="0" max="5" id="sc' + i + '" value="' + (f.scores[q]?.score ?? '') + '" placeholder="0-5"><input type="text" id="ev' + i + '" placeholder="Evidence: frame name, location, what differs and why" value="' + (f.scores[q]?.evidence || '').replace(/"/g, '&quot;') + '"></div></div>').join('') +
    '<small>The winner is the A, B, Tie or Neither choice above. Missing evidence scores zero.</small>'
  $('#rid').oninput = () => { state.reviewer = $('#rid').value; save() }
  $('#reason').oninput = () => { f.reason = $('#reason').value; save() }
  qs.forEach((q, i) => { const upd = () => { f.scores[q] = { score: $('#sc' + i).value === '' ? null : +$('#sc' + i).value, evidence: $('#ev' + i).value }; save() }; $('#sc' + i).oninput = upd; $('#ev' + i).oninput = upd })
}
function overlay(src, caption) { const o = $('#overlay'); o.hidden = false; o.querySelector('img').src = src; o.querySelector('p').textContent = caption; o.classList.remove('full') }
$('#overlay').onclick = e => { if (e.target.tagName === 'IMG') $('#overlay').classList.toggle('full'); else $('#overlay').hidden = true }
$('#prev').onclick = () => go(cur - 1); $('#next').onclick = () => go(cur + 1)
$('#reset').onclick = () => { tf = { s: 1, x: 0, y: 0 }; apply() }
$('#native').onclick = () => {
  const pane = document.querySelector('.pane'), img = pane.querySelector('img'); if (!img) return
  const r = pane.getBoundingClientRect(), shown = Math.min(r.width, r.height * img.naturalWidth / img.naturalHeight)
  tf.s = Math.max(1, img.naturalWidth / shown); tf.x = r.width / 2 * (1 - tf.s); tf.y = r.height / 2 * (1 - tf.s); apply()
}
$('#toggleRef').onclick = () => { showRef = !showRef; go(cur) }
document.querySelectorAll('input[name=mode]').forEach(r => r.onchange = () => {
  if (!M || state.pending) {
    document.querySelector('input[name=mode][value=' + mode + ']').checked = true
    return
  }
  mode = r.value
  $('#saved').textContent = mode === 'full' ? 'Private draft. Export when complete.' : 'Quick feedback goes to the local agent queue.'
  go(cur)
  checkRead()
})
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'Escape') $('#overlay').hidden = true })
// Motion: one clock for every video.
const vids = () => [...document.querySelectorAll('video')]
$('#play').onclick = () => { const vs = vids(), pause = !vs[0].paused; vs.forEach(v => pause ? v.pause() : v.play()); $('#play').textContent = pause ? 'Play both' : 'Pause' }
$('#seek').oninput = () => vids().forEach(v => { v.pause(); v.currentTime = v.duration * $('#seek').value / 1000 })
const step = d => vids().forEach(v => { v.pause(); v.currentTime = Math.max(0, v.currentTime + d / 30) })
$('#stepBack').onclick = () => step(-1); $('#stepFwd').onclick = () => step(1)
setInterval(() => { const v = vids()[0]; if (v && v.duration) { $('#clock').textContent = v.currentTime.toFixed(2) + ' / ' + v.duration.toFixed(2) + ' s'; if (!v.paused) $('#seek').value = v.currentTime / v.duration * 1000; vids().slice(1).forEach(o => { if (Math.abs(o.currentTime - v.currentTime) > .08) o.currentTime = v.currentTime }) } }, 100)
// Export: quick comments and a full review are different files and neither approves anything.
$('#exportBtn').onclick = () => {
  const full = mode === 'full', kind = full ? 'full-review' : 'quick-feedback'
  let body = { kind, packet: M.packet, exportedAt: new Date().toISOString(), approval: 'not given: the coordinator decides after the checks', reviewer: full ? state.reviewer : null,
    pairs: M.pairs.map(p => { const s = entries()[p.id] || {}; return { id: p.id, winner: s.vote || null, unlike: s.unlike || '', notes: s.notes || [], ...(full ? { reason: s.full?.reason || '', scores: s.full?.scores || {} } : {}) } }) }
  if (full && M.criteria) {
    const { vote, full: f } = S()
    const winner = ['Tie', 'Neither'].includes(vote) ? vote.toLowerCase() : vote
    const criteria = Object.fromEntries(M.criteria.map((key, i) => {
      const question = M.questions[i]
      return [key, { question, score: null, evidence: '', ...f.scores[question] }]
    }))
    body = { reviewer: state.reviewer, winner, reason: f.reason, criteria }
  }
  post('/export/' + (full ? 'full' : 'quick'), JSON.stringify(body)).catch(() => { $('#saved').textContent = 'Download only. Server export failed.' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 1)], { type: 'application/json' })); a.download = full ? 'review-answers.json' : 'feedback.json'; a.click()
}
