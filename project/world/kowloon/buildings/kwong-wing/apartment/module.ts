import type { WingKit } from '../kit'
import type { Kind } from '../plan'

// All three slots get the same bay and finished floor. Register blocking
// furniture through solid() so it follows the room into the walk test.
export type Room = Readonly<{
  kit: Pick<WingKit, 'g' | 'concrete' | 'tiles' | 'bare' | 'wood' | 'iron' |
    'span' | 'solid' | 'shelf' | 'put' | 'wallZ' | 'washCoat'>
  n: number
  bay: number
  kind: Kind
  y: number
  ceiling: number
  seed: number
}>

export type FitOut = Record<'toilet' | 'kitchen' | 'living', (room: Room) => void>
