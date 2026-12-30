import { $ } from './contributor.js'
import { preparePopup } from './popup.js'
import { updateMedia } from './reconstruction/2026-12-31/update-media.js'
import './developer-note.css'

export function developerNotes(dateLabel) {
  const text = $('developer-note-search'), topic = $('developer-note-topic')
  const select = $('developer-note-date-select')
  const button = $('developer-note-filters')
  const dialog = preparePopup($('developer-note-filter-dialog'))
  button.onclick = () => dialog.showModal()
  updateMedia()
  const template = $('developer-note-template')
  const notes = [...document.querySelectorAll('[data-note-date]')].map(article => {
    const { noteDate: date, noteTopic: subject } = article.dataset
    const words = (subject + ' ' + article.textContent).toLowerCase()
    const head = template.content.firstElementChild.cloneNode(true)
    const title = article.querySelector(':scope > h2')
    const time = head.querySelector('time')
    time.dateTime = date
    time.textContent = dateLabel(date)
    head.querySelector('[data-note-category]').textContent = subject
    head.querySelector('[data-note-title]').replaceWith(title)
    article.prepend(head)
    return { article, date, subject, words }
  })
  for (const subject of [...new Set(notes.map(note => note.subject))].sort()) topic.add(new Option(subject, subject))
  const dates = [...new Set(notes.map(note => note.date))].sort().reverse()
  for (const date of dates) select.add(new Option(dateLabel(date), date))

  let requestedDate
  function draw() {
    const words = text.value.trim().toLowerCase().match(/\S+/g) || []
    const matches = notes.filter(note => (!topic.value || note.subject === topic.value) && words.every(word => note.words.includes(word)))
    const matchingDates = new Set(matches.map(note => note.date))
    const date = matchingDates.has(requestedDate) ? requestedDate : dates.find(day => matchingDates.has(day))
    const visible = new Set(matches.filter(note => note.date === date))
    for (const note of notes) note.article.hidden = !visible.has(note)
    for (const option of select.options) option.disabled = !matchingDates.has(option.value)
    select.value = date || ''
    select.disabled = !date
    $('developer-note-empty').hidden = Boolean(date)
    $('developer-note-scroll').scrollTop = 0
    $('developer-note-date').textContent = date ? dateLabel(date) : 'No matching notes.'
  }

  select.onchange = () => {
    location.hash = 'developer-notes/' + select.value
  }
  $('developer-note-reset').onclick = () => {
    text.value = ''
    topic.value = ''
    requestedDate = undefined
    draw()
    location.hash = 'developer-notes'
  }
  text.addEventListener('input', draw)
  topic.addEventListener('change', draw)
  return date => {
    requestedDate = date
    draw()
  }
}
