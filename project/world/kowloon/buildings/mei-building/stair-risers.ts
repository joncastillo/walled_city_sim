// The bare concrete of the upper flights: a cast face under each plank, scuffed by toes and dribbled with cement, and
// the rendered kerb that closes the open side of a flight, broken back to brick here and there. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { stair } from './plan'

const faces: T.Material[] = []
let render: T.Material | undefined, raw: T.Material | undefined

function concrete(seed: number, base: string) {
  const r = random(seed)
  const map = canvasMap(512, 128, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .5 ? '#14100b22' : '#cfc8b41c'
      c.beginPath(); c.ellipse(r() * 512, r() * 128, 8 + r() * 60, 4 + r() * 26, 0, 0, 7); c.fill()
    }
    // The print of the shutter boards, and the holes the air left.
    c.fillStyle = '#0e0b0755'
    for (const at of [34 + r() * 14, 80 + r() * 18]) c.fillRect(0, at, 512, 1.5)
    for (let i = 0; i < 320; i++) {
      c.fillStyle = r() < .65 ? '#15100a77' : '#ddd5c038'
      c.beginPath(); c.arc(r() * 512, r() * 128, .3 + r() ** 4 * 2, 0, 7); c.fill()
    }
    // Toe scuffs across the lower half, cement run down from above, and dirt banked in the angle.
    for (let i = 0; i < 55; i++) {
      c.strokeStyle = r() < .5 ? '#d3cab033' : '#0c090655'
      c.lineWidth = 1 + r() * 3
      const x = 90 + r() * 330, y = 62 + r() * 56
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 4 - r() * 8, x + 10 + r() * 30, y + r() * 6); c.stroke()
    }
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#b6ae9a24'
      const x = r() * 512
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 6 + r() * 12, 0); c.lineTo(x + 4, 16 + r() * 60); c.fill()
    }
    const foot = c.createLinearGradient(0, 128, 0, 92)
    foot.addColorStop(0, '#0b0805d0'); foot.addColorStop(1, '#0b080500')
    c.fillStyle = foot
    c.fillRect(0, 92, 512, 36)
    // The top arris knocked off, showing stones.
    for (let i = 0; i < 26; i++) {
      const x = r() * 512
      c.fillStyle = '#8f8672'
      c.beginPath(); c.ellipse(x, r() * 4, 3 + r() * 14, 2 + r() * 6, 0, 0, 7); c.fill()
      c.fillStyle = '#3d352a'
      c.beginPath(); c.arc(x + r() * 8, 2 + r() * 4, 1 + r() * 2.4, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: .93 })
}

function add(g: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, yaw = 0) {
  const mesh = new T.Mesh(geometry, finish)
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = true
  g.add(mesh)
}

// The face under step 'top', looking down the flight ('way' is +1 when it looks east).
export function riser(g: T.Object3D, step: number, x: number, top: number, rise: number, z: number, wide: number, way: 1 | -1) {
  if (!faces.length) for (let i = 0; i < 4; i++) faces.push(concrete(510 + i, ['#6b6253', '#5f584b', '#736956', '#655c4c'][i]))
  const shape = new T.PlaneGeometry(wide, rise - .004)
  add(g, shape, faces[step % 4], x + way * .0012, top - rise / 2 - .002, z, way * Math.PI / 2)
}

// The kerb of one flight from x0, climbing 'way' along x from 'base', its middle at z.
export function kerb(g: T.Object3D, x0: number, way: 1 | -1, base: number, rise: number, z: number, seed: number) {
  render ??= concrete(530, '#8d7f62')
  raw ??= new T.MeshStandardMaterial({ color: '#7c4330', roughness: .95 })
  const t = stair.tread, r = random(seed), tall = .086, deep = .142
  for (let i = 0; i < 8; i++) {
    const shape = new T.BoxGeometry(t - .004, tall, deep, 12, 3, 4), at = shape.attributes.position
    const broke = r() < .4 ? (r() - .5) * t * .7 : 9
    // No edge stays straight: the render is lumpy, and where it has broken the top drops away.
    for (let v = 0; v < at.count; v++) {
      const x = at.getX(v), y = at.getY(v), side = at.getZ(v)
      const lump = Math.sin(x * 97 + side * 61 + i) * Math.sin(y * 133 + x * 41 + seed) * .0032
      const bite = y > tall * .3 ? Math.max(0, 1 - Math.abs(x - broke) / .05) * .034 : 0
      at.setXYZ(v, x, y + lump - bite, side + lump * 1.4)
    }
    shape.computeVertexNormals()
    const x = x0 + way * (i + .5) * t, y = base + (i + 1) * rise
    add(g, shape, render, x, y + tall / 2 - .002, z)
    if (broke < 9) add(g, new T.BoxGeometry(.062, .012, deep + .005), raw, x + broke, y + tall - .042, z)
  }
}
