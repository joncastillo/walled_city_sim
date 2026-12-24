import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { paintedMap } from '../../../materials/painted'
import { contactShadow } from '../../vehicles/contact-shadow'

// A heap of tied thin plastic bags and loose paper put out at the kerb. Origin on the ground at the middle,
// about wide by deep in metres. No two bags share a shape.
const films = new Map<string, T.MeshStandardMaterial>()
function film(tint: string) {
  let m = films.get(tint)
  if (!m) films.set(tint, m = new T.MeshStandardMaterial({ color: tint, roughness: .48, side: T.DoubleSide,
    normalMap: paintedMap('filmwrap', 'normal'), normalScale: new T.Vector2(1.1, 1.1),
    map: canvasMap(256, 128, c => {
      const r = random(tint.charCodeAt(1) * 3 + tint.charCodeAt(4))
      c.fillStyle = '#f2f0e8'; c.fillRect(0, 0, 256, 128)
      // What shows through the film, and grime at the foot.
      for (let i = 0; i < 60; i++) { c.fillStyle = ['#8a6a4a30', '#4a6a5a28', '#a8362a26', '#3a3a3a22'][i % 4]; c.beginPath(); c.ellipse(r() * 256, 40 + r() * 80, 4 + r() * 22, 3 + r() * 12, r() * 3, 0, 7); c.fill() }
      for (let i = 0; i < 90; i++) { c.strokeStyle = r() < .5 ? '#ffffffb0' : '#55504850'; c.lineWidth = .6 + r(); c.beginPath(); const x = r() * 256, y = r() * 128; c.moveTo(x, y); c.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 30); c.stroke() }
      const foot = c.createLinearGradient(0, 80, 0, 128)
      foot.addColorStop(0, '#3a2c1800'); foot.addColorStop(1, '#3a2c18a0')
      c.fillStyle = foot; c.fillRect(0, 80, 256, 48)
    }) }))
  return m
}

// One bag, its foot at y 0: a lumpy sack gathered into two loose ears at the neck.
function plasticBag(size: number, tint: string, r: () => number) {
  const body = new T.SphereGeometry(1, 28, 20), at = body.attributes.position, a = r() * 9, b = r() * 9
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const k = 1 + .17 * Math.sin(x * 3.1 + a) * Math.sin(z * 2.7 + b) + .09 * Math.sin(y * 7 + x * 5 + b) + .055 * Math.sin(x * 11 - z * 13 + a) + .03 * Math.sin(y * 19 + z * 17)
    const neck = T.MathUtils.smoothstep(y, .55, 1)
    x *= k * (1 - neck * .72); z *= k * (1 - neck * .72)
    y = y < -.45 ? -.45 + (y + .45) * .15 : y * k + neck * .18
    at.setXYZ(i, x * size, (y + .53) * size * .78, z * size * .92)
  }
  body.computeVertexNormals()
  const ears = [-1, 1].map(side => {
    const ear = new T.ConeGeometry(size * .2, size * .5, 7, 3, true)
    ear.scale(1, 1, .3)
    ear.rotateZ(-side * (.5 + r() * .7))
    ear.translate(side * size * .17, size * 1.5, 0)
    return ear
  })
  return new T.Mesh(mergeGeometries([body, ...ears])!, film(tint))
}

export function bagHeap(wide = 1, deep = .6, seed = 1, count = 9) {
  const g = new T.Group(), r = random(seed * 577 + 9)
  const tints = ['#d9d6cc', '#cfcbc0', '#c7a9a4', '#d9d6cc', '#9fb0b8', '#c9b27a', '#34342f']
  for (let i = 0; i < count; i++) {
    const top = i > count * .65, size = .09 + r() * .075
    const bag = plasticBag(size, tints[Math.floor(r() * tints.length)], r)
    const spread = top ? .45 : 1
    bag.position.set((r() - .5) * (wide - .24) * spread, top ? .09 + r() * .07 : 0, (r() - .5) * (deep - .2) * spread)
    bag.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .6)
    g.add(bag)
  }
  // Loose paper and peel trodden out round the foot.
  const scraps = ['#cfc8b4', '#d9d5c8', '#b08a52', '#8d8a7c'].map(color => new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  for (let i = 0; i < 46; i++) {
    const sheet = new T.PlaneGeometry(.02 + r() * .11, .02 + r() * .08, 3, 2), p = sheet.attributes.position
    for (let k = 0; k < p.count; k++) p.setZ(k, r() * .022)
    sheet.computeVertexNormals()
    const m = new T.Mesh(sheet.rotateX(-Math.PI / 2), scraps[i % scraps.length])
    m.position.set((r() - .5) * wide * 1.6, .004 + r() * .004, (r() - .5) * deep * 1.5)
    m.rotation.y = r() * 6.3
    g.add(m)
  }
  g.add(contactShadow(wide * 1.25, deep * 1.3))
  return g
}
