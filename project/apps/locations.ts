import { locations as allLocations } from '../world/kowloon/locations'
import { surveyDestination } from './city-version'
import './locations.css'

// The list of places as a card over the game. Choosing one takes Mei there, with no reload.
export function locationsCard(go: (key: string) => void, experimental: boolean) {
  const locations = experimental ? allLocations : allLocations.filter(place => !surveyDestination(place.key))
  const open = document.querySelector<HTMLButtonElement>('#locations-open')!
  const card = document.querySelector<HTMLElement>('#locations')!
  card.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="Locations">
    <header><h2>Locations</h2><button type="button" class="close" aria-label="Close locations">&#215;</button></header>
    <input type="search" placeholder="Find Mei, a shop or a floor" aria-label="Find a location">
    <nav></nav><p class="count" aria-live="polite"></p><div class="list"></div></div>`
  const search = card.querySelector('input')!, list = card.querySelector('.list')!, count = card.querySelector('.count')!
  const groups = [...new Set(locations.map(v => v.group))]
  let filter = 'All'  // Curly apostrophes are straightened first, so "Mei's" and "Mei" match alike.
  const normalize = (text: string) => text.trim().toLowerCase().replaceAll(String.fromCharCode(8217), "'").replaceAll("'s", '')
  function draw() {
    const query = normalize(search.value), words = query.split(' ').filter(Boolean)
    const candidates = locations.filter(v => (filter === 'All' || v.group === filter) &&
      words.every(word => normalize([v.group, v.name, v.level, v.key].join(' ')).includes(word)))
    const exact = candidates.filter(v => normalize(v.name) === query || v.key.toLowerCase() === query)
    const matches = exact.length ? exact : candidates
    count.textContent = matches.length ? matches.length + ' of ' + locations.length + ' locations' : 'No matches. Try another name or choose All.'
    list.replaceChildren()
    for (const group of groups) {
      const places = matches.filter(v => v.group === group)
      if (!places.length) continue
      const title = document.createElement('h3')
      title.textContent = group
      const section = document.createElement('section')
      list.append(title, section)
      for (const v of places) {
        const item = document.createElement('article')
        const place = document.createElement('button')
        place.type = 'button'
        place.className = 'place'
        for (const [tag, text] of [['b', v.level], ['span', v.name], ['small', v.door ? 'Outside closed door' : '']] as const) {
          if (!text) continue
          const part = document.createElement(tag)
          part.textContent = text
          place.append(part)
        }
        place.onclick = () => { go(v.key); show(false) }
        const copy = document.createElement('button')
        copy.type = 'button'
        copy.textContent = 'Copy link'
        copy.setAttribute('aria-label', 'Copy link for ' + v.level + ' ' + v.name)
        copy.onclick = async () => {
          const link = new URL('/?area=lane&start=' + encodeURIComponent(v.key), location.href)
          if (experimental) link.searchParams.set('city', 'experimental')
          try {
            await navigator.clipboard.writeText(link.href)
            copy.textContent = 'Copied'
            setTimeout(() => { copy.textContent = 'Copy link' }, 1800)
          } catch { window.prompt('Copy this address', link.href) }
        }
        item.append(place, copy)
        section.append(item)
      }
    }
  }
  for (const group of ['All', ...groups]) {
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.textContent = group
    chip.setAttribute('aria-pressed', String(group === filter))
    chip.onclick = () => {
      filter = group
      for (const b of card.querySelectorAll('nav button')) b.setAttribute('aria-pressed', String(b === chip))
      draw()
    }
    card.querySelector('nav')!.append(chip)
  }
  search.oninput = draw
  function show(on: boolean) {
    card.classList.toggle('open', on)
    card.inert = !on
    if (on) {
      // A phone would raise its keyboard over the list, so only a computer starts in the search box.
      if (matchMedia('(pointer: fine)').matches) search.focus()
      else card.querySelector<HTMLButtonElement>('.close')!.focus()
    } else {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()    }
  }
  open.onclick = () => show(true)
  card.querySelector<HTMLButtonElement>('.close')!.onclick = () => show(false)
  card.onclick = e => { if (e.target === card) show(false) }
  // Keys typed on the card must not walk Mei.
  card.onkeydown = e => {
    if (e.code === 'Escape') show(false)
    e.stopPropagation()
  }
  draw()
  if (new URLSearchParams(location.search).has('locations')) show(true)
  return { get open() { return card.classList.contains('open') } }
}
