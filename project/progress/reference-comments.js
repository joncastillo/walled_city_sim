// Only fetch a discussion when someone opens it. No names or profile links
// are exposed. All text visible here has passed the owner's review.
import { call, make, post, whoami } from './contributor.js'

export function referenceComments(card, item) {
  const box = make('details', 'mt-3 border-t border-line text-sm')
  const title = make('summary', 'link cursor-pointer py-3', 'Comments')
  const list = make('ol', 'grid gap-2')
  const reply = make('div')
  const status = make('p', 'text-sm text-amber empty:hidden')
  status.setAttribute('role', 'status')
  title.setAttribute('aria-label', 'Comments on ' + item.title)
  box.append(title, list, reply, status)
  card.append(box)
  let loading = false
  const form = make('form', 'mt-2 grid gap-2')
  const input = Object.assign(make('textarea', 'w-full min-w-0 rounded border border-line bg-panel p-2 text-base'), {
    required: true, rows: 3, maxLength: 800, placeholder: 'What do you notice?',
    ariaLabel: 'Comment on ' + item.title,
  })
  const send = make('button', 'ghost justify-self-start', 'Submit for review')
  form.append(make('p', 'text-sm', 'Comments become public after review. Leave out names and contact details.'), input, send)
  form.onsubmit = async event => {
    event.preventDefault()
    if (send.disabled) return
    const text = input.value.trim()
    if (!text) {
      status.textContent = 'Write a comment first.'
      input.focus()
      return
    }
    send.disabled = input.readOnly = true
    status.textContent = 'Sending...'
    try {
      await post('reference-comments', { reference: item.key, text })
      input.value = ''
      status.textContent = 'Thank you. Your comment is waiting for review.'
    } catch (error) {
      if (error.status === 401) signIn()
      status.textContent = error.message || 'Could not send your comment. Please try again.'
    } finally {
      send.disabled = input.readOnly = false
    }
  }

  function signIn() {
    const link = Object.assign(make('a', 'link inline-block py-3', 'Sign in to comment'), {
      href: '/progress/contributions.html', target: '_blank', rel: 'noopener',
    })
    link.onclick = () => window.addEventListener('focus', load, { once: true })
    reply.replaceChildren(link)
  }

  async function load() {
    if (!box.open || loading || send.disabled) return
    loading = true
    status.textContent = 'Loading comments...'
    try {
      const { comments } = await call('reference-comments?reference=' + encodeURIComponent(item.key))
      list.replaceChildren()
      if (!comments.length) list.append(make('li', 'text-muted', 'No comments yet.'))
      for (const comment of comments) {
        const row = make('li', 'rounded bg-panel p-3')
        row.append(make('time', 'text-xs text-muted', comment.day),
          make('p', 'whitespace-pre-wrap [overflow-wrap:anywhere]', comment.text))
        list.append(row)
      }
      status.textContent = ''
      if (await whoami()) reply.replaceChildren(form)
      else signIn()
    } catch {
      status.textContent = 'Comments are unavailable. Reopen this section to try again.'
    } finally {
      loading = false
    }
  }
  box.ontoggle = load
}
