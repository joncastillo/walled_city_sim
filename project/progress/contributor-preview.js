import before from './contribution-images/bunk-before.webp'
import after from './contribution-images/bunk-middle.webp'

const previewDeadline = new Date(Date.now() + 6 * 3600000).toISOString()
const account = {
  name: 'preview-builder',
  shown: 'Preview Builder',
  nick: 'Preview Builder',
  pic: 'face:f21',
  earned_tokens: { welcome: 500, interactive: 20, earned: 1770, left: 420, spent: 1350,
    owned: ['face:f201', 'background:rainy-alley', 'colour:#55c7ae'] },
  coins: { left: 12, owned: ['emblem-lantern'] },
}
const submitted = {
  id: 'sample-bunk',
  kind: 'token',
  at: '2026-12-29T12:00:00Z',
  title: "Mosquito net on Mei's bunk",
  state: 'accepted',
  tokens: 24800,
  model: 'Codex',
  previous: before,
  current: after,
  before_score: 66,
  result_score: 82,
  text: 'Added a mosquito net tied at the bedpost and checked the view from the doorway.',
}
const tasks = [
  { id: 'sample-sign', title: 'Paint a noodle shop sign', brief: 'Rebuild the shop sign using the reference photo.', kind: 'rendering' },
  { id: 'sample-crates', title: 'Stack crates beside a doorway', brief: 'Render a small stack that leaves the lane clear.', kind: 'rendering' },
  { id: 'sample-lamp', title: 'Fit the stairwell lamp', brief: 'Check the placement and nighttime light spill.', kind: 'rendering' },
].map(task => ({ ...task, fits: true, needs: 'any' }))
// The read-only preview shows a fortnight, including days with no activity.
const samples = [2, 0, 1, 4, 3, 0, 5, 3, 0, 2, 6, 3, 5, 2].map((tasks, i) => ({
  day: '2026-12-' + (29 - i), model: i % 3 ? 'Codex' : 'Claude Sonnet',
  tokens: 12400 * tasks, accepted: 12400 * Math.max(0, tasks - (i % 2)), usd: .21 * tasks, tasks,
})).filter(day => day.tasks)
function sum(days) {
  const totals = { tokens: 0, accepted: 0, usd: 0, tasks: 0 }
  for (const row of days) for (const key of Object.keys(totals)) totals[key] += row[key]
  return totals
}
const totals = sum(samples)
const generation = {
  before, after, before_score: 66, score: 82, username: account.name,
  title: submitted.title, model: submitted.model, at: submitted.at,
}

// These examples live only in the preview tab. No account or task is changed.
const versions = ['Mosquito net', 'Iron frame', 'Pillow cover', 'Rail joints', 'Bedding', 'Lower bunk']
const work = Array.from({ length: 72 }, (_, index) => {
  if (index === 0) return submitted
  const part = versions[index % versions.length]
  const pass = 1 + Math.floor(index / versions.length)
  return {
    ...submitted, id: 'sample-' + index, title: part + ' on Mei\'s bunk, pass ' + pass,
    at: new Date(Date.parse(submitted.at) - index * 43200000).toISOString(),
    model: index % 2 ? 'Claude Sonnet' : 'Codex',
    text: 'Sample review of the ' + part.toLowerCase() + '. Compare the two views of the bunk.',
  }
})
const reviews = work.slice(0, 10).map((item, index) => ({
  id: 'draft-' + index, title: item.title, stage: 'accuracy', preview: index % 2 ? before : after,
  until: previewDeadline, media: 'image/webp',
  choices: [['yes', 'Looks accurate'], ['change', 'Needs a correction'], ['unsure', 'Not sure']],
  draft: 'Sample draft. Check the ' + versions[index % versions.length].toLowerCase() + ' against the earlier version.',
}))

function sampleResponse(id, body) {
  const index = reviews.findIndex(item => item.id === id)
  if (index < 0) throw Error('This sample has closed.')
  const [review] = reviews.splice(index, 1)
  if (body.choice === 'change') {
    reviews.push({ ...review, id: id + '-next', stage: 'changes',
      choices: [['1', 'Adjust shape'], ['2', 'Refine materials'], ['3', 'Add detail']] })
  }
  account.earned_tokens.earned += 10
  account.earned_tokens.interactive += 10
  account.earned_tokens.left += 10
  return { credits: 10 }
}

export function previewCall(path, options) {
  if (path === 'key' && options.method === 'POST') return { key: 'DEMO-KEY', sample: true }
  if (options.method === 'POST' && path.startsWith('question/draft-')) {
    return sampleResponse(path.split('/')[1], JSON.parse(options.body))
  }
  if (options.method && options.method.toUpperCase() !== 'GET') {
    throw new Error('Changes are disabled in the sample workspace.')
  }
  const url = new URL(path, 'https://example.invalid/')
  const start = Number(url.searchParams.get('from')) || 0
  switch (url.pathname) {
    case '/me': return account
    case '/queue': return {
      waiting: tasks.length, pending_reviews: reviews.length, open: tasks, picks: [], limited: [], motions: [],
      helper: { mode: 'auto', online: false, reserves: [0, 10, 25, 50], reserve: 25, weekly_cap: 1000000, selected_models: ['sonnet', 'codex'] },
    }
    case '/mine/work': return { work: work.slice(start, start + 50), more: start + 50 < work.length }
    case '/mine': return {
      sums: { day: { tokens: 0, accepted: 0, usd: 0, tasks: 0 }, month: totals, year: totals, all: totals },
      models: ['Codex', 'Claude Sonnet'].map(model => ({ model, ...sum(samples.filter(day => day.model === model)) })),
      days: samples,
      hardware: { os: 'Linux', cores: 8, ram: 16, disk: 80, programs: ['Codex'] },
    }
    case '/community': {
      const limit = Number(url.searchParams.get('limit')) || 10
      const filter = field => url.searchParams.get(field)?.trim().toLowerCase() || ''
      const matches = work.filter(item => item.title.toLowerCase().includes(filter('metadata'))
        && account.name.toLowerCase().includes(filter('username')))
      const rows = matches.slice(start, start + limit).map(item => ({
        title: item.title, key: item.id, place: "Mei's room", kind: 'Rendering',
        status: 'Reviewed', references: [], generations: [{ ...generation, model: item.model, at: item.at }],
      }))
      return { rows, more: start + limit < matches.length, limit }
    }
    case '/community/history': return { generations: [], more: false }
    case '/question/inbox': return { questions: reviews.map(item => ({ ...item, now: new Date().toISOString() })) }
    case '/board': return { rows: [
      { ...account, tokens: totals.accepted, tasks: totals.tasks, photos: 1, notes: 0 },
    ] }
    case '/people/preview-builder': return { ...account, totals: [], models: [], work: [submitted] }
    case '/flags': return { mine: [], counts: {} }
    case '/chat': return { channel: url.searchParams.get('channel'), messages: [], newest: {} }
    case '/task-counts': return { waiting: tasks.length }
    default: return {}
  }
}
