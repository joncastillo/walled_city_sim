import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let finish: T.MeshStandardMaterial | undefined
export function wornSteel() {
  if (finish) return finish
  const grain = canvasMap(256, 128, c => {
    const r = random(329)
    c.fillStyle = '#dddcd6'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,250,.32)' : 'rgba(74,60,42,.18)'
      c.fillRect(r() * 256, r() * 128, 1 + r() ** 3 * 48, .35 + r())
    }
    for (let i = 0; i < 75; i++) {
      c.fillStyle = 'rgba(78,52,28,.38)'
      c.beginPath()
      c.arc(r() * 256, r() * 128, .4 + r() ** 3 * 2, 0, Math.PI * 2)
      c.fill()
    }
  })
  finish = new T.MeshStandardMaterial({ color: '#aaa89c', map: grain, roughnessMap: grain, roughness: .58, metalness: .85 })
  return finish
}

// Draw the folded sheet edge-on in millimetres, then run it along the pin.
function fold(section: T.Shape, width: number) {
  const sheet = new T.ExtrudeGeometry(section, {
    depth: width - .24, bevelThickness: .12, bevelSize: .1, bevelSegments: 2, curveSegments: 10,
  })
  // Extrusion UVs start in millimetres. One patch covers a 40 by 20 mm strip.
  const uv = sheet.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 40 + .5, uv.getY(i) / 20)
  sheet.translate(0, 0, .12 - width / 2)
  sheet.scale(.001, .001, .001)
  sheet.rotateY(Math.PI / 2)
  sheet.setIndex([...Array(sheet.attributes.position.count).keys()])
  return sheet
}

// The lower strap steps out over the base. The upper one clears the rolled lid hem.
function knuckle(upper: boolean) {
  const section = new T.Shape()
  const face = upper ? 1.55 : .25
  section.moveTo(face, 6)
  section.lineTo(face + 1, 6)
  section.absarc(5.6, 0, 3, Math.atan2(2.4, -1.8), Math.PI, true)
  section.lineTo(2.75, 2)
  section.closePath()
  const bore = new T.Path()
  bore.absarc(5.6, 0, 1.65, 0, Math.PI * 2, false)
  section.holes.push(bore)
  const geo = fold(section, 7.7)
  if (!upper) geo.rotateZ(Math.PI)
  return geo
}

function leaf() {
  const plate = new T.Shape()
  plate.moveTo(-19.9, 0)
  plate.lineTo(19.9, 0)
  plate.lineTo(19.9, 6)
  plate.quadraticCurveTo(19.9, 8, 17.9, 8)
  plate.lineTo(-17.9, 8)
  plate.quadraticCurveTo(-19.9, 8, -19.9, 6)
  plate.closePath()
  const geo = fold(plate, 1.2)
  geo.rotateY(-Math.PI / 2)
  return geo
}

export function hinges(g: T.Group, back: number, spacing: number, steel: T.Material, dark: T.Material) {
  const axis = .0655, pin = back - .0056
  const plate = leaf(), lower = knuckle(false), upper = knuckle(true)
  const head = new T.SphereGeometry(.00185, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2)
  head.scale(1, .58, 1)
  head.rotateX(-Math.PI / 2)
  for (const x of [-spacing, spacing]) {
    rod(g, [x - .0204, axis, pin], [x + .0204, axis, pin], .0014, dark, 16)
    for (const end of [-1, 1]) {
      const cap = new T.Mesh(head, steel)
      cap.rotation.y = -end * Math.PI / 2
      cap.position.set(x + end * .02045, axis, pin)
      g.add(cap)
    }
    for (let k = -2; k <= 2; k++) {
      const roll = new T.Mesh(k % 2 ? upper : lower, steel)
      roll.position.set(x + k * .0082, axis, back)
      g.add(roll)
    }
    for (const side of [-1, 1]) {
      const z = back - (side > 0 ? .00205 : .00075)
      const strap = new T.Mesh(plate, steel)
      strap.rotation.z = side > 0 ? 0 : Math.PI
      strap.position.set(x, axis + side * .00625, z)
      g.add(strap)
      for (const offset of [-.013, .013]) {
        const rivet = new T.Mesh(head, steel)
        rivet.position.set(x + offset, axis + side * .01025, z - .00065)
        g.add(rivet)
      }
    }
  }
}

// Open saddles leave a bore for the folded wire and two flat ears for the rivets.
export function handleClips(grip: T.Group, steel: T.Material, lie: number) {
  const clip = new T.Shape()
  clip.moveTo(-9.5, -3.15)
  clip.lineTo(-3.5, -3.15)
  clip.absarc(0, 0, 3.5, Math.PI, 0, true)
  clip.lineTo(3.5, -3.15)
  clip.lineTo(9.5, -3.15)
  clip.lineTo(9.5, -2.15)
  clip.lineTo(4.6, -2.15)
  clip.absarc(0, 0, 4.6, 0, Math.PI, false)
  clip.lineTo(-4.6, -2.15)
  clip.lineTo(-9.5, -2.15)
  clip.closePath()
  const saddle = fold(clip, 7)
  const head = new T.SphereGeometry(.0018, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)
  for (const end of [-1, 1]) {
    const x = end * .054
    const mount = new T.Mesh(saddle, steel)
    mount.position.set(x, lie, -.004)
    grip.add(mount)
    for (const z of [-.0112, .0032]) {
      const rivet = new T.Mesh(head, steel)
      rivet.position.set(x, lie - .002, z)
      grip.add(rivet)
    }
  }
}
