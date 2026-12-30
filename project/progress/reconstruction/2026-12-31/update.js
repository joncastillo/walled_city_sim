import { workspaceTabs } from '../../workspace-tabs.js'
import { updateMedia } from './update-media.js'

updateMedia()

const list = document.querySelector('[role="tablist"]')
const panels = [...document.querySelectorAll('[role="tabpanel"]')]
const select = workspaceTabs(list, name => {
  if (location.hash !== '#' + name) history.pushState(null, '', '#' + name)
  showCurrent()
})

function showCurrent() {
  const active = panels.find(panel => '#' + panel.id === location.hash) ?? panels[0]
  for (const panel of panels) panel.hidden = panel !== active
  select(active.id)
}

// The shaded part of each cell uses the same 0 to 25 percent scale in both columns.
for (const cell of document.querySelectorAll('.scores td')) {
  const width = Math.min(100, parseFloat(cell.textContent) * 4)
  cell.style.background = `linear-gradient(to right, currentColor ${width}%, transparent ${width}%) left bottom / 100% 2px no-repeat`
}

showCurrent()
// Starting another history navigation during the incoming page transition can abort the first one.
list.style.visibility = 'hidden'
list.hidden = false
requestAnimationFrame(async () => {
  await document.activeViewTransition?.finished
  list.style.removeProperty('visibility')
})
window.addEventListener('hashchange', showCurrent)
window.addEventListener('popstate', showCurrent)
