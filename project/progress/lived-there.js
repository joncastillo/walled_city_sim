// The page for former residents: speak, write, add photos or mark our pictures, then send. It shows one step at a time.
import words from './lived-there-words.json'
import { voiceRecorder } from './recorder.js'
import { draft } from './resident-draft.js'
import { preparePerson } from './resident-person.js'
import { photoTray } from './resident-photos.js'
import { post, takeBack } from './resident-post.js'
import { putPin, sceneViewer } from './resident-scenes.js'

const LANGUAGE = 'kowloon.resident-language'
const $ = id => document.getElementById(id)
const audio = $('audio'), text = $('text'), details = $('details'), problem = $('problem')
// 'topic' is what the words are about: a 'story', a 'photo' or a 'scene'.
let language = 'yue', step = 'start', topic = 'story', typing = false, recording = null, sent = null, trouble = '', thanks = ''
try { if (localStorage.getItem(LANGUAGE) === 'en') language = 'en' } catch { /* Start in Cantonese. */ }

const tray = photoTray($('tray'), { onchange: () => show('tell'), label: () => words[language].dropPhoto })
const typed = draft(text, details), viewer = sceneViewer($('view'), () => { thanks = ''; say() })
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
  $('about').textContent = topic === 'scene' ? said.aboutScene : said.aboutPhoto
  sayScene(said)
}

function sayScene(said) {
  $('view').setAttribute('aria-label', viewer.scene[language])
  $('scene').textContent = viewer.scene[language]
  $('count').textContent = viewer.count
  $('noted').textContent = thanks && said[thanks]
  $('guess').hidden = !viewer.scene.guess
  $('pinned').hidden = !viewer.pin
  $('right').hidden = Boolean(viewer.pin)
  $('previous').disabled = viewer.first
  $('next').disabled = viewer.last
}

const offerClear = () => { $('clear').hidden = !(typed.filled || recording || tray.count) }

function show(next, wrong = '') {
  step = next
  trouble = wrong
  $('startProblem').textContent = ''
  for (const part of document.querySelectorAll('[data-step]')) part.hidden = part.dataset.step !== next
  $('back').hidden = next === 'thanks'
  $('shown').hidden = topic === 'story'
  $('tray').hidden = $('addMore').hidden = $('showPhotos').hidden = topic !== 'photo'
  $('marked').hidden = topic !== 'scene'
  offerClear()
  $('offer').hidden = typing || Boolean(recording)
  $('spoken').hidden = !recording
  $('written').hidden = !typing && !text.value.trim()
  $('private').dataset.say = topic === 'photo' ? 'privatePhotos' : recording ? 'private' : 'privateText'
  $('another').dataset.say = topic === 'scene' ? 'morePictures' : 'another'
  say()
  scrollTo(0, 0)
  if (next === 'scenes') viewer.open()
  if (next === 'tell' && typing && !recording) text.focus()
  else document.querySelector(`[data-step=${next}] h1[tabindex]:not([hidden])`)?.focus({ preventScroll: true })
}

// Begin again about something else.
function begin(about) {
  forget()
  topic = about
  typing = false
}

function write() {
  forget()
  typing = true
  show('tell')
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
    typing = !recording
    if (recording) audio.src = URL.createObjectURL(recording)
    show('tell', recording ? '' : 'nomic')
  },
})

async function speak() {
  forget()
  const buttons = [$('speak'), $('again'), $('speakAbout'), $('sayWrong')]
  for (const button of buttons) button.disabled = true
  $('time').textContent = clock(0)
  try {
    await recorder.start()
    show('recording')
  } catch {
    // Without a microphone the page goes on in writing.
    typing = true
    show('tell', 'nomic')
  } finally { for (const button of buttons) button.disabled = false }
}

async function addPhotos() {
  const files = [...$('photos').files]
  $('photos').value = ''
  if (!files.length) return
  if (step === 'start') begin('photo')
  const wrong = await tray.add(files)
  show(tray.count ? 'tell' : 'start', wrong)
  if (wrong && !tray.count) $('startProblem').textContent = words[language][wrong]
}

// Show the marked picture above the words about it.
function aboutPin() {
  topic = 'scene'
  $('markedImage').src = viewer.image
  putPin($('marked').querySelector('.pin'), viewer.pin)
}

