import type * as T from 'three'

// The notes this game keeps in scene.userData, besides the engine's own (engine/scene-notes.ts).
// Nothing imports this file. Say who writes a note and who reads it.
type Blocker = { x: number, z: number, hw: number, hd: number }
type Post = { x: number, z: number, r: number }

declare module '../../engine/scene-notes' {
  interface SceneNotes {
    // The app sets this for native WebGPU. Road traffic chooses how to fade its vehicles.
    nativeWebGPU?: boolean
    // apps/weather.ts sets the gain for night and the open air. apps/main.ts applies it on paths without the lens.
    rendererGain?: number
    // Steps of brightness chosen in the guide panel. Each step doubles or halves the light.
    exposureStops?: number
    // apps/weather.ts writes true in hot, dry weather. The lane's leaks read it and stop dripping.
    dry?: boolean
    // world/kowloon/ground/kwong-ming/keung writes this while developing. Capture tools ask what he is doing.
    keung?: () => string
    shopVisit?: () => { state: string, x: number, z: number, speaking?: string, complete: boolean }

    // world/kowloon/ground/tung-tau-tsuen/fable-zone writes this. It builds one more of the zone's objects and
    // returns how many are left. apps/main.ts calls it on the loading screen.
    buildNext?: () => number

    // The north block. Its street life and furniture write the boxes a walker cannot enter, and its walk reads
    // them. Its weather or preview writes 'enclose', which the walk calls with the player's place.
    blockers?: Blocker[]
    enclose?: (x: number, z: number) => void
    // The far side's trees and lamp posts, for its market to stand clear of.
    farPosts?: Post[]
  }
}
