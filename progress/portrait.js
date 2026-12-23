// A contributor's picture: a cartoon face they chose, or their own picture once the owner has passed it.
// The cartoons are the same ones the game draws beside its workers' speech bubbles.
import { face } from '../apps-project/faces.ts'

// The cartoons offered in the settings. Any of them can be chosen.
export const FACES = Array.from({ length: 24 }, (_, n) => 'f' + (n + 1))
export const stored = name => /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(name || '')

export function portrait(pic, size = 28) {
  const box = document.createElement('span')
  box.className = 'inline-block shrink-0 overflow-hidden rounded-full bg-panel align-middle'
  box.style.width = box.style.height = size + 'px'
  if (stored(pic)) {
    const image = Object.assign(new Image(size, size), { src: '/api/contribute/file/' + pic, alt: '' })
    image.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover'
    box.append(image)
  } else {
    // The drawing is built from fixed shapes. The name only picks among them.
    box.innerHTML = face(String(pic || '').replace(/^face:/, '')).svg
    box.firstElementChild.style.cssText = 'display:block;width:100%;height:100%'
  }
  return box
}

// Cut a chosen photo to a small square in the browser, so only that small picture is sent.
export async function square(file, side = 128) {
  const bitmap = await createImageBitmap(file)
  const cut = Math.min(bitmap.width, bitmap.height), canvas = Object.assign(document.createElement('canvas'), { width: side, height: side })
  canvas.getContext('2d').drawImage(bitmap, (bitmap.width - cut) / 2, (bitmap.height - cut) / 2, cut, cut, 0, 0, side, side)
  return new Promise(done => canvas.toBlob(done, 'image/webp', .85))
}
