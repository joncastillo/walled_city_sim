// Explicit comparisons for the scene built in the browser. Prebuilt worlds use their own area scheduler.
export type LoadMode = 'full' | 'scene' | 'distance'
const requested = new URLSearchParams(globalThis.location?.search).get('loading')
export const loadMode: LoadMode = requested === 'scene' || requested === 'distance' ? requested : 'full'
