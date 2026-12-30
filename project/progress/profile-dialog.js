// Show free portraits and already owned avatars. No purchase can happen here.
import { make, post } from './contributor.js'
import { editPopup } from './popup.js'
import { FACES, portrait } from './portrait.js'
import { stock } from './shop-stock.js'

export function openProfile(person, update) {
  const body = make('div', 'pb-4')
  const identity = make('div', 'flex items-center gap-4')
  const preview = make('div', 'shrink-0')
  const name = make('label', 'min-w-0 grow text-sm font-medium', 'Nickname')
  const nick = Object.assign(make('input', 'mt-1 block min-h-11 w-full rounded-lg border border-white/25 bg-black/25 px-3 text-base'), {
    id: 'nick', name: 'nick', value: person.nick || '', placeholder: person.name,
    maxLength: 24, minLength: 2, autocomplete: 'nickname',
  })
  name.append(nick)
  preview.append(portrait(person.pic, 64))
  identity.append(preview, name)
  const help = make('p', 'mt-2 text-sm text-stone-300', 'Use 2 to 24 characters. Leave this blank to show your username.')
  const choices = make('div', 'grid grid-cols-4 gap-2 sm:grid-cols-6')
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', 'Avatar')
  const more = Object.assign(make('button', 'ghost mt-3', 'Show more avatars'), { type: 'button' })
  const items = stock(FACES).avatars.flatMap(group => group.goods)
    .filter(item => !item.price || person.earned_tokens?.owned?.includes(item.id))
    .filter(item => item.id !== person.pic)
  items.unshift({ id: person.pic, name: 'Current avatar' })
  let selected = person.pic
  function append() {
    const first = choices.childElementCount
    for (const item of items.slice(first, first + 12)) {
      const button = Object.assign(make('button', 'grid min-h-12 place-items-center rounded-xl border border-transparent p-1 hover:bg-white/10 aria-pressed:border-orange-200 aria-pressed:bg-orange-200/15'), {
        title: item.name, ariaLabel: item.name, type: 'button', ariaPressed: String(item.id === selected),
      })
      button.append(portrait(item.id, 40))
      button.onclick = () => {
        selected = item.id
        for (const other of choices.children) other.ariaPressed = String(other === button)
        preview.replaceChildren(portrait(selected, 64))
      }
      choices.append(button)
    }
    more.hidden = choices.childElementCount >= items.length
    if (first) choices.children[first].focus()
  }
  more.onclick = append
  append()
  body.append(identity, help, make('h3', 'mt-5 mb-2 text-sm', 'Avatar'), choices, more)
  editPopup({
    id: 'profile-window', title: 'Your profile', body,
    async save() {
      const changes = {}
      if (nick.value.trim() !== (person.nick || '')) changes.nick = nick.value.trim()
      if (selected !== person.pic) changes.face = selected.slice('face:'.length)
      if (Object.keys(changes).length) update(await post('profile', changes))
    },
  })
}
