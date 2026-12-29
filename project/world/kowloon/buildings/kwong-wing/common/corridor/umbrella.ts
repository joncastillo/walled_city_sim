import * as T from 'three'
import { oliveCover } from './olive-cover'
import { umbrellaRow } from '../../../../../../components/household/umbrella'
import { canopy, strapAt } from '../../../../../../components/household/umbrella/canopy'
import { chipped, scuffs, softBox } from '../../../../../../components/household/worn-kit'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { asCloth } from '../../../../../../materials/grain'

// Keep the middle hook on its own peg and retain the row's slight splay.
// Dimensions in metres. Colours and fittings are inferred, as in the shared row.
const top = -.165
function dimensions(length: number) {
  const drop = length * .7
  return { length, drop, foot: top - drop, waist: top - drop * strapAt }
}

type Size = ReturnType<typeof dimensions>
const beltRadius = .0395

function turned(parent: T.Group, finish: T.Material, profile: number[][]) {
  const shape = profile.map(([r, y]) => new T.Vector2(r, y))
  const mesh = new T.Mesh(new T.LatheGeometry(shape, 20), finish)
  parent.add(mesh)
  return mesh
}

function handle(g: T.Group, wood: T.Material, brass: T.Material, steel: T.Material, foot: number) {
  // The peg centre in the tilted umbrella's frame is (25.6, -19.5) mm.
  const bend = new T.Mesh(new T.TorusGeometry(.026, .0115, 20, 36, Math.PI), wood)
  bend.position.set(.026, -.0257, 0)
  const grain = bend.geometry.attributes.uv
  for (let i = 0; i < grain.count; i++) grain.setX(i, .26 + .37 * grain.getX(i))
  g.add(bend)
  const stem = turned(g, wood, [
    [.0115, -.108], [.0118, -.098], [.011, -.055], [.0115, -.0257],
  ])
  const hook = turned(g, wood, [
    [0, -.092], [.005, -.091], [.009, -.088], [.011, -.085], [.0115, -.081], [.0115, -.0257],
  ])
  hook.position.x = .052
  for (const leg of [stem, hook]) {
    // Continue the same strip of varnish round the bend and down both legs.
    const { uv, position } = leg.geometry.attributes
    const direction = leg === hook ? -1 : 1
    for (let i = 0; i < uv.count; i++) {
      const distance = -.0257 - position.getY(i)
      const along = (leg === hook ? .26 : .63) + direction * distance / .25
      uv.setXY(i, along, .25 + direction * uv.getX(i))
    }
  }
  turned(g, brass, [
    [.0052, -.131], [.008, -.131], [.0088, -.13], [.0088, -.128], [.012, -.127],
    [.0125, -.126], [.0125, -.124], [.012, -.1235], [.012, -.112], [.0126, -.111],
    [.0126, -.109], [.0115, -.108],
  ])
  turned(g, steel, [[.0052, foot], [.0052, -.131]])
  const catchPlate = softBox(g, [0, -.146, .0071], [.0038, .014, .0012], brass, .0005, .019)
  catchPlate.rotation.x = .18
}

function strap(g: T.Group, brass: T.Material, waist: number, tan = false) {
  const map = canvasMap(512, 48, c => {
    c.fillStyle = tan ? '#997455' : '#353134'
    c.fillRect(0, 0, 512, 48)
    for (const y of [3, 43]) {
      c.fillStyle = '#171518'
      c.fillRect(0, y - 1, 512, 4)
      c.fillStyle = tan ? '#d3b895' : '#93877c'
      for (let x = 0; x < 512; x += 8) c.fillRect(x, y, 5, 1.5)
    }
  })
  const cloth = asCloth(new T.MeshStandardMaterial({ map, roughness: .78, side: T.DoubleSide }))
  // One continuous turn plus a short overlap. Round off the two free corners.
  const arc = 2 * Math.PI + .85
  const band = new T.CylinderGeometry(1, 1, .018, 96, 8, true, .32 - arc, arc)
  const { position, uv } = band.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i) * 2 - 1
    const r = beltRadius + .0013 * u
    const a = .32 + (u - 1) * arc - .12 * u ** 30 * v ** 4
    position.setXYZ(i, r * Math.sin(a), .009 * v - .001 * u, r * Math.cos(a))
  }
  band.computeVertexNormals()
  const belt = new T.Mesh(band, cloth)
  belt.position.y = waist
  g.add(belt)
  const stud = turned(g, brass, [
    [.0056, 0], [.006, .0005], [.006, .0013], [.0055, .0017], [.0048, .0016],
    [.0044, .002], [.003, .0026], [0, .0029],
  ])
  stud.rotation.x = Math.PI / 2
  stud.position.set(0, waist - .001, beltRadius + .0014)
}

