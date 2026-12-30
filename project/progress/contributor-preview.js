import before from './contribution-images/bunk-before.webp'
import after from './contribution-images/bunk-middle.webp'

const account = {
  name: 'preview-builder',
  shown: 'Preview Builder',
  nick: 'Preview Builder',
  pic: 'face:f21',
  earned_tokens: { earned: 420, left: 420, spent: 0, owned: [] },
  coins: { left: 12, owned: [] },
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
const totals = { tokens: 24800, accepted: 1, usd: .42, tasks: 1 }
const generation = {
  before, after, before_score: 66, score: 82, username: account.shown,
  title: submitted.title, model: submitted.model, at: submitted.at,
}

export function previewCall(path, options) {
  if (options.method && options.method.toUpperCase() !== 'GET') {
    throw new Error('Changes are disabled in the sample workspace.')
  }
  const url = new URL(path, 'https://example.invalid/')
  switch (url.pathname) {
    case '/me': return account
    case '/queue': return {
      waiting: tasks.length, open: tasks, picks: [], limited: [], motions: [],
      helper: { mode: 'auto', online: false, reserves: [0, 25, 50, 75], reserve: 25, weekly_cap: 1000000 },
    }
    case '/mine/work': return { work: [submitted], more: false }
    case '/mine': return {
      sums: { day: { tokens: 0, accepted: 0, usd: 0, tasks: 0 }, month: totals, year: totals, all: totals },
      models: [{ ...totals, model: 'Codex' }],
      days: [{ ...totals, model: 'Codex', day: '2026-12-29' }],
      hardware: { os: 'Linux', cores: 8, ram: 16, disk: 80, programs: ['Codex'] },
    }
    case '/community': return {
      rows: [{
        title: submitted.title, key: 'sample-bunk', place: "Mei's room", kind: 'Rendering',
        status: 'Reviewed', references: [], generations: [generation],
      }],
      more: false, limit: 10,
    }
    case '/community/history': return { generations: [], more: false }
    case '/flags': return { mine: [], counts: {} }
    case '/chat': return { channel: url.searchParams.get('channel'), messages: [], newest: {} }
    case '/task-counts': return { waiting: tasks.length }
    default: return {}
  }
}
