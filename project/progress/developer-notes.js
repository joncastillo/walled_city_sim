import { $, make } from './contributor.js'
import { noteComparisons } from './note-comparison.js'
import './developer-note.css'

export function developerNotes(dateLabel) {
  const text = $('developer-note-search'), topic = $('developer-note-topic')
  const label = $('developer-note-search-label'), nav = $('developer-notes-nav')
  noteComparisons()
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
  const links = new Map(dates.map(date => {
    const link = Object.assign(make('a'), { href: '#developer-notes/' + date })
    link.append(Object.assign(make('time', '', dateLabel(date)), { dateTime: date }))
    return [date, link]
  }))
  nav.append(...links.values())

  let requestedDate
  function draw() {
    const words = text.value.trim().toLowerCase().match(/\S+/g) || []
    const matches = notes.filter(note => (!topic.value || note.subject === topic.value) && words.every(word => note.words.includes(word)))
    const matchingDates = new Set(matches.map(note => note.date))
    const date = matchingDates.has(requestedDate) ? requestedDate : dates.find(day => matchingDates.has(day))
    const visible = new Set(matches.filter(note => note.date === date))
    for (const note of notes) note.article.hidden = !visible.has(note)
    for (const [day, link] of links) {
      link.hidden = !matchingDates.has(day)
      if (day === date) link.setAttribute('aria-current', 'date')
      else link.removeAttribute('aria-current')
    }
    label.textContent = words.length || topic.value ? 'Search notes (filtered)' : 'Search notes'
    $('developer-note-date').textContent = date ? dateLabel(date) : 'No matching notes.'
  }

  text.addEventListener('input', draw)
  topic.addEventListener('change', draw)
  return date => {
    requestedDate = date
    draw()
  }
}