function markInto(form, verdict) {
  form.set('scene', viewer.scene.id)
  form.set('verdict', verdict)
  if (verdict === 'wrong') for (const axis of ['x', 'y']) form.set(axis, viewer.pin[axis])
}

// One press says that a picture is right, and the next picture comes.
async function looksRight() {
  const form = new FormData(), last = viewer.last
  markInto(form, 'right')
  $('right').disabled = true
  let said = last ? 'seen' : 'noted'
  try { await post(form, language) } catch (error) { said = error.limit ? 'limit' : 'failedRight' }
  $('right').disabled = false
  if (said === 'noted') viewer.go(1)
  thanks = said
  say()
}

async function send(event) {
  event.preventDefault()
  const wordless = !recording && text.value.trim().length < 3
  if (wordless && !(topic === 'photo' && tray.count)) {
    trouble = topic === 'scene' ? 'wordsFirst' : 'empty'
    say()
    if (typing) text.focus()
    return
  }
  const form = new FormData(details), buttons = details.querySelectorAll('[type=submit]')
  if (recording) form.set('sound', recording, 'memory')
  form.set('text', text.value)
  if (topic === 'photo') tray.into(form)
  else form.delete('show_photos')
  if (topic === 'scene') markInto(form, 'wrong')
  trouble = ''
  say()
  for (const button of buttons) Object.assign(button, { disabled: true, textContent: words[language].sending })
  try {
    sent = await post(form, language)
    forget()
    tray.clear()
    viewer.unpin()
    typed.clear()
    details.elements.show_photos.checked = false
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
  const gone = await takeBack(sent)
  button.disabled = false
  if (!gone) {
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
  tray.draw()
  say()
}
$('speak').onclick = () => {
  begin('story')
  speak()
}
$('again').onclick = $('speakAbout').onclick = speak
$('write').onclick = () => {
  begin('story')
  write()
}
$('typeAbout').onclick = write
$('add').onclick = $('addMore').onclick = () => $('photos').click()
$('photos').onchange = addPhotos
$('look').onclick = () => {
  begin('scene')
  thanks = ''
  show('scenes')
}
$('sayWrong').onclick = () => {
  aboutPin()
  speak()
}
$('typeWrong').onclick = () => {
  aboutPin()
  write()
}
$('right').onclick = looksRight
$('previous').onclick = () => viewer.go(-1)
$('next').onclick = () => viewer.go(1)
$('done').onclick = () => recorder.stop()
$('back').onclick = () => {
  // The first step goes back to the website.
  if (step === 'start') return location.assign('/#city')
  recorder.cancel()
  audio.pause()
  const earlier = topic === 'scene' && step !== 'scenes' ? 'scenes' : topic === 'photo' && step === 'recording' ? 'tell' : 'start'
  if (earlier === 'start') tray.clear()
  show(earlier)
}
$('another').onclick = () => show(topic === 'scene' ? 'scenes' : 'start')
$('remove').onclick = remove
$('play').onclick = () => audio.paused ? audio.play() : audio.pause()
audio.onplay = audio.onpause = audio.onended = say
details.onsubmit = send
$('clear').onclick = () => $('warning').showModal()
$('keep').onclick = () => $('warning').close()
$('startOver').onclick = () => {
  $('warning').close()
  typed.clear()
  tray.clear()
  viewer.unpin()
  details.reset()
  begin('story')
  show('start')
}
function keep() {
  typed.save({ topic, typing, scene: viewer.scene.id, pin: viewer.pin })
  offerClear()
  trouble = ''
  say()
}
text.oninput = keep
details.oninput = keep

// Go on where a reload or a closed page stopped.
function goOn() {
  const saved = typed.restore()
  if (!saved) return show('start')
  topic = saved.topic === 'scene' && !viewer.restore(saved.scene, saved.pin) ? 'story' : saved.topic
  if (topic === 'scene') aboutPin()
  typing = Boolean(saved.typing || saved.text)
  show('tell')
}
// Typed words are kept. Ask before a recording or photos that were not sent are lost.
addEventListener('beforeunload', event => { if (step === 'recording' || (step === 'tell' && (recording || tray.count))) event.preventDefault() })
preparePerson()
goOn()
