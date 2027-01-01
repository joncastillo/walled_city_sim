import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A cast lever on the raised rib. Dimensions in metres, in the open leaf's axes.
function lever(leaf: T.Group, seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 128, c => {
    const patina = c.createLinearGradient(0, 0, 128, 0)
    patina.addColorStop(0, '#513b26')
    patina.addColorStop(.45, '#79603c')
    patina.addColorStop(.8, '#b49359')
    patina.addColorStop(1, '#83643e')
    c.fillStyle = patina
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? 'rgba(30,23,14,.23)' : 'rgba(233,207,147,.28)'
      c.fillRect(r() * 128, r() * 128, .5 + r() ** 3 * 6, .5 + r())
    }
  })
  map.wrapS = T.ClampToEdgeWrapping
  const brass = new T.MeshStandardMaterial({ map, metalness: .48, roughness: .4, bumpMap: map, bumpScale: .015 })
  const base = new T.Group()
  base.position.set(-.34, .9, 0)
  leaf.add(base)
  // Stepped socket and a narrow lip at the pivot.
  for (const [start, end, radius] of [[.0186, .022, .014], [.0222, .032, .0105], [.0322, .037, .012]]) {
    rod(base, [0, 0, start], [0, 0, end], radius, brass, 20)
  }

  // Bend the shank into a straight neck for the cord, then flare the grip under the fingers.
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, .0373), new T.Vector3(0, 0, .049),
    new T.Vector3(0, -.005, .061), new T.Vector3(0, -.017, .066),
    new T.Vector3(0, -.03, .066), new T.Vector3(0, -.041, .066),
    new T.Vector3(.012, -.065, .065), new T.Vector3(.035, -.092, .06),
    new T.Vector3(.039, -.1, .06),
  ])
  const steps = 56, sides = 16
  const grip = new T.TubeGeometry(path, steps, .007, sides)
  const { position, normal } = grip.attributes
  for (let i = 0; i <= steps; i++) {
    const centre = path.getPointAt(i / steps)
    const swell = T.MathUtils.smoothstep(-centre.y, .043, .09)
    const tip = Math.max(0, (i - steps + 4) / 4)
    const radius = (.007 + .004 * swell) * Math.sqrt(1 - tip * tip)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      const offset = new T.Vector3().fromBufferAttribute(normal, k).multiplyScalar(radius)
      position.setXYZ(k, centre.x + offset.x, centre.y + offset.y, centre.z + offset.z * (1 - .36 * swell))
    }
  }
  grip.computeVertexNormals()
  base.add(new T.Mesh(grip, brass))
}

// Wind the cord twice at either end. Work in frame space so the free span follows the leaf angle.
export function tiedHandle(frame: T.Object3D, leaf: T.Group, steel: T.Material, seed: number) {
  lever(leaf, seed)
  rod(frame, [.13, .425, .0246], [.13, .425, .041], .007, steel, 16)
  rod(frame, [.13, .425, .0413], [.13, .425, .045], .012, steel, 16)

  const fibre = canvasMap(32, 32, c => {
    c.fillStyle = '#988866'
    c.fillRect(0, 0, 32, 32)
    for (let x = -32; x < 32; x += 16) {
      c.strokeStyle = '#756348'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 32, 32)
      c.stroke()
    }
  })
  const twine = new T.MeshStandardMaterial({ map: fibre, roughness: .94, bumpMap: fibre, bumpScale: .04 })
  const points: T.Vector3[] = []
  const local = (x: number, y: number, z: number) =>
    new T.Vector3(x, y, z).applyQuaternion(leaf.quaternion).add(leaf.position)
  points.push(local(-.359, .833, .083), local(-.35, .858, .08))
  for (let i = 0; i <= 32; i++) {
    const a = 1.3 - i * Math.PI / 8
    points.push(local(-.34 + .0097 * Math.cos(a), .865 + i * .00031, .066 + .0097 * Math.sin(a)))
  }
  points.push(local(-.327, .875, .074))
  const start = points[points.length - 1]
  const end = new T.Vector3(.1356, .43268, .0375)
  for (let i = 1; i < 16; i++) {
    const t = i / 16
    const v = start.clone().lerp(end, t)
    v.y -= .09 * t * (1 - t)
    points.push(v)
  }
  for (let i = 0; i <= 32; i++) {
    const a = .94 - i * Math.PI / 8
    points.push(new T.Vector3(.13 + .0095 * Math.cos(a), .425 + .0095 * Math.sin(a), end.z - i * .00031))
  }
  points.push(new T.Vector3(.147, .421, .0276), new T.Vector3(.153, .388, .033))
  const path = new T.CatmullRomCurve3(points)
  const length = path.getLength()
  fibre.repeat.x = Math.round(length / .008)
  // Sample closely enough to keep the inside of each turn clear of the metal.
  frame.add(new T.Mesh(new T.TubeGeometry(path, Math.ceil(length / .0025), .002, 8), twine))
}
