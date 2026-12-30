import { anonymous } from './visit'
import { lastVisit, stoppedEarly } from '../../engine/debug-trail'
import { sendButton, showLastStop } from '../../engine/debug-send'

// Recovery must work even when accounts are offline. Ask for the signed-in
// account only on screens where there is something to diagnose.
export async function showOwnerDebug(status: HTMLElement, screen: 'loading' | 'blocked' | 'failure') {
  if (anonymous) return
  const last = screen !== 'failure' && lastVisit()
  const history = last && stoppedEarly(last)
  if (!history && screen === 'loading') return

  // A successful load or a newer error can replace this screen during the request.
  const marker = document.createComment('')
  status.append(marker)
  try {
    const response = await fetch('/api/contribute/me', { credentials: 'same-origin', cache: 'no-store' })
    if (!response.ok) return
    const account = await response.json()
    if (account?.admin !== true || account.name !== 'joncastillo') return
    if (marker.parentNode !== status || status.hidden || status.querySelector('.send-notes')) return
    if (history) showLastStop(status)
    else status.append(sendButton())
  } catch { /* Leave just the regular recovery controls. */ }
  finally { marker.remove() }
}
