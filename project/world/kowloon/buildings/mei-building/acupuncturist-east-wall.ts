// The foot of the east wall in the acupuncturist's home, and the spare table stood against it below the point chart.
// No photo shows this home, so both are analogues of period flats, not records.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { foldedTable } from '../../../../components/household/folding-table'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { add, printed } from '../../../../components/household/acupuncture-things'
import { tag } from '../../../../../engine/tag'

// A skirting of dark oil paint on cement, 1.28 m a picture: dust along its top, mop splashes and kicks at the foot,
// and chips down to the grey.
const paint = () => printed('acu-skirting', 1024, 96, (c, r) => {
  c.fillStyle = '#37483b'; c.fillRect(0, 0, 1024, 96)
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 2 ? 'rgba(20,24,16,.22)' : 'rgba(150,162,128,.12)'
    c.fillRect(r() * 1024, r() * 96, 1 + r() * 5, 1 + r() * 2)
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * 1000, y = i % 3 ? 62 + r() * 30 : r() * 80, size = 3 + r() * r() * 17
    c.fillStyle = '#8b8574'
    c.beginPath()
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2, out = size * (.45 + r() * .55)
      c.lineTo(x + Math.cos(a) * out * 1.5, y + Math.sin(a) * out * .7)
    }
    c.fill()
  }
  const dust = c.createLinearGradient(0, 0, 0, 30)
  dust.addColorStop(0, 'rgba(176,164,134,.75)'); dust.addColorStop(1, 'rgba(176,164,134,0)')
  c.fillStyle = dust; c.fillRect(0, 0, 1024, 30)
  const splash = c.createLinearGradient(0, 46, 0, 96)
  splash.addColorStop(0, 'rgba(48,36,22,0)'); splash.addColorStop(1, 'rgba(48,36,22,.7)')
  c.fillStyle = splash; c.fillRect(0, 46, 1024, 50)
}, .6)

// Dirt the mop pushes into the angle: thickest at the wall, on the canvas's right.
function grit() {
  const material = printed('acu-skirting-grit', 64, 256, (c, r) => {
    c.clearRect(0, 0, 64, 256)
    for (let i = 0; i < 900; i++) {
      const near = r() ** 2
      c.fillStyle = `rgba(36,27,16,${(1 - near) * (.2 + r() * .45)})`
      c.fillRect(63 - near * 60, r() * 256, 1 + r() * 3, 1 + r() * 3)
    }
  }, 1)
  material.transparent = true
  material.depthWrite = false
  return material
}

// 'face' is the wall surface, x; the runs are [from, to] along z, stopping at the door's casing.
export function eastWallFoot(parent: T.Object3D, floor: number, face: number, runs: [number, number][]) {
  const finish = paint(), dirt = grit()
  for (const [from, to] of runs) {
    const long = to - from, mid = (from + to) / 2
    const strip = new RoundedBoxGeometry(.012, .11, long, 2, .004)
    const at = strip.attributes.position, uv = strip.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getZ(i) + long / 2) / 1.28, at.getY(i) / .11 + .5)
    add(parent, strip, finish, [face - .006, floor + .059, mid])
    const lie = new T.PlaneGeometry(.09, long).rotateX(-Math.PI / 2), along = lie.attributes.uv
    for (let i = 0; i < along.count; i++) along.setY(i, along.getY(i) * long / .5)
    add(parent, lie, dirt, [face - .057, floor + .0065, mid]).castShadow = false
  }
}

// The round table for when there are guests, folded and leaned on the wall with its legs to the room. 'z' is its
// middle. It leans by 'tilt', so the top of the board rests on the wall and its foot stands clear of the skirting.
export function spareTable(parent: T.Object3D, floor: number, face: number, z: number) {
  const tilt = .16, lean = new T.Group(), table = foldedTable('#7c3020')
  table.rotation.y = -Math.PI / 2
  lean.add(table)
  lean.position.set(face - .113, floor + .006, z)
  lean.rotation.z = -tilt
  lean.traverse(o => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  const shade = contactShadow(.2, .5, .007)
  shade.position.x = face - .11
  shade.position.y += floor
  shade.position.z = z
  parent.add(tag(lean, 'thing-folding-table'), shade)
}
