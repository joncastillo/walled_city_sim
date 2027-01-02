// The page for former residents: speak or write, listen again, send. It shows one step at a time.
import words from './lived-there-words.json'
import { voiceRecorder } from './recorder.js'

const PLACE = '/api/contribute/memories', LANGUAGE = 'kowloon.resident-language'
const $ = id => document.getElementById(id)
const audio = $('audio'), text = $('text'), details = $('details'), problem = $('problem')
let language = 'yue', step = 'start', recording = null, sent = null, trouble = ''
try { if (localStorage.getItem(LANGUAGE) === 'en') language = 'en' } catch { /* Start in Cantonese. */ }

const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')

function say() {
  const said = words[language]
  document.documentElement.lang = said.lang
  document.title = said.page
  for (const part of document.querySelectorAll('[data-say]')) part.textContent = said[part.dataset.say]
  $('language').lang = language === 'yue' ? 'en' : 'zh-HK'
  $('ideas').replaceChildren(...said.ideas.map(idea => Object.assign(document.createElement('li'), { textContent: idea })))
  $('play').textContent = audio.paused ? said.play : said.pause
  problem.textContent = trouble && said[trouble]
}

function show(next, wrong = '') {
  step = next
  trouble = wrong
  for (const part of document.querySelectorAll('[data-step]')) part.hidden = part.dataset.step !== next
  $('back').hidden = next !== 'tell' && next !== 'recording'
  $('spoken').hidden = !recording
  $('written').hidden = Boolean(recording)
  $('private').dataset.say = recording ? 'private' : 'privateText'
  say()
  scrollTo(0, 0)
  if (next === 'tell' && !recording) text.focus()
  else document.querySelector(`[data-step=${next}] h1[tabindex]:not([hidden])`)?.focus({ preventScroll: true })
}

function forget() {
  audio.pause()
  if (audio.src) URL.revokeObjectURL(audio.src)
  audio.removeAttribute('src')
  recording = null
}

const recorder = voiceRecorder({
  longest: 300,
  onlevel(loudness, seconds) {
    $('level').firstElementChild.style.transform = `scaleX(${loudness})`
    $('time').textContent = clock(seconds)
  },
  onfinish(sound) {
    forget()
    recording = sound.size ? sound : null
    if (recording) audio.src = URL.createObjectURL(recording)
    show('tell', recording ? '' : 'nomic')
  },
})

async function speak() {
  forget()
  $('speak').disabled = $('again').disabled = true
  $('time').textContent = clock(0)
  try {
    await recorder.start()
    show('recording')
  } catch {
    // Without a microphone the page goes on in writing.
    show('tell', 'nomic')
  } finally { $('speak').disabled = $('again').disabled = false }
}

async function send(event) {
  event.preventDefault()
  if (!recording && text.value.trim().length < 3) {
    trouble = 'empty'
    say()
    text.focus()
    return
  }
  const form = new FormData(details), buttons = details.querySelectorAll('[type=submit]')
  form.set('language', language)
  if (recording) form.set('sound', recording, 'memory')
  else form.set('text', text.value)
  trouble = ''
  say()
  for (const button of buttons) Object.assign(button, { disabled: true, textContent: words[language].sending })
  try {
    const answer = await fetch(PLACE, { method: 'POST', body: form })
    if (!answer.ok) throw Object.assign(new Error('Not sent'), { limit: answer.status === 429 })
    sent = await answer.json()
    forget()
    text.value = ''
    $('remove').hidden = false
    delete $('remove').dataset.sure
    $('remove').dataset.say = 'remove'
    $('used').dataset.say = 'used'
    $('thanks').hidden = false
    show('thanks')
  } catch (error) {
    trouble = error.limit ? 'limit' : 'failed'
    say()
    problem.scrollIntoView({ block: 'center' })
  } finally { for (const button of buttons) button.disabled = false }
}

// The first press asks, the second one deletes.
async function remove() {
  const button = $('remove')
  if (button.dataset.say !== 'sure') {
    button.dataset.say = 'sure'
    return say()
  }
  button.disabled = true
  const answer = await fetch(PLACE + '/remove', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sent),
  }).catch(() => null)
  button.disabled = false
  if (!answer?.ok) {
    button.dataset.say = 'remove'
    return say()
  }
  sent = null
  button.hidden = $('thanks').hidden = true
  $('used').dataset.say = 'removed'
  say()
}

$('language').onclick = () => {
  language = language === 'yue' ? 'en' : 'yue'
  try { localStorage.setItem(LANGUAGE, language) } catch { /* Use it for this visit. */ }
  say()
}
$('speak').onclick = $('again').onclick = speak
$('write').onclick = () => {
  forget()
  show('tell')
}
$('done').onclick = () => recorder.stop()
$('back').onclick = () => {
  recorder.cancel()
  audio.pause()
  show('start')
}
$('another').onclick = () => show('start')
$('remove').onclick = remove
$('play').onclick = () => audio.paused ? audio.play() : audio.pause()
audio.onplay = audio.onpause = audio.onended = say
details.onsubmit = send
text.oninput = () => {
  if (!trouble) return
  trouble = ''
  say()
}
// Ask before a memory that was not sent is lost.
addEventListener('beforeunload', event => { if (step === 'recording' || (step === 'tell' && (recording || text.value.trim()))) event.preventDefault() })
show('start')
