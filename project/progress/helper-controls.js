export function bindHelperControls(helper, group, pause, cancel, change, { showIdleStop = false } = {}) {
  group.hidden = !helper.online
  const action = helper.paused ? 'Resume' : 'Pause'
  pause.title = action + ' helper'
  pause.setAttribute('aria-label', pause.title)
  pause.onclick = () => change('helper', { paused: !helper.paused }, true)
  cancel.hidden = !showIdleStop && !helper.doing
  cancel.disabled = !helper.doing
  cancel.title = helper.doing ? 'Stop helper and discard current work' : 'No active task to stop'
  cancel.setAttribute('aria-label', showIdleStop ? 'Stop helper' : 'Discard and cancel this task')
  cancel.onclick = () => {
    if (confirm('Discard this unfinished work and cancel the task? The helper will pause and this work earns no tokens.')) {
      change('cancel', {}, true)
    }
  }
  return action
}
