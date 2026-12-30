// Uncle Keung and Mei on the power cut: captions, lips and, once recorded, voices.
import lines from './lines.json'
import type { Person } from '../../../../../components/characters/people'
import { spoken, type Cue } from '../../../../../components/characters/people/mouth'
import { language, subtitles, choice } from '../../../../../game/dialogue/language'
import { fetchVoice, speak, voiceTurn } from '../../../../../../engine/voice'

const names: Record<string, string> = { keeper: 'Uncle Keung', mei: 'Mei' }

export function talk(keung: Person, mei: () => Person | undefined, parent: HTMLElement) {
  const box = document.createElement('div')
  box.id = 'talk'
  box.hidden = true
  box.setAttribute('aria-live', 'polite')
  parent.append(box)
  let at = 0, seconds = 0, turn = 0, current: { who: string, speaker: Person | undefined } | undefined
  const voice = voiceTurn()
  let opening = false, audio: (() => number) | undefined
  let inConversation = false

  // The candle remark stands alone. Reserve the whole exchange with Mei,
  // including the first pause before she speaks and every pause between replies.
  function begin() {
    if (opening || current) return false
    if (inConversation) return true
    if (!voice.take()) return false
    inConversation = true
    return true
  }
  function finishLine() {
    turn++
    current?.speaker?.hush()
    current = undefined
    box.hidden = true
    audio = undefined
    if (!inConversation) voice.release()
  }
  function stop() {
    opening = false
    inConversation = false
    finishLine()
  }
  function say(index: number) {
    const ready = index === 0 ? !current && voice.take() : begin()
    if (!ready) {
      // The outage cue fires once. Later lines retry from the conversation.
      if (index === 0) opening = true
      return false
    }
    opening = false
    const line = lines[index], speaker = line.who === 'mei' ? mei() : keung
    const tongue = language()
    box.textContent = names[line.who] + ': ' + subtitles(line)
    box.hidden = false
    current = { who: line.who, speaker }
    at = 0
    const made = spoken(line[tongue])
    seconds = made.seconds + .9
    speaker?.say(made.cues, () => audio ? audio() : at, line.expression)
    const ticket = ++turn
    if (choice.value === 'off') return true
    // No recording yet: the fetch fails and the words and lips stand alone.
    const url = (code: string) => import.meta.env.BASE_URL + 'narration/keung-outage-' + index + '-' + code + '.mp3'
    void fetchVoice(url(tongue)).catch(() => fetchVoice(url('en'))).then(sound => {
      if (ticket !== turn) return
      seconds = sound.duration + .7
      at = 0
      audio = speak(sound)
    }).catch(() => {})
    return true
  }
  return {
    begin, say, stop,
    get active() { return opening || inConversation || !!current },
    get speaking() { return current?.who },
    update(dt: number) {
      if (!current && opening) say(0)
      if (!current) return
      at += dt
      if ((audio ? audio() : at) >= seconds) finishLine()
    },
  }
}
