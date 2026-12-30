// Shared native dialogs. The browser handles focus, Escape and returning to the opener.
import { make } from './contributor.js'

function button(label, style, type = 'button') {
  return Object.assign(make('button', style, label), { type })
}

function heading(dialog, text) {
  const title = make('h2', 'flex-1 text-lg leading-tight sm:text-xl', text)
  title.id = dialog.id + '-title'
  dialog.setAttribute('aria-labelledby', title.id)
  return title
}

function shell(id, width) {
  const dialog = make('dialog', 'settings-pane m-auto')
  dialog.id = id
  dialog.style.width = 'min(94vw, ' + width + 'rem)'
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  document.body.append(dialog)
  return dialog
}

// For a static popup, give <dialog> a data-title and one content element.
export function preparePopup(dialog) {
  if (dialog.classList.contains('info-popup')) return dialog
  const header = make('header', 'popup-heading')
  const close = button('Close', 'ghost')
  close.autofocus = true
  close.onclick = () => dialog.close()
  header.append(heading(dialog, dialog.dataset.title), close)
  dialog.classList.add('settings-pane', 'info-popup')
  dialog.prepend(header)
  return dialog
}

export function showInfo({ id, title, body, width = 32 }) {
  if (document.getElementById(id)) return
  const dialog = shell(id, width)
  dialog.dataset.title = title
  dialog.append(body)
  preparePopup(dialog).showModal()
}

// An editor owns one draft. Saving locks its controls until the request settles.
// A failed save leaves both the draft and the message inside the dialog.
export function editPopup({ id, title, body, save, reset, width = 32 }) {
  if (document.getElementById(id)) return
  const dialog = shell(id, width)
  const form = make('form', 'flex min-h-0 flex-col')
  const head = heading(dialog, title)
  head.classList.add('shrink-0', 'px-4', 'pt-4', 'pb-3', 'sm:px-6')
  const scroll = make('div', 'min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6')
  scroll.append(body)
  const footer = make('div', 'settings-footer')
  const status = make('p', 'mt-0 text-sm text-orange-200 empty:hidden')
  status.id = id + '-status'
  status.setAttribute('role', 'status')
  const actions = make('div', 'flex flex-wrap items-center justify-end gap-x-2 gap-y-1')
  if (reset) {
    const restore = button('Reset to defaults', 'reset-action')
    restore.id = 'reset-' + id
    restore.onclick = () => {
      reset()
      status.textContent = 'Defaults restored. Save to apply them.'
    }
    actions.append(restore)
  }
  const cancel = button('Cancel', 'ghost')
  cancel.id = 'close-' + id
  cancel.onclick = () => dialog.close()
  const submit = button('Save and close', 'action', 'submit')
  actions.append(cancel, submit)
  footer.append(status, actions)
  form.append(head, scroll, footer)
  dialog.append(form)

  function saving(active) {
    form.setAttribute('aria-busy', String(active))
    body.inert = active
    for (const control of actions.children) control.disabled = active
  }
  dialog.oncancel = event => { if (submit.disabled) event.preventDefault() }
  form.onsubmit = async event => {
    event.preventDefault()
    if (submit.disabled) return
    status.textContent = ''
    saving(true)
    try {
      await save()
      dialog.close()
    } catch (error) {
      status.textContent = error.message
    } finally {
      saving(false)
    }
  }
  dialog.showModal()
}
