import * as T from 'three'
import { random, rod, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// One thing dropped on the paving: newsprint, a printed wrapper, a torn slip, a cigarette end, a crushed
// cigarette packet, a crown cork or a curl of orange peel. Picked by its index. Print and brands are invented.
const sheets = new Map<string, T.MeshStandardMaterial>()
function sheet(kind: number) {
  let material = sheets.get('' + kind)
  if (material) return material
  const r = random(61 + kind)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = ['#a39a82', '#8e3527', '#aba693', '#3f5c46'][kind]
    c.fillRect(0, 0, 128, 128)
    if (kind % 2 === 0) {
      // Columns of newsprint or a written slip, with one heavier heading.
      c.fillStyle = '#2b2820'
      if (!kind) c.fillRect(8, 8, 112, 14)
      for (let x = 116; x > 8; x -= 9) for (let y = 30; y < 118; y += 6) if (r() < .86) c.fillRect(x, y, 5, 4)
      if (!kind) { c.fillStyle = '#57534a'; c.fillRect(14, 68, 44, 42) }
    } else {
      // A wrapper: two bands and a roundel.
      c.fillStyle = '#c8bd98'; c.fillRect(0, 34, 128, 16); c.fillRect(0, 88, 128, 6)
      c.beginPath(); c.arc(64, 66, 20, 0, 7); c.fill()
      c.fillStyle = kind === 1 ? '#8e3527' : '#3f5c46'
      c.font = 'bold 24px serif'; c.textAlign = 'center'; c.fillText('\u798f', 64, 74)
    }
    // Trodden in: dirt and water marks.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(48,36,20,${.08 + r() * .2})`
      c.beginPath(); c.arc(r() * 128, r() * 128, 1 + r() * r() * 22, 0, 7); c.fill()
    }
  })
  material = new T.MeshStandardMaterial({ map, roughness: .72, side: T.DoubleSide })
  sheets.set('' + kind, material)
  return material
}

export function litterScrap(g: T.Object3D, index: number, at: XYZ, [w, d]: [number, number], color: string | T.Material) {
  const r = random(index * 131 + 5), made = new T.Group()
  made.position.set(...at)
  g.add(made)
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    made.add(mesh)
    return mesh
  }
  if (index % 5 === 3) {
    // Filter and paper, one end burnt. Some are bent where a heel caught them.
    const bend = index % 2 ? .007 : 0
    rod(made, [-.04, .0042, 0], [-.014, .0042, 0], .0043, '#a5783e', 8)
    rod(made, [-.014, .0042, 0], [.018, .0042, bend], .0041, '#c4beac', 8)
    rod(made, [.018, .0042, bend], [.023, .0042, bend * 1.6], .0036, '#2e2a24', 8)
  } else if (index % 11 === 4) {
    // A crown cork: a pressed cap with a crimped skirt.
    const metal = new T.MeshStandardMaterial({ color: index % 2 ? '#8d8a80' : '#8c6a2c', metalness: .75, roughness: .38 })
    const skirt = new T.CylinderGeometry(.0125, .0145, .006, 42, 1, true), p = skirt.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) {
      const k = 1 + .09 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 21)
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
    }
    skirt.computeVertexNormals()
    add(skirt.translate(0, .003, 0), metal)
    add(new T.CircleGeometry(.0126, 24).rotateX(-Math.PI / 2).translate(0, .006, 0), metal)
  } else if (index % 11 === 7) {
    // A crushed cigarette packet, its flap torn open.
    const box = new T.BoxGeometry(.056, .018, .086, 4, 1, 6), p = box.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), flat = .45 + .55 * Math.abs(Math.sin(z * 75 + index))
      p.setXYZ(i, x + .004 * Math.sin(z * 120), p.getY(i) * flat, z + .003 * Math.sin(x * 140))
    }
    box.computeVertexNormals()
    add(box.translate(0, .008, 0), sheet(index % 2 ? 1 : 3))
  } else if (index % 13 === 9) {
    // Orange peel: a thick cupped strip, pith up.
    for (const [side, tone, lift] of [[T.BackSide, '#a9561c', 0], [T.FrontSide, '#b9a577', .0016]] as const) {
      const cup = new T.SphereGeometry(.03, 14, 6, r() * 6, 3.6, 2.45, .6)
      const skin = new T.MeshStandardMaterial({ color: tone, roughness: .6, side })
      add(cup.scale(1, .75, .7).translate(0, .023 + lift, 0), skin)
    }
  } else {
    // A creased, torn sheet. A few are screwed into a loose ball.
    const ball = index % 9 === 2
    const shape = new T.PlaneGeometry(w, d, 8, 7).rotateX(-Math.PI / 2), p = shape.attributes.position
    const crush = index % 3 ? .005 : .012, ph = r() * 9
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), edge = Math.abs(x) > w * .49 || Math.abs(z) > d * .49
      const tear = edge ? .78 + r() * .28 : 1
      const fold = Math.abs(Math.sin(x * 70 + z * 45 + ph)) * crush + Math.abs(Math.sin(x * 33 - z * 90)) * crush * .5
      p.setXYZ(i, x * tear * (ball ? .55 : 1), fold + r() * .0025 + (ball ? r() * .024 : 0), z * tear * (ball ? .55 : 1))
    }
    const flat = shape.toNonIndexed()
    flat.computeVertexNormals()
    add(flat, typeof color === 'string' ? sheet((index + (index >> 3)) % 4) : color)
  }
  return made
}
