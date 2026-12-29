// The cutout board on the Scoring tab: each reference photograph, the pieces cut from it, our render of each piece,
// its score and how much of the photograph is used up.
import { workflowPanel } from './workflow'
import { edition } from './editions'
import { wholeRating } from '../../tools/workflow/rating.js'

let target = null
function node(tag, classes, text) {
  const el = document.createElement(tag)
  el.className = classes
  if (text != null) el.textContent = text
  return el
}

async function json(url) {
  try {
    const found = await fetch(url, { cache: 'no-store' })
    return found.ok ? await found.json() : null
  } catch { return null }
}

// Live work is available only through the private scene database.
export function publicStudies(scene = edition?.id || 'north-block') {
  const base = import.meta.env.DEV ? '/progress/data/studies/' : '/progress/studies/'
  return json(base + 'studies' + (scene === 'north-block' ? '' : '-' + scene) + '.json')
}

let STALL = 3
const closed = s => !s.working && (s.state === 'processed')
const verdict = (s, passes) => s.state === 'stalled' ? 'Stalled / still open' : closed(s) ? 'Processed' + (s.finish_reason ? ' / ' + s.finish_reason : '')
  : s.approved ? 'Owner approval recorded' : passes ? 'Target reached / processing open' : ''

function picture(src, label, enlarge) {
  const figure = node('figure', 'min-w-0')
  if (src) {
    const button = node('button', 'zoom block w-full overflow-hidden rounded border border-line hover:border-amber')
    const img = new Image()
    img.src = src
    img.alt = label
    img.loading = 'lazy'
    img.className = 'aspect-square w-full bg-black object-contain'
    button.onclick = () => enlarge(label, [img.cloneNode()])
    button.append(img)
    figure.append(button)
  } else figure.append(node('div', 'grid aspect-square place-items-center rounded border border-dashed border-line text-xs text-muted', 'Not made yet'))
  figure.append(node('figcaption', 'mt-1 text-xs text-muted', label))
  return figure
}

function meter(part, tone) {
  const track = node('div', 'h-2 w-full overflow-hidden rounded bg-black/40'), bar = node('div', 'h-full ' + tone)
  bar.style.width = Math.max(0, Math.min(100, part)) + '%'
  track.append(bar)
  return track
}

// Which models made and graded a study. A study's own fields win over the edition's defaults.
function pills(study) {
  const models = edition?.models, row = node('div', 'mt-2 flex flex-wrap gap-1')
  const image = study.imageModel || models?.image?.[study.id]
  for (const [label, name] of [['Made by', study.maker || models?.maker],
    ['Checker', Number.isFinite(study.checked) && (study.checker || models?.checker)], ['Image model', image]])
    if (name) row.append(node('span', 'rounded-full border border-line px-2 py-0.5 text-xs text-muted', label + ': ' + name))
  return row
}

function card(study, n, enlarge) {
  const item = node('div', 'grid grid-cols-2 gap-3 border-t border-line py-3 sm:grid-cols-[1fr_1fr_1.4fr]')
  item.append(picture(study.cutout, n + '. Cutout', enlarge), picture(study.sample, 'Ours', enlarge))
  const side = node('div', 'col-span-2 sm:col-span-1')
  const grade = study.stale ? null : study.checked ?? (study.grader === 'independent' ? study.score : null)
  const grades = Object.entries(JSON.parse(study.grades || '{}'))
  const graded = Number.isFinite(grade)
  const passes = target != null && graded && grade >= target && grades.every(([,value]) => value >= 80)
  const top = node('div', 'flex items-baseline gap-2')
  top.append(node('strong', 'text-3xl ' + (passes ? 'text-emerald-300' : 'text-amber'), String(wholeRating(grade) ?? '--')),
    node('span', 'text-xs text-muted', graded ? '/ 100, checker' + (target == null ? '' : ', target ' + target) : 'Checker pending'))
  const state = verdict(study, passes) || (study.state === 'queued' ? 'Queued for retest' : study.working ? 'Being worked on' : 'Still open')
  side.append(top)
  if (study.diagnosis || study.escalations)
    side.append(node('div','text-xs text-amber', (study.diagnosis ? 'Diagnosis ' + study.diagnosis + ' / ' : '') +
      study.escalations + ' follow-up attempts'))
  if (grades.length) {
    const rubric = node('details','my-1 text-xs text-muted')
    rubric.append(node('summary','','Retained checker grades'))
    for (const [name,value] of grades)
      rubric.append(node('div',target != null && value < 80 ? 'text-rose-300' : '',name + ' ' + value + '/100'))
    side.append(rubric)
  }
  const best = wholeRating(study.best)
  if (!graded && study.candidate && best != null)
    side.append(node('div', 'text-xs text-muted', 'Best retained checker score ' + best))
  side.append(meter(graded ? grade : 0, passes ? 'bg-emerald-500' : 'bg-amber'),
    node('div', 'mt-2 text-xs text-muted', state + (study.tries ? ' / ' + study.tries + (study.tries === 1 ? ' try' : ' tries') : '')),
    node('div', 'mt-1 text-xs ' + (study.dry >= STALL ? 'text-rose-300' : 'text-muted'),
      'Checks without improvement: ' + (Number.isInteger(study.dry) ? study.dry + ' (limit ' + STALL + ')' : 'not recorded')),
    node('p', 'mt-1 text-sm', study.comment || ''), pills(study))
  item.append(side)
  if (study.vision_description) {
    const info = node('details','my-1 text-sm text-muted')
    info.append(node('summary','','Vision description'),node('div','',study.vision_description))
    item.append(info)
  }
  return item
}

