import type { Scene } from '../../dialogue'
import type { Cue } from '../../../components/characters/people/mouth'
import scenes from './lines.json'
import timing from './voices/timing.json'

// Fictional small talk with computer-made voices. Nobody here is based on a real resident.
const sounds = import.meta.glob<string>('./voices/*.mp3', { query: '?url', import: 'default', eager: true })
const voice = (scene: string, line: number, tongue: 'yue' | 'en' | 'tl') => {
  const key = `${scene}-${line}-${tongue}`
  return { url: sounds[`./voices/${key}.mp3`], ...(timing as unknown as Record<string, { seconds: number, cues: Cue[] }>)[key] }
}
export const shopTalk: Scene[] = scenes.map(scene => {
  const lines = scene.lines.map((line, i) => ({ ...line, voice: { tl: voice(scene.with, i, 'tl'), yue: voice(scene.with, i, 'yue'), en: voice(scene.with, i, 'en') } }))
  return { ...scene, greeting: lines.slice(0, 1), lines: lines.slice(1) }
})
