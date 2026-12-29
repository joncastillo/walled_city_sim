import { art, make } from './contributor.js'
import { portrait } from './portrait.js'
import { avatar, readLook } from './avatar.js'
import { backgrounds } from '../tools/contribute/shop.js'

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function backdrop(node, key, animate = false) {
  const item = Object.hasOwn(backgrounds, key) && backgrounds[key]
  node.classList.add('profile-backdrop')
  if (!item) return
  if (item.fill) node.style.backgroundImage = item.fill
  if (item.image) node.style.backgroundImage = "url('" + item.image + "')"
  if (item.video && animate && !reducedMotion.matches) {
    const video = Object.assign(make('video'), { src: item.video, muted: true, autoplay: true,
      loop: true, playsInline: true, poster: item.image, preload: 'metadata' })
    video.setAttribute('aria-hidden', 'true')
    node.prepend(video)
  }
}

export function profilePortrait(data) {
  const box = make('span', 'relative isolate inline-flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line')
  const face = portrait(data.pic, 52)
  face.classList.add('relative', 'z-10')
  box.append(face)
  const look = readLook(data.look)
  if (look.hat || look.held || look.top) {
    box.append(art(avatar(look, 32), 'absolute bottom-0 right-0 z-10 inline-flex'))
  }
  backdrop(box, look.background, true)
  return box
}
