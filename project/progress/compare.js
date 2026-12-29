import data from './compare-data.json'
import { crossfade } from './view-transition.js'

const root = document.getElementById('root')
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  for (const k of kids.flat()) n.append(k instanceof Node ? k : document.createTextNode(String(k)))
  return n
}
const crit = ['likeness', 'variation', 'construction', 'material', 'mapping', 'history', 'integration', 'use', 'tiers']
const frames = ['walk', 'close', 'grazing', 'group', 'night', 'low']
const label = { candidate: 'Candidate beat its baseline', baseline: 'Baseline won', tie: 'Tie', neither: 'Neither' }
const cls = { candidate: 'win', baseline: 'lose', tie: 'tie', neither: 'lose' }
const img = (src, cap) => el('figure', {}, el('a', { href: src, target: '_blank' }, el('img', { src, loading: 'lazy', alt: cap })), el('figcaption', {}, cap))
const base = id => './compare/' + id.id + '/'
const mins = s => (s / 60).toFixed(1) + ' min'
const tokens = t => (t / 1000).toFixed(0) + 'k'
const model = { sonnet: 'Sonnet Medium', fable: 'Fable Medium', astra: 'Astra Medium' }
const models = Object.keys(model)
const table = (...rows) => el('div', { class:'scroll' }, el('table', {}, ...rows))
const row = (tag, cells) => el('tr', {}, ...cells.map(value => el(tag, {}, value)))
const total = (key, test) => data.objects.filter(o => test(o.runs[key])).length
const runs = data.objects.map(o => o.runs.astra).filter(Boolean)
const intro = el('div', {},
  el('p', { class:'mt-3' }, 'One attempt per object from ' + data.baseline.slice(0,7) + '. Each reviewed attempt used the same photos, six camera views and lighting. Astra ran with three workers. Sonnet and Fable ran with five.'),
  el('p', { class:'mt-3' }, 'Each blind review compares one candidate with the original. The number scores the preferred image set, so an Original score belongs to the baseline. A candidate passes only if it wins and all nine ratings reach 4 out of 5.'),
  el('p', { class:'mt-3' }, 'Select a frame to compare it across models. Open an image to enlarge it.'))
function verdict(r) {
  if (!r) return 'Unreviewed'
  const name = {candidate:'Candidate', baseline:'Original', tie:'Tie', neither:'Neither'}[r.result]
  return el('span', {class:cls[r.result]}, name + ' / ' + r.score)
}
const summary = el('div', {},
  el('h2', {class:'mt-6'}, 'Blind reviews'),
  table(row('th', ['Object', ...Object.values(model)]),
    ...data.objects.map(o => row('td', [el('a', {href:'#obj'+o.id}, o.id+' '+o.name), ...models.map(k => verdict(o.runs[k]))])),
    row('td', ['Candidate wins', ...models.map(k => total(k,r=>r?.result==='candidate'))]),
    row('td', ['Passed all criteria', ...models.map(k => total(k,r=>r?.passesThreshold))])),
  el('p', {class:'mt-3'}, 'Scores use the mean of the nine ratings times 20. Small gaps are inconclusive. Several original reviews returned identical sets of ratings. Additional variant views were outside the blind packets.'))
root.replaceChildren(intro,summary)

for (const o of data.objects) {
  const d = base(o)
  const s = el('section', { class: 'obj', id: 'obj' + o.id }, el('h2', {}, o.id + '. ' + o.name))
  const photos = el('div', { class: 'grid3' })
  if (o.pubTarget) photos.append(img(d + 'target.webp', 'Target photo (published with permission or licence)'))
  if (o.pubRef) photos.append(img(d + 'reference.webp', 'Independent reference photo'))
  if (!o.pubTarget || !o.pubRef) photos.append(el('p', {}, (o.pubTarget ? '' : 'Target photo is kept local (rights). ') + (o.pubRef ? '' : 'Reference photo is kept local (rights).')))
  s.append(photos)
  s.append(el('h3', {}, 'Matched frames'))
  const strip = el('div',{class:'strip'})
  s.append(strip)
  const groups = frames.map(f => {
    const group = el('div',{class:'matched'},img(d+'baseline-'+f+'.webp','Original / '+f))
    for (const k of models) {
      if (o.runs[k]) group.append(img(d+k+'-'+f+'.webp',model[k]+' / '+f))
    }
    s.append(group)
    return group
  })
  for (const f of ['all',...frames]) {
    const button = el('button',{'aria-pressed':String(f==='all')},f)
    button.onclick = () => crossfade(() => {
      for (const b of strip.children) b.setAttribute('aria-pressed',String(b===button))
      groups.forEach((g,i)=>{ g.hidden = f!=='all' && frames[i]!==f })
    })
    strip.append(button)
  }
  for (const m of models) {
    const r = o.runs[m]
    if (!r) continue
    const xs = el('div', { class: 'grid3', style: 'margin-top:.5rem' })
    for (let i = 1; i <= r.extras; i++) xs.append(img(d + m + '-x' + i + '.webp', model[m] + ' close-up or variant view ' + i))
    s.append(el('h3', {}, model[m]),
      el('p', {}, el('span', { class: 'badge ' + cls[r.result] }, label[r.result]), ' score ' + r.score + ' | commit ' + r.commit + ' | ' + (r.seconds ? mins(r.seconds) : 'time unavailable') + (r.tokens ? ' | ' + tokens(r.tokens) + ' AI tokens' : '') + (r.toolCalls ? ' | '+r.toolCalls+' calls' : '') + ' | ' + r.checks + (r.passesThreshold ? ' | passes the guide bar' : ' | does not pass the guide bar')),
      r.letter ? el('p', {}, 'Blind packet ' + r.letter + ' = ' + model[m] + ', ' + (r.letter==='A'?'B':'A') + ' = original.') : '',
      el('p', {}, r.reason),
      table(el('tr', {}, ...crit.map(c => el('th', {}, c))), el('tr', {}, ...crit.map(c => el('td', {}, r.scores[c])))),
      el('details', {}, el('summary', {}, 'Reviewer evidence per question'), el('ul', {}, ...crit.map(c => el('li', {}, c + ': ' + r.evidence[c])))),
      r.note ? el('p', {}, 'Process note: ' + r.note) : '',
      el('p', {}, r.formalCheck),
      xs)
  }
  root.append(s)
}
root.append(el('section', {class:'obj'}, el('h2', {}, 'Run totals (Astra covers seven reviewed objects)'),
  table(row('th',['Measure',...Object.values(model)]),
    row('td',['Wall time','about 21 min','about 25 min',data.astraTime || 'Unavailable']),
    row('td',['Summed worker time','65.7 min','103.2 min',mins(runs.reduce((n,r)=>n+(r.seconds||0),0))]),
    row('td',['Worker AI tokens','728k','1,055k','Unavailable']),
    row('td',['Worker tool calls','696','935',runs.reduce((n,r)=>n+(r.toolCalls||0),0)]),
    row('td',['Estimated API cost','about $4.8','about $20.2',data.astraCost || 'Unavailable'])),
  el('p',{class:'mt-3'},'Local usage estimates include concurrent activity. The original shared setup cost about $8 and the original blind reviews cost about $4.6.'),
  el('p',{},'Review model: claude-opus-5-5. Candidate branches use compare/<model>-<id>. The study does not change the playable scene.')))
