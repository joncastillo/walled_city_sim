// Reusable human review page. Served by blind-server.mjs; reads /manifest.json built from a packet folder.
// Quick comments are guidance only. A full review is a separate export. Nothing here approves a change.
const $ = s => document.querySelector(s)
let M, state, cur = 0, tf = { s: 1, x: 0, y: 0 }, showRef = true, mode = 'quick'
const store = () => 'visual-review:' + M.packet
const isVideo = f => /\.(mp4|webm)$/i.test(f)
const defaultQuestions = ['Scale and proportion', 'Material and surface', 'Light and shadow', 'Wear and variation', 'No visible artefacts']

fetch('/manifest.json').then(r => r.json()).then(m => {
  M = m
  state = JSON.parse(localStorage.getItem(store()) || 'null') || { reviewer: '', pairs: {} }
  $('#title').textContent = M.title
  $('#list').innerHTML = M.pairs.map((p, i) => '<a data-i="' + i + '">' + p.title + '</a>').join('')
  $('#list').onclick = e => { if (e.target.dataset.i) go(+e.target.dataset.i) }
  $('#refs').innerHTML = M.refs.map(r => '<figure><img src="/files/' + r.file + '" title="' + r.name + '"><figcaption>' + r.name + '</figcaption></figure>').join('')
  $('#refs').hidden = !M.refs.length
  document.querySelectorAll('#refs img').forEach(i => i.onclick = () => overlay(i.src, i.title))
  go(0)
})

const P = () => M.pairs[cur]
const S = () => state.pairs[P().id] ||= { vote: '', unlike: '', notes: [], full: { winner: '', reason: '', scores: {} } }
function save() {
  localStorage.setItem(store(), JSON.stringify(state))
  fetch('/draft', { method: 'POST', body: JSON.stringify({ packet: M.packet, savedAt: new Date().toISOString(), state }) }).then(() => { $('#saved').textContent = 'Draft saved ' + new Date().toLocaleTimeString() }).catch(() => { $('#saved').textContent = 'Saved in this browser only' })
  progress()
}
function progress() {
  const done = M.pairs.filter(p => state.pairs[p.id]?.vote).length
  $('#progress').textContent = done + ' of ' + M.pairs.length + ' judged'
  document.querySelectorAll('#list a').forEach((a, i) => { a.classList.toggle('done', !!state.pairs[M.pairs[i].id]?.vote); a.classList.toggle('cur', i === cur) })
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
function wire(pane) {
  let down = null
  pane.addEventListener('wheel', e => {
    e.preventDefault()
    const r = pane.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, k = e.deltaY < 0 ? 1.2 : 1 / 1.2, ns = Math.max(1, Math.min(16, tf.s * k))
    tf.x = mx - (mx - tf.x) * ns / tf.s; tf.y = my - (my - tf.y) * ns / tf.s; tf.s = ns
    if (tf.s === 1) { tf.x = 0; tf.y = 0 }
    apply()
  }, { passive: false })
  pane.addEventListener('mousedown', e => { down = { x: e.clientX, y: e.clientY, tx: tf.x, ty: tf.y, moved: false } })
  addEventListener('mousemove', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 4) down.moved = true; if (down.moved) { tf.x = down.tx + dx; tf.y = down.ty + dy; apply() } })
  pane.addEventListener('mouseup', e => {
    const d = down; down = null
    if (!d || d.moved) return
    const r = pane.getBoundingClientRect(), x = ((e.clientX - r.left - tf.x) / tf.s) / r.width, y = ((e.clientY - r.top - tf.y) / tf.s) / r.height
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    const text = prompt('Note for ' + pane.dataset.side + ' at this spot (what looks wrong or unlike the reference):')
    if (!text) return
    const v = pane.querySelector('video')
    S().notes.push({ view: P().id, side: pane.dataset.side, x: +x.toFixed(4), y: +y.toFixed(4), zoom: +tf.s.toFixed(2), clipTime: v ? +v.currentTime.toFixed(3) : null, text })
    save(); drawNotes()
  })
  addEventListener('mouseup', () => { down = null })
}
function drawNotes() {
  document.querySelectorAll('.dot').forEach(d => d.remove())
  const s = S()
  s.notes.forEach((n, i) => { const pane = document.querySelector('.pane[data-side="' + n.side + '"] .inner'); if (!pane) return; const d = document.createElement('span'); d.className = 'dot'; d.textContent = i + 1; d.style.left = n.x * 100 + '%'; d.style.top = n.y * 100 + '%'; pane.append(d) })
  $('#notes').innerHTML = s.notes.map((n, i) => '<div class="note"><b>' + (i + 1) + ' ' + n.side + '</b><input type="text" value="' + n.text.replace(/"/g, '&quot;') + '" data-i="' + i + '"><button data-del="' + i + '">x</button></div>').join('')
  $('#notes').querySelectorAll('input').forEach(inp => inp.oninput = () => { s.notes[+inp.dataset.i].text = inp.value; save() })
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
document.querySelectorAll('input[name=mode]').forEach(r => r.onchange = () => { mode = r.value; fullPanel() })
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
  const body = { kind, packet: M.packet, exportedAt: new Date().toISOString(), approval: 'not given: the coordinator decides after the checks', reviewer: state.reviewer || null,
    pairs: M.pairs.map(p => { const s = state.pairs[p.id] || {}; return { id: p.id, winner: s.vote || null, unlike: s.unlike || '', notes: s.notes || [], ...(full ? { reason: s.full?.reason || '', scores: s.full?.scores || {} } : {}) } }) }
  fetch('/export/' + (full ? 'full' : 'quick'), { method: 'POST', body: JSON.stringify(body, null, 1) }).then(() => { $('#saved').textContent = 'Exported ' + new Date().toLocaleTimeString() })
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 1)], { type: 'application/json' })); a.download = full ? 'review-answers.json' : 'feedback.json'; a.click()
}
