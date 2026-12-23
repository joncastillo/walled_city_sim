// Uncle Keung and Mei on the power cut: captions, lips and, once recorded, voices.
import lines from './lines.json'
import type { Person } from '../../../../../components/characters/people'
import type { Cue } from '../../../../../components/characters/people/mouth'
import { language, subtitles, choice } from '../../../../../game/dialogue/language'
import { fetchVoice, speak, silence } from '../../../../../engine/voice'

const names: Record<string, string> = { keeper: 'Uncle Keung', mei: 'Mei' }

// Mouth shapes from the written words, for a line with no recording yet.
function spoken(text: string): { cues: Cue[], seconds: number } {
  const cues: Cue[] = [[0, '', 0]]
  const shape: Record<string, string> = { a: 'aa', e: 'e', i: 'i', y: 'i', o: 'o', u: 'u', w: 'u', b: 'pp', m: 'pp', p: 'pp', f: 'ff', v: 'ff',
    t: 'dd', d: 'dd', l: 'nn', n: 'nn', r: 'o', s: 'ss', z: 'ss', k: 'kk', g: 'kk', c: 'kk', j: 'ch' }
  const open = ['aa', 'o', 'i', 'e']
  let t = .12, n = 0
  for (const letter of text.toLowerCase()) {
    if (/[\u3400-\u9fff]/.test(letter)) { cues.push([t, open[n++ % 4], .75], [t + .12, open[n % 4], .3]); t += .23 }
    else if (/[.,?!\u3002\uff0c\uff1f\uff01]/.test(letter)) { cues.push([t, '', 0]); t += .28 }
    else if (letter === ' ') t += .05
    else if (shape[letter]) { cues.push([t, shape[letter], /[aeiou]/.test(letter) ? .75 : .55]); t += .075 }
  }
  cues.push([t + .06, '', 0])
  return { cues, seconds: t + .2 }
}

export function talk(keung: Person, mei: () => Person | undefined, parent: HTMLElement) {
  const box = document.createElement('div')
  box.id = 'talk'
  box.hidden = true
  box.setAttribute('aria-live', 'polite')
  parent.append(box)
  let at = 0, seconds = 0, turn = 0, current: { who: string, speaker: Person | undefined } | undefined
  function stop() {
    if (!current) return
    turn++
    current.speaker?.hush()
    current = undefined
    box.hidden = true
    silence()
  }
  function say(index: number) {
    stop()
    const line = lines[index], speaker = line.who === 'mei' ? mei() : keung
    const tongue = language()
    box.textContent = names[line.who] + ': ' + subtitles(line)
    box.hidden = false
    current = { who: line.who, speaker }
    at = 0
    const made = spoken(line[tongue])
    seconds = made.seconds + .9
    let clock = () => at
    speaker?.say(made.cues, () => clock(), line.expression)
    const ticket = ++turn
    if (choice.value === 'off') return
    // No recording yet: the fetch fails and the words and lips stand alone.
    const url = (code: string) => import.meta.env.BASE_URL + 'narration/keung-outage-' + index + '-' + code + '.mp3'
    void fetchVoice(url(tongue)).catch(() => fetchVoice(url('en'))).then(sound => {
      if (ticket !== turn) return
      seconds = sound.duration + .7
      at = 0
      clock = speak(sound)
    }).catch(() => {})
  }
  return {
    say, stop,
    get speaking() { return current?.who },
    update(dt: number) {
      if (!current) return
      at += dt
      if (at >= seconds) stop()
    },
  }
}
