import * as T from 'three'
import { sentToCard } from './three-internals'

// Gives back the page's own copy of a painted picture once the graphics card has it.
//
// A browser keeps the surface that a picture was painted on in the memory of the graphics card, so each painted picture
// lay there twice: 5.4 GB of spare copies on 2026-12-26. A full card makes the computer move pictures in and out while
// playing, and the game stands still for that.
//
// Only pictures that nobody paints on again take part (staticCanvas in materials/canvas-map.ts). A few are painted once
// more when a font or a photo arrives, so a copy is kept until its picture has not changed for a while and the
// fonts are there.
const restMs = 6000

type Copy = { surface: HTMLCanvasElement, wearers: T.Texture[], version: number, since: number }

// Call it once the scene is built. It looks again every second, also behind the loading screen, until none is left.
export function freeSparePictures(renderer: T.WebGLRenderer, root: T.Object3D) {
  const found = new Map<HTMLCanvasElement, T.Texture[]>(), known = new Set<T.Material>()
  root.traverse(object => {
    for (const material of [(object as T.Mesh).material ?? []].flat()) {
      if (known.has(material)) continue
      known.add(material)
      for (const picture of Object.values(material)) {
        if (!(picture instanceof T.Texture) || !(picture.image instanceof HTMLCanvasElement)) continue
        const wearers = found.get(picture.image)
        if (!wearers) found.set(picture.image, [picture])
        else if (!wearers.includes(picture)) wearers.push(picture)
      }
    }
  })
  let copies: Copy[] = []
  for (const [surface, wearers] of found)
    if (wearers.every(({ userData }) => userData.staticCanvas && !userData.repaint)) copies.push({ surface, wearers, version: 0, since: 0 })
  const freed = { pictures: 0, megabytes: 0 }

  function look() {
    const now = performance.now(), fontsHere = document.fonts.status === 'loaded'
    copies = copies.filter(copy => {
      const { surface, wearers } = copy
      // Each version number only goes up, so their sum tells whether any has changed.
      const version = wearers.reduce((sum, picture) => sum + picture.version, 0)
      if (version !== copy.version || !wearers.every(picture => sentToCard(renderer, picture))) {
        copy.version = version
        copy.since = now
        return true
      }
      if (now - copy.since < restMs || !fontsHere) return true
      freed.pictures++
      freed.megabytes += surface.width * surface.height * 4 / 2 ** 20
      for (const picture of wearers) picture.userData.uploadedPixels = surface.width * surface.height
      surface.width = surface.height = 0
      return false
    })
    if (!copies.length) clearInterval(timer)
  }
  const timer = setInterval(look, 1000)
  return () => ({ ...freed, waiting: copies.length })
}
