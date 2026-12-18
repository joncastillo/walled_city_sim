import data from './compare-data.json'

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
const model = { sonnet: 'Sonnet Medium', fable: 'Fable Medium' }

const intro = el('div', {},
  el('p', { class: 'mt-3' }, 'Ten queue objects, one attempt each, run first by Sonnet Medium and then by Fable Medium, both from baseline commit ' + data.baseline.slice(0, 7) + '. Same photos, camera, lighting, tools and attempt budget. Nothing is merged or deployed.'),
  el('h2', { class: 'mt-6' }, 'How to read this page'),
  el('ul', { class: 'mt-2 list-disc pl-6' },
    el('li', {}, 'Each run was reviewed blind by a separate agent (claude-opus-5-5) in its own packet: that run\'s baseline against its candidate, positions randomised, author hidden. The two models were not compared head to head in one packet.'),
    el('li', {}, 'The score is the average of nine 0-5 questions times 20, for the option the reviewer preferred. When the baseline won, the score describes the baseline, not the candidate.'),
    el('li', {}, 'The guide passes a candidate only when it wins and every question is 4 or more. Nothing reached that bar.'),
    el('li', {}, 'Many packets show identical score lists for both models. The reviewer may have reused numbers for the shared baseline or between packets. Treat small differences as noise.'),
    el('li', {}, 'Reviewers saw only the six standard frames. Variant views and close-ups below were not in the blind packets.'),
    el('li', {}, 'Photos marked local-only are not published here. Baseline and candidate game captures are shown for every object.'),
    el('li', {}, 'Cost: the harness gave no dollars per object. Tokens, tool calls and wall time per object are shown. Whole-run API-equivalent cost is in the summary.')))

const tally = { sonnet: { candidate: 0, baseline: 0, tie: 0, neither: 0 }, fable: { candidate: 0, baseline: 0, tie: 0, neither: 0 } }
for (const o of data.objects) for (const m of ['sonnet', 'fable']) tally[m][o.runs[m].result]++
const summary = el('div', {},
  el('h2', { class: 'mt-6' }, 'Summary'),
  el('table', {}, el('tr', {}, ...['Object', 'Sonnet result', 'Sonnet score', 'Fable result', 'Fable score'].map(h => el('th', {}, h))),
    ...data.objects.map(o => el('tr', {},
      el('td', {}, el('a', { href: '#obj' + o.id }, o.id + ' ' + o.name)),
      el('td', {}, label[o.runs.sonnet.result]), el('td', {}, o.runs.sonnet.score),
      el('td', {}, label[o.runs.fable.result]), el('td', {}, o.runs.fable.score))),
    el('tr', {}, el('td', {}, 'Candidate beat baseline'), el('td', {}, tally.sonnet.candidate + ' of 10'), el('td', {}), el('td', {}, tally.fable.candidate + ' of 10'), el('td', {})),
    el('tr', {}, el('td', {}, 'Passed the guide bar'), el('td', {}, '0 of 10'), el('td', {}), el('td', {}, '0 of 10'), el('td', {}))),
  el('p', { class: 'mt-3' }, 'Whole-run time and cost are listed under Run totals at the bottom.'))

root.textContent = ''
root.append(intro, summary)

for (const o of data.objects) {
  const d = base(o)
  const s = el('section', { class: 'obj', id: 'obj' + o.id }, el('h2', {}, o.id + '. ' + o.name))
  const photos = el('div', { class: 'grid3' })
  if (o.pubTarget) photos.append(img(d + 'target.webp', 'Target photo (published with permission or licence)'))
  if (o.pubRef) photos.append(img(d + 'reference.webp', 'Independent reference photo'))
  if (!o.pubTarget || !o.pubRef) photos.append(el('p', {}, (o.pubTarget ? '' : 'Target photo is kept local (rights). ') + (o.pubRef ? '' : 'Reference photo is kept local (rights).')))
  s.append(photos)
  s.append(el('h3', {}, 'Matched frames'))
  for (const f of frames) {
    s.append(el('div', { class: 'grid3', style: 'margin-top:.5rem' },
      img(d + 'baseline-' + f + '.webp', 'Baseline ' + f),
      img(d + 'sonnet-' + f + '.webp', 'Sonnet ' + f),
      img(d + 'fable-' + f + '.webp', 'Fable ' + f)))
  }
  for (const m of ['sonnet', 'fable']) {
    const r = o.runs[m]
    const xs = el('div', { class: 'grid3', style: 'margin-top:.5rem' })
    for (let i = 1; i <= r.extras; i++) xs.append(img(d + m + '-x' + i + '.webp', model[m] + ' close-up or variant view ' + i))
    s.append(el('h3', {}, model[m]),
      el('p', {}, el('span', { class: 'badge ' + cls[r.result] }, label[r.result]), ' score ' + r.score + ' | commit ' + r.commit + ' | ' + mins(r.seconds) + ' | ' + tokens(r.tokens) + ' tokens | ' + r.toolCalls + ' tool calls | checks run by the worker: ' + r.checks + (r.passesThreshold ? ' | passes the guide bar' : ' | does not pass the guide bar')),
      el('p', {}, 'Reviewer: ' + r.reason),
      el('table', {}, el('tr', {}, ...crit.map(c => el('th', {}, c))), el('tr', {}, ...crit.map(c => el('td', {}, r.scores[c])))),
      el('details', {}, el('summary', {}, 'Reviewer evidence per question'), el('ul', {}, ...crit.map(c => el('li', {}, c + ': ' + r.evidence[c])))),
      r.note ? el('p', {}, 'Process note: ' + r.note) : '',
      el('p', {}, r.formalCheck),
      xs)
  }
  root.append(s)
}
root.append(el('section', { class: 'obj' }, el('h2', {}, 'Run totals'),
  el('table', {}, el('tr', {}, ...['', 'Sonnet Medium', 'Fable Medium'].map(h => el('th', {}, h))),
    el('tr', {}, el('td', {}, 'Wall time, ten objects'), el('td', {}, 'about 21 min (waves of five, one shared GPU)'), el('td', {}, 'about 25 min')),
    el('tr', {}, el('td', {}, 'Summed worker time'), el('td', {}, '65.7 min'), el('td', {}, '103.2 min')),
    el('tr', {}, el('td', {}, 'Worker tokens (as reported)'), el('td', {}, '728k'), el('td', {}, '1,055k')),
    el('tr', {}, el('td', {}, 'Worker tool calls'), el('td', {}, '696'), el('td', {}, '935')),
    el('tr', {}, el('td', {}, 'API-equivalent cost, estimate'), el('td', {}, 'about $4.8 (also includes coordinator activity in that window)'), el('td', {}, 'about $20.2'))),
  el('p', { class: 'mt-3' }, 'Dollar figures are differences in the local usage report between checkpoints, not per-object bills. Shared work before the runs (photo selection, baseline captures) cost about $8 and is not split by model. The ten blind reviews used claude-opus-5-5 and cost about $4.6.'),
  el('p', {}, 'Branches: compare/sonnet-<id> and compare/fable-<id>, from ' + data.baseline.slice(0, 7) + '. pending.md and done.md are unchanged. Nothing is merged or deployed.')))
