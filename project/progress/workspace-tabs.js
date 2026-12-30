// Shared keyboard and selection behavior. The page owns its routes and tab content.
export function workspaceTabs(list, select) {
  // Some lists change as drafts arrive and answers are sent.
  const tabs = () => [...list.querySelectorAll('[role="tab"][data-show]')]
  list.addEventListener('click', event => {
    const tab = event.target.closest('[role="tab"][data-show]')
    if (tab && tab.closest('[role="tablist"]') === list) select(tab.dataset.show)
  })
  list.addEventListener('keydown', event => {
    const current = tabs()
    const index = current.indexOf(event.target)
    if (index < 0) return
    const next = {
      ArrowLeft: (index + current.length - 1) % current.length,
      ArrowRight: (index + 1) % current.length,
      Home: 0,
      End: current.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    current[next].focus()
    select(current[next].dataset.show)
  })

  return mode => {
    for (const tab of tabs()) {
      const current = tab.dataset.show === mode
      tab.setAttribute('aria-selected', String(current))
      tab.tabIndex = current ? 0 : -1
    }
  }
}

// For local tabs, each button's data-show names one panel in the same stack.
// Keep every panel in layout so the tallest sets the height. Only the active
// panel can receive focus or be read by assistive technology.
export function tabbedViews(list, stack) {
  const pairs = [...list.querySelectorAll('button[data-show]')].map(button => {
    const panel = [...stack.children].find(child => child.id === button.dataset.show)
    if (!panel) throw Error('Missing tab panel ' + button.dataset.show)
    button.id ||= panel.id + '-tab'
    button.setAttribute('role', 'tab')
    button.setAttribute('aria-controls', panel.id)
    panel.setAttribute('role', 'tabpanel')
    panel.setAttribute('aria-labelledby', button.id)
    return { button, panel }
  })
  list.setAttribute('role', 'tablist')
  stack.classList.add('tab-stack')
  const highlight = workspaceTabs(list, show)

  function show(id) {
    highlight(id)
    for (const { panel } of pairs) {
      panel.inert = panel.id !== id
      if (!panel.inert) panel.scrollTop = 0
    }
  }
  show(pairs.find(({ panel }) => !panel.inert)?.panel.id || pairs[0].panel.id)
  return show
}
