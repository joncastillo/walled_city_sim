import { lastVisit, report, stoppedEarly, type Step, type Visit } from './debug-trail'

// Shows the notes of engine/debug-trail.ts to the person and sends them to the owner.
// The report goes to the game's server (tools-project/debug-report.js). It holds the steps of this visit and of
// the two before it, the names of the device and browser, and the graphics settings. See docs-project/debug-reports.md.

const SEND_TO = '/api/debug-report'

// The newest steps of a visit as lines of text, the last step at the bottom.
export function visitLines(visit: Visit, newest = 14) {
  const sizes = (step: Step) => step.meshMB === undefined ? ''
    : '  [' + step.meshes + ' meshes ' + step.meshMB + ' MB, pictures ' + step.pictureMB + ' MB]'
  return visit.steps.slice(-newest).map(step => (step.at / 1000).toFixed(1).padStart(6) + ' s  ' + step.step + sizes(step))
}

// Sends the report. Resolves to the short name the server gave it.
export async function sendReport() {
  const body = JSON.stringify(report())
  // keepalive lets a report leave even when the page ends right after. Browsers allow it for small bodies only.
  const answer = await fetch(SEND_TO, {
    method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: body.length < 60000 })
  if (!answer.ok) throw Error('The server answered ' + answer.status)
  return (await answer.json() as { id: string }).id
}

// Makes a button send the report and say how it went.
export function sendOnClick(button: HTMLButtonElement) {
  const label = button.textContent
  button.onclick = async () => {
    button.disabled = true
    button.textContent = 'Sending...'
    try {
      button.textContent = 'Sent, thank you. Report ' + await sendReport()
      setTimeout(() => {
        button.textContent = label
        button.disabled = false
      }, 20000)
    } catch {
      button.textContent = 'Could not send. Tap to try again.'
      button.disabled = false
    }
  }
}

// A "Send debug info" button for a screen where the game has stopped, such as a load that failed.
export function sendButton() {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'send-notes'
  button.textContent = 'Send debug info'
  sendOnClick(button)
  return button
}

// When the last visit was stopped by the phone or the browser, shows where it stopped, with a button to send the notes.
export function showLastStop(status: HTMLElement) {
  const last = lastVisit()
  if (!last || !stoppedEarly(last)) return
  // The page looks for a link or a label inside the status box, so this panel holds neither.
  // The button comes before the list: below it, an iPhone's screen cut the button off (2026-12-25).
  const panel = document.createElement('div'), lines = document.createElement('pre'), button = sendButton()
  panel.id = 'last-stop'
  const steps = visitLines(last)
  lines.textContent = steps.join('\n')
  panel.append('The last visit stopped during: ' + (last.steps[last.steps.length - 1]?.step ?? 'start-up'), button, lines)
  status.append(panel)
  // The newest step is at the bottom of the list, so the list opens there.
  lines.scrollTop = lines.scrollHeight
}
