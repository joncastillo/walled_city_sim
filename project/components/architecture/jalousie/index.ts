import * as T from 'three'
import { box } from '../../../../engine/objects'

// A louvred window: a steel frame, angled glass slats tinted green with age, and a pale light behind.
// Origin at the centre, facing +Z, flush with the wall. Pass width and height in metres.
export function jalousie(width = .5, height = .7, paint = '#6f7b6c') {
  const g = new T.Group()
  const frame = new T.MeshStandardMaterial({ color: paint, roughness: .7, metalness: .35, envMapIntensity: .4 })
  const glass = new T.MeshPhysicalMaterial({ color: '#b9cfc6', roughness: .12, transmission: 0, transparent: true, opacity: .55, metalness: 0, envMapIntensity: 1 })
  const light = new T.MeshBasicMaterial({ color: '#c9d3cf' })
  const t = .025
  const back = new T.Mesh(new T.PlaneGeometry(width - t, height - t), light)
  back.position.z = -.004
  g.add(back)
  for (const s of [-1, 1]) {
    box(g, [s * (width / 2 - t / 2), 0, .012], [t, height, .03], frame)
    box(g, [0, s * (height / 2 - t / 2), .012], [width, t, .03], frame)
  }
  const slats = Math.max(4, Math.round(height / .075))
  for (let i = 0; i < slats; i++) {
    const y = -height / 2 + t + (i + .5) * (height - t * 2) / slats
    const slat = new T.Mesh(new T.BoxGeometry(width - t * 2, .003, .062), glass)
    slat.position.set(0, y, .012)
    slat.rotation.x = -.5 + ((i * 37) % 5 - 2) * .03
    g.add(slat)
  }
  box(g, [0, 0, .03], [.012, height - t * 2, .008], frame)
  box(g, [width / 2 - .05, -height / 2 + .1, .035], [.02, .1, .012], '#2a2622')
  return g
}
