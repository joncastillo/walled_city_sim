import { portrait, tint } from './portrait.js'
import './contributor-pill.css'

export function contributorPill(person: { shown: string, pic: string, colour: string }) {
  const pill = document.createElement('span')
  pill.className = 'contributor-pill'
  const colour = tint(person)
  if (colour) pill.style.setProperty('--pill-colour', colour)
  const name = document.createElement('span')
  name.textContent = person.shown
  pill.append(portrait(person.pic, 24), name)
  return pill
}
