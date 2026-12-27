export function bindHelperControls(helper, group, pause, cancel, change) {
  group.hidden = !helper.online
  const action = helper.paused ? 'Resume' : 'Pause'
  pause.title = action + ' helper'
  pause.setAttribute('aria-label', pause.title)
  pause.onclick = () => change('helper', { paused: !helper.paused }, true)
  cancel.hidden = !helper.doing
  cancel.title = 'Discard and cancel this task'
  cancel.setAttribute('aria-label', cancel.title)
  cancel.onclick = () => {
    if (confirm('Discard this unfinished work and cancel the task? The helper will pause and this work earns no tokens.')) {
      change('cancel', {}, true)
    }
  }
  return action
}
