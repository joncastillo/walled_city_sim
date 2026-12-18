// The story host supplies facts. Episodes own their state and return presentation cues.
export type StoryEvent =
  | { type: 'supplies' }
  | { type: 'enter', place: 'standpipe' | 'repair' | 'home' }
  | { type: 'touch', id: string }
  | { type: 'rotate', tile: number }

export type Cue = { thought?: string, inspect?: boolean, picture?: boolean }
export interface Episode {
  readonly objective: string
  readonly complete: boolean
  dispatch(event: StoryEvent): Cue | undefined
}
