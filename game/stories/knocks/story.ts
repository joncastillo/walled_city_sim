import type { Episode, StoryEvent, Cue } from '../episode'
import { rotate, trace } from './circuit'

export function knocks(): Episode & { readonly tiles: readonly number[], readonly tuning:boolean, readonly coding:boolean } {
  let stage: 'waiting' | 'water' | 'trace' | 'debug' | 'repair' | 'home' = 'waiting'
  let open = true, played = '', mistake = false
  const visited = new Set<string>()
  const tiles = [3, 12, 10, 12, 5, 3, 5, 3, 9]
  const phrases = { trace: 'ACAC', debug: 'CBA' }

  function objective() {
    switch (stage) {
      case 'water':
        return "Kit's whistle\nFollow the alley past the barber to the water station. Turn off the running tap to listen."
      case 'trace':
      case 'debug': {
        const task = stage === 'trace'
          ? '10 FOR I = 1 TO 2\n20 PRINT "AC";\n30 NEXT I\nTap the water cans in print order.'
          : 'Output needed: CBACBA\n20 PRINT "ABC"; is wrong.\nTap the three letters for one pass.'
        const tip = task + (mistake ? '\nTry the next letter again.' : '')
        return "Kit's BASIC notes  /  " + (stage === 'trace' ? '1' : '2') + ' of 2\n' +
          tip + '\n' + (played || '-') + '   ' + played.length + '/' + phrases[stage].length
      }
      case 'repair':
        return 'The answering whistle\nPast the noodle workshop, find the TV repair stall. Click the test set or its little practice board.'
      default: return ''
    }
  }
  function dispatch(event: StoryEvent): Cue | undefined {
    if (event.type === 'supplies' && stage === 'waiting') {
      stage = open ? 'water' : 'trace'
    }
    if (event.type === 'enter') {
      const { place } = event
      if (visited.has(place)) return
      const thought = place === 'standpipe' && ['water','trace','debug'].includes(stage) ? 'echoes'
        : place === 'repair' && stage === 'repair' ? 'snow'
        : place === 'home' && stage === 'home' ? 'quiet' : undefined
      if (thought) {
        visited.add(place)
        return { thought }
      }
    }
    if (event.type === 'touch') {
      if (event.id === 'tap') {
        open = !open
        if (stage === 'water' && !open) stage = 'trace'
        else if (stage === 'trace' && open) stage = 'water'
        if (stage === 'trace' || stage === 'water') return {}
      }
      if (event.id.startsWith('can-') && (stage === 'trace' || stage === 'debug')) {
        const letter = event.id.slice(4)
        const phrase = phrases[stage]
        mistake = letter !== phrase[played.length]
        if (!mistake) played += letter
        if (played === phrase) {
          played = ''
          stage = stage === 'trace' ? 'debug' : 'repair'
          if (stage === 'repair') return { thought: 'reply' }
        }
        return {}
      }
      if (stage === 'repair' && (event.id === 'tv' || event.id === 'board')) return { inspect: true }
    }
    if (event.type === 'rotate' && stage === 'repair' && tiles[event.tile] !== undefined) {
      tiles[event.tile] = rotate(tiles[event.tile])
      if (trace(tiles).lit) {
        stage = 'home'
        return { picture: true, thought: 'image' }
      }
    }
  }
  return {
    tiles, dispatch,
    get coding() { return stage === 'trace' || stage === 'debug' },
    get tuning() { return stage === 'repair' },
    get complete() { return stage === 'home' },
    get objective() { return objective() },
  }
}
