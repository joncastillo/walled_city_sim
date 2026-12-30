// A contributor's picture: a cartoon face they chose, or their own picture once the owner has passed it.
// The cartoons are the same ones the game draws beside its workers' speech bubbles.
import { CUTE_FACES, face } from '../apps/faces.ts'

// Bundle the captures with the shop. The site build omits the game's public directory.
const characterPictures = import.meta.glob('./character-avatars/*.jpg', { eager: true, query: '?url', import: 'default' })

// The cartoons offered in the settings: the named animals first, then 200 made from a number. Any can be chosen.
export const FACES = [...CUTE_FACES, ...Array.from({ length: 200 }, (_, n) => 'f' + (n + 1))]
export const stored = name => /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(name || '')

// The colour of a person's speech bubbles: the one they chose, or the colour of their cartoon.
export const tint = person => /^#[0-9a-f]{6}$/.test(person.colour || '') ? person.colour : stored(person.pic) ? '' : face(String(person.pic || '').replace(/^face:/, '')).colour
// Paint a bubble in that colour: a soft wash, an edge and the speaker's name.
export function tinted(bubble, name, colour) {
  if (!colour) return
  Object.assign(bubble.style, { border: '1px solid ' + colour + '80', background: colour + '1a' })
  name.style.color = colour
}

export function portrait(pic, size = 28) {
  const box = document.createElement('span')
  box.className = 'inline-block shrink-0 overflow-hidden rounded-full bg-panel align-middle'
  box.style.width = box.style.height = size + 'px'
  const key = String(pic || '').replace(/^face:/, '')
  const captured = characterPictures['./character-avatars/' + key + '.jpg']
  if (stored(pic) || captured) {
    const src = captured || '/api/contribute/file/' + pic
    const image = Object.assign(new Image(size, size), { src, alt: '', decoding: 'async' })
    image.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover'
    box.append(image)
  } else {
    // The drawing is built from fixed shapes. The name only picks among them.
    box.innerHTML = face(key).svg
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
