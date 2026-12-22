import * as T from 'three'

// Keep the small atlas available during a fetch or when a floor is distant.
// Texture identity and channel must survive swaps on all sharing materials.
export function floorLights(load: (url: string) => Promise<HTMLImageElement>) {
  const floors: {map:T.Texture, base:unknown, url:string, y:number, retry:number}[] = []
  let busy = false
  function swap(map: T.Texture, image: unknown) {
    if (map.image === image) return
    map.dispose()
    map.image = image
    map.needsUpdate = true
  }
  return {
    add(map: T.Texture, url: string, y: number) {
      floors.push({map, base:map.image, url, y, retry:0})
    },
    update(y: number) {
      let next: typeof floors[number] | undefined
      let distance = 6
      for (const floor of floors) {
        const d = Math.abs(floor.y-y)
        if (d > 10) swap(floor.map,floor.base)
        if (busy || d >= distance || floor.map.image !== floor.base || floor.retry > performance.now()) continue
        next = floor
        distance = d
      }
      if (!next) return
      busy = true
      const selected = next
      load(selected.url).then(image => swap(selected.map,image),
        () => { selected.retry = performance.now() + 15000 }).finally(() => { busy = false })
    },
  }
}
