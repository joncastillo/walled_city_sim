import { conversations } from '../../dialogue/conversations'
import scenes from './lines.json'
import timing from './voices/timing.json'

const sounds = import.meta.glob<string>('./voices/*.mp3', { query: '?url', import: 'default', eager: true })
export const shopTalk = conversations(scenes, sounds, timing)
