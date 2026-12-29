export function bindHelperControls(helper, group, pause, cancel, change, { iconOnly = false } = {}) {
  group.hidden = helper.stopping || !(helper.online || helper.lost || helper.doing)
  const action = helper.paused ? 'Resume' : 'Pause'
  pause.title = action + ' helper'
  pause.setAttribute('aria-label', pause.title)
  pause.onclick = () => change('helper', { paused: !helper.paused }, true)
  cancel.hidden = false
  cancel.disabled = false
  cancel.title = helper.doing ? 'Stop helper and discard current work' : 'Stop this helper run'
  const stop = !iconOnly && helper.doing ? 'Discard and cancel this task' : 'Stop helper'
  cancel.setAttribute('aria-label', stop)
  if (!iconOnly) cancel.textContent = helper.doing ? 'Discard and cancel' : stop
  cancel.onclick = () => {
    if (!helper.doing) return change('cancel', { stop: true }, true)
    if (confirm('Discard this unfinished work and cancel the task? The helper will stop. You earn no credits for discarded work.')) {
      return change('cancel', { stop: true }, true)
    }
  }
  return action
}
