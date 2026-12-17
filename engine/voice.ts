import { spokenLength } from '../components/characters/people/mouth'

// Speak with the device's own voice when it has one. Returns the seconds to allow.
export function voice(text: string, lang: string, pitch: number, ended: () => void) {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined
  synth?.cancel()
  const options = synth?.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase()) ?? []
  const choice = options.find(v => v.localService) ?? options[0]
  if (!synth || !choice) return spokenLength(text)
  const words = new SpeechSynthesisUtterance(text)
  words.voice = choice
  words.lang = choice.lang
  words.pitch = pitch
  words.onend = ended
  synth.speak(words)
  // Move on even if the browser never reports the end.
  return spokenLength(text) * 2 + 2
}
export const silence = () => window.speechSynthesis?.cancel()