function photoGroup(studies, enlarge, shown) {
  const done = studies.filter(closed).length, part = Math.round(done / studies.length * 100)
  const section = node('article', 'mb-6 rounded-lg border border-line bg-panel p-4')
  const head = node('div', 'flex flex-wrap items-baseline gap-x-3')
  head.append(node('h3', 'text-base font-medium', studies[0].photoName || 'Reference'),
    node('span', 'text-xs text-muted', [...new Set(studies.map(s => s.object))].join(', ')),
    node('span', 'ml-auto text-sm text-amber', (studies[0].saturated ? 'Saturated' : 'Saturation unconfirmed') + ' / ' + part + '% processed (' + done + ' of ' + studies.length + ' cutouts)'))
  section.append(head, meter(part, 'bg-emerald-500'))
  const body = node('div', 'mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]')
  const main = node('div', 'self-start lg:sticky lg:top-4'), frame = node('div', 'relative overflow-hidden')
  if (studies[0].photo) {
    const img = new Image()
    img.src = studies[0].photo
    img.alt = studies[0].photoName || 'Main photo'
    img.className = 'w-full cursor-zoom-in rounded border border-line'
    img.onclick = () => enlarge(img.alt, [img.cloneNode()])
    frame.append(img)
  }
  studies.forEach((study, i) => {
    if (!Array.isArray(study.box)) return
    const mark = node('span', 'pointer-events-none absolute border-2 ' + (closed(study) ? 'border-emerald-400' : 'border-amber'))
    const [x, y, w, h] = study.box
    Object.assign(mark.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' })
    mark.append(node('b', 'absolute left-0 top-0 bg-black/80 px-1 text-xs', String(i + 1)))
    frame.append(mark)
  })
  main.append(frame, node('div', 'mt-1 text-xs text-muted', 'Main photo. Green boxes are finished, amber still open.'))
  const cards = node('div', '')
  studies.forEach((study, i) => { if (shown(study)) cards.append(card(study, i + 1, enlarge)) })
  body.append(main, cards)
  section.append(body)
  return section
}

export async function renderStudies(box, enlarge) {
  const scene = edition?.id || 'north-block'
  const panel = node('section', 'mb-6')
  const cards = node('section', '')
  box.replaceChildren(panel, cards)
  const data = import.meta.env.DEV && await json('/__scene/report?scene=' + encodeURIComponent(scene))
  if (data?.counts && data.scenes.length) {
    return workflowPanel(panel, data, json, rows => {
      target = rows.refine_settings.require_target ? rows.refine_settings.quality_target : null
      STALL = rows.refine_settings.stall_limit
      draw(cards, rows.studies, enlarge)
    })
  }
  const snapshot = await json('/progress/scene-counts.json')
  if (snapshot?.[scene]) workflowPanel(panel, { counts: snapshot[scene] })
  const historical = await publicStudies()
  draw(cards, historical?.map(s => s.checkerBest != null ? s : {
    ...s, dry:null, tries:null, state:s.state === 'done' ? 'open' : s.state,
  }), enlarge)
}

function draw(box, studies, enlarge) {
  box.replaceChildren(node('h2', 'mt-2 mb-2 text-lg font-medium', 'Reference cutouts'))
  if (!studies?.length) {
    return box.append(node('p', 'text-sm text-muted', 'No matching cutouts.'))
  }
  // Current work at the top; everything finished with sits under Done at the bottom.
  const open = studies.filter(s => !closed(s)), done = studies.filter(closed)
  box.append(node('h3', 'mt-2 mb-2 text-lg font-medium', 'In progress (' + open.length + ')'))
  // What the agents have in hand right now goes first (a study carries working: true while it is being worked on).
  const now = studies.filter(s => s.working)
  const current = node('section', 'mb-6 rounded-lg border border-amber bg-panel p-4')
  current.append(node('h3', 'text-base font-medium', now.length ? 'Being worked on now (' + now.length + ')' : 'Nothing is being worked on right now'))
  now.forEach((study, i) => {
    current.append(node('div', 'mt-3 text-sm text-muted', (study.photoName || 'Reference') + ': ' + study.object), card(study, i + 1, enlarge))
  })
  box.append(current)
  const groups = new Map()
  for (const study of studies) groups.set(study.photoName, [...(groups.get(study.photoName) || []), study])
  const list = shown => [...groups.values()].filter(group => group.some(shown)).map(group => photoGroup(group, enlarge, shown))
  box.append(...list(s => !closed(s)))
  box.append(node('h3', 'mt-8 mb-2 text-lg font-medium', 'Done (' + done.length + ')'), ...list(closed))
}
