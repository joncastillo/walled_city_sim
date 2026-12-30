// Shared keyboard and selection behavior. The page owns its routes and tab content.
export function workspaceTabs(list, select) {
  const tabs = [...list.querySelectorAll('[role="tab"][data-show]')]

  function activate(tab) {
    select(tab.dataset.show)
  }

  for (const tab of tabs) tab.addEventListener('click', () => activate(tab))
  list.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target)
    if (index < 0) return
    const next = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    tabs[next].focus()
    activate(tabs[next])
  })

  return mode => {
    for (const tab of tabs) {
      const current = tab.dataset.show === mode
      tab.setAttribute('aria-selected', String(current))
      tab.tabIndex = current ? 0 : -1
    }
  }
}
