// One card per object in the texture loop. Each log is progress/objects/<id>.json:
// { id, object, status: "queued" | "working" | "passed" | "reviewed" | "stopped", score, notes, passes: [{ n, score, note, image }] }
// Images live in public/progress/textures and are named obj-<id>-<name>.webp.
const logs = Object.values(import.meta.glob('./objects/*.json', { eager: true, import: 'default' }))
const label = { queued: 'Queued', working: 'In progress', passed: 'Legacy assessment', stopped: 'Needs work', reviewed: 'Visually reviewed' }

export function renderObjects(root) {
  root.textContent = ''
  if (!logs.length) { root.textContent = 'No objects logged yet.'; return }
  const order = ['working', 'queued', 'stopped', 'reviewed', 'passed']
  for (const log of logs.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.id.localeCompare(b.id))) {
    const card = document.createElement('article')
    card.className = 'mt-8'
    const head = document.createElement('h2')
    head.textContent = log.object + (log.score != null ? ' (' + (log.status === 'reviewed' ? 'visual review ' : 'diagnostic ') + log.score + ')' : '')
    const state = document.createElement('p')
    state.className = 'text-sm text-muted'
    state.textContent = label[log.status] + (log.notes ? '. ' + log.notes : '')
    card.append(head, state)
    const row = document.createElement('div')
    row.className = 'mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4'
    for (const pass of log.passes) {
      const cell = document.createElement('figure')
      const link = document.createElement('a')
      link.href = pass.image
      const img = document.createElement('img')
      img.loading = 'lazy'
      img.src = pass.image
      img.alt = log.object + ' pass ' + pass.n
      link.append(img)
      const cap = document.createElement('figcaption')
      cap.className = 'text-xs text-muted'
      cap.textContent = pass.n + (pass.score != null ? ': ' + pass.score : '') + (pass.note ? '. ' + pass.note : '')
      cell.append(link, cap)
      row.append(cell)
    }
    card.append(row)
    root.append(card)
  }
}
