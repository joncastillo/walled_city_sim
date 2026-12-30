import { $, post } from './contributor.js'
import { workspaceTabs } from './workspace-tabs.js'
import './helper-setup.css'

export function helperSetup() {
  const dialog = $('setup-dialog')
  const connect = $('make-key')
  const details = $('setup-key')
  const code = $('shown-key')
  const copy = $('copy-key')
  const status = $('key-status')
  const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent
  let system = /win/i.test(platform) ? 'win' : /linux/i.test(platform) ? 'linux' : 'mac'
  let key = '', sample = false, request = 0
  const select = workspaceTabs($('setup-tabs'), mode => { system = mode; draw() })

  function draw() {
    select(system)
    $('setup-steps').setAttribute('aria-labelledby', system + '-tab')
    for (const part of dialog.querySelectorAll('[data-os]')) part.inert = !part.dataset.os.split(' ').includes(system)
    const windows = system === 'win'
    const origin = location.origin
    const command = 'mkdir -p ~/kowloon-helper && cd ~/kowloon-helper && curl -fsSL '
      + origin + '/contribute.py -o contribute.py && python3 contribute.py start --key '
    $('key-label').textContent = windows ? 'Key to paste into the starter' : 'Command to paste into your terminal'
    code.value = key ? windows ? key : sample ? 'Example: python3 contribute.py start --key DEMO-KEY' : command + key : ''
    details.hidden = !key
    connect.hidden = Boolean(key)
    $('key-replaces').hidden = Boolean(key)
    $('key-reminder').textContent = sample ? 'Preview only. Sign in on the live site to connect a computer.' : 'Keep this key private.'
    copy.textContent = 'Copy'
  }

  $('show-steps').onclick = () => dialog.showModal()
  connect.onclick = async () => {
    const ticket = ++request
    connect.disabled = true
    status.textContent = 'Creating your setup key...'
    try {
      const made = await post('key', {})
      if (ticket !== request) return
      if (typeof made.key !== 'string' || !made.key.trim()) throw Error('The service did not return a setup key. Try again.')
      key = made.key
      sample = made.sample === true
      draw()
      status.textContent = ''
      if (dialog.open) copy.focus()
    } catch (error) {
      if (ticket === request) status.textContent = error.message
    } finally {
      if (ticket === request) connect.disabled = false
    }
  }

  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(code.value)
      copy.textContent = 'Copied'
      status.textContent = ''
    } catch {
      code.focus()
      code.select()
      status.textContent = 'Copy the selected text using your device menu.'
    }
  }

  draw()
  return () => {
    request++
    key = ''
    sample = false
    status.textContent = ''
    connect.disabled = false
    if (dialog.open) dialog.close()
    draw()
  }
}