function cover(g: T.Group, steel: T.Material, { drop, waist, foot }: Size) {
  const { mesh } = canopy('#43454a', drop, 3)
  const { position, uv } = mesh.geometry.attributes
  // Compress the folds inside the binding and gather them into the ferrule.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i) + top
    const r = Math.hypot(x, z)
    const press = 1 - T.MathUtils.smoothstep(Math.abs(y - waist), .015, .04)
    const gather = 1 - T.MathUtils.smoothstep(y - foot, 0, .032)
    const bound = T.MathUtils.lerp(r, .03915 + .04 * (r - .039), press)
    const scale = T.MathUtils.lerp(bound, .0076, gather) / r
    position.setXYZ(i, x * scale, y, z * scale)
    // The rib pockets end on the high point of each scallop.
    const samples = mesh.geometry.parameters.radialSegments / 8
    if (uv.getY(i) === 1 && i % samples === Math.round(.3 * samples)) {
      const bead = turned(g, steel, [
        [.0016, 0], [.0016, .007], [.0029, .008], [.0031, .01], [.0027, .012], [.0016, .013], [0, .0134],
      ])
      bead.position.set(x, top, z)
    }
  }
  mesh.geometry.computeVertexNormals()
  g.add(mesh)
}

function ferrule(g: T.Group, steel: T.Material, rubber: T.Material, { length, foot }: Size) {
  turned(g, rubber, [
    [.007, foot - .01], [.0086, foot - .009], [.0086, foot - .003], [.009, foot - .002], [.009, foot - .001],
    [.0076, foot], [.0052, foot],
  ])
  turned(g, steel, [
    [0, -length], [.003, -length + .001], [.004, -length + .004], [.0058, foot - .014], [.007, foot - .01],
  ])
}

export function corridorUmbrellas() {
  const row = umbrellaRow(7)
  const sticks = row.children.filter(o => o instanceof T.Group)
  const brass = new T.MeshStandardMaterial({ color: '#bb945a', map: scuffs(), metalness: .62, roughness: .39 })
  const steel = chipped('#898477')
  const rubber = new T.MeshStandardMaterial({ color: '#322d2b', map: scuffs(), roughness: .72 })
  for (const index of [3, 4]) {
    const stick = sticks[index]
    const grip = stick?.children.find(o => o instanceof T.Mesh && o.geometry instanceof T.TubeGeometry)
    if (!(grip instanceof T.Mesh)) continue
    const olive = index === 4
    const size = dimensions(olive ? .793 : .711)
    stick.clear()
    if (olive) {
      // Seat the inside of the bend on the 8 mm peg after the row's splay.
      const seat = new T.Vector3(.026, -.0194, 0).applyQuaternion(stick.quaternion)
      stick.position.add(new T.Vector3(.026, -.019, 0).sub(seat))
    }
    handle(stick, grip.material, brass, steel, size.foot)
    if (olive) oliveCover(stick, top, size.drop, beltRadius, steel, rubber)
    else cover(stick, steel, size)
    ferrule(stick, steel, rubber, size)
    strap(stick, brass, size.waist, olive)
  }
  return row
}
