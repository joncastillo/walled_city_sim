import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { box, random, rod, wire } from '../../../../engine/objects'

// The picture tube seen from behind: flared funnel in black graphite, rim band, yoke, neck and base.
// Origin at the middle of the face; the neck runs toward +Z.
export function pictureTube() {
  const g = new T.Group()
  const graphite = graphiteCoating()
  const band = new T.MeshStandardMaterial({ color: '#77746a', roughness: .45, metalness: .8 })
  // A squarish funnel: each ring blends from the rounded rectangle of the face to the round neck.
  const rings = [[0, .152, .128, .16], [.035, .15, .126, .2], [.07, .116, .098, .34], [.108, .062, .056, .65], [.14, .028, .028, 1]]
  const sides = 40, points: number[] = [], uv: number[] = [], index: number[] = []
  for (const [z, w, h, roundness] of rings) for (let i = 0; i <= sides; i++) {
    const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), power = 2 / (2 + (1 - roundness) * 8)
    const shape = power + (1 - power) * Math.max(0, roundness - .65) * 2.8
    const x = Math.sign(c) * Math.abs(c) ** shape * w, y = Math.sign(s) * Math.abs(s) ** shape * h
    points.push(x, y, z)
    uv.push(.5 + x / .31, .5 + y / .26)
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
    const at = j * (sides + 1) + i, next = at + sides + 1
    index.push(at, at + 1, next, at + 1, next + 1, next)
  }
  const funnel = new T.BufferGeometry()
  funnel.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  funnel.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  funnel.setIndex(index)
  funnel.computeVertexNormals()
  g.add(new T.Mesh(funnel, graphite))
  // Steel tension band with its earth braid and four fixing ears.
  for (const s of [-1, 1]) {
    box(g, [0, s * .128, .014], [.3, .006, .022], band)
    box(g, [s * .153, 0, .014], [.006, .25, .022], band)
    for (const t of [-1, 1]) {
      box(g, [s * .155, t * .128, .012], [.028, .028, .004], band)
      rod(g, [s * .158, t * .132, .012], [s * .158, t * .132, .02], .006, '#3a352c', 8)
    }
  }
  wire(g, [[-.153, .12, .03], [-.09, .07, .085], [-.02, .05, .11], [.09, -.02, .08], [.153, -.11, .03]], .0024, '#8a7a5a')
  deflectionYoke(g, band)
  // Glass neck with the electron gun showing inside, then the base and its socket.
  const neck = new T.Mesh(new T.CylinderGeometry(.017, .017, .075, 20, 1, true),
    new T.MeshPhongMaterial({ color: '#bcd4d0', transparent: true, opacity: .28, depthWrite: false, shininess: 120, specular: '#ffffff' }))
  neck.rotation.x = Math.PI / 2
  neck.position.z = .212
  g.add(neck)
  for (let i = 0; i < 5; i++) rod(g, [0, 0, .19 + i * .012], [0, 0, .197 + i * .012], .0095 - i % 2 * .002, band, 12)
  rod(g, [0, 0, .249], [0, 0, .266], .022, '#4a2f1c', 18)
  for (let i = 0; i < 5; i++) {
    const x = Math.cos(i * 1.4) * .014, y = Math.sin(i * 1.4) * .014
    wire(g, [[x, y, .265], [x * 1.6, y - .03, .266], [x, -.075 - i * .004, .23]], .0018, ['#b3271e', '#2c4a7a', '#d0a02c', '#2a6a46', '#d8d2c0'][i])
  }
  return g
}

// Dust catches on the upper shoulder. The yoke shelters the graphite near the neck.
function graphiteCoating() {
  const map = canvasMap(384, 320, c => {
    const r = random(339)
    const coat = c.createLinearGradient(0, 0, 0, 320)
    coat.addColorStop(0, '#847b6a')
    coat.addColorStop(.45, '#524e48')
    coat.addColorStop(1, '#363535')
    c.fillStyle = coat
    c.fillRect(0, 0, 384, 320)
    const shade = c.createRadialGradient(192, 160, 58, 192, 160, 116)
    shade.addColorStop(0, '#140f0ac9')
    shade.addColorStop(1, '#140f0a00')
    c.fillStyle = shade
    c.fillRect(0, 0, 384, 320)
    for (let i = 0; i < 18000; i++) {
      const x = r() * 384, y = r() * 320
      c.fillStyle = i % 3 ? '#211c1830' : '#e3cfaa45'
      c.globalAlpha = .9 - y / 520
      c.fillRect(x, y, .6 + r() ** 5 * 3, .7 + r())
    }
  })
  const dust = map.clone()
  dust.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: dust, roughness: 1, bumpMap: dust, bumpScale: .00018 })
}

// Profiles in mm from the tube axis and face. The winding returns through the bore of the ferrite core.
function deflectionYoke(g: T.Group, steel: T.Material) {
  const ferrite = new T.MeshStandardMaterial({ color: '#34302d', roughness: .72 })
  const sleeve = new T.MeshStandardMaterial({ color: '#bb9d68', roughness: .65 })
  const copper = new T.MeshStandardMaterial({ color: '#be622c', roughness: .34, metalness: .48 })
  function turn(profile: number[][], material: T.Material) {
    const section = profile.map(([r, z]) => new T.Vector2(r / 1000, z / 1000))
    const shape = new T.LatheGeometry([...section, section[0]], 48).rotateX(Math.PI / 2)
    g.add(new T.Mesh(shape, material))
  }
  turn([[68, 127], [69, 128.5], [41, 160.4], [38, 162.3], [31, 162.3], [30, 160.5], [58, 128.6], [61, 127]], ferrite)
  turn([[72, 120], [72, 123], [58.3, 123], [25.8, 160], [23, 164], [23, 178], [17.2, 178], [17.2, 158], [53, 120]], sleeve)
  turn([[25, 166], [25, 175], [23.2, 175], [23.2, 166]], steel)
  // Insulating strip just below the outer turns, with a separate tab for each lead.
  box(g, [0, -.0568, .15], [.045, .003, .0012], sleeve)
  for (let pin = 0; pin < 4; pin++) {
    box(g, [yokePinX(pin), -.0599, .15], [.005, .003, .004], steel)
  }
  const windings: T.BufferGeometry[] = [], ties: T.BufferGeometry[] = []
  const loop = [[68, 125], [71, 127], [70, 130], [42, 162], [39, 164], [30, 164], [28, 161], [29, 159], [58, 126], [61, 125]]
  for (let i = 0; i < 64; i++) {
    const angle = i * Math.PI / 32, tie = i % 16 === 0
    const path = loop.map(([r, z]) => new T.Vector3(r * Math.cos(angle), r * Math.sin(angle), z).multiplyScalar(.001))
    const curve = new T.CatmullRomCurve3(path, true, 'catmullrom', .18)
    const strand = new T.TubeGeometry(curve, 28, tie ? .00147 : .00114, 6, true)
    if (tie) ties.push(strand)
    else windings.push(strand)
  }
  g.add(new T.Mesh(mergeGeometries(windings), copper), new T.Mesh(mergeGeometries(ties), sleeve))
}

// Terminal centres across the yoke in metres, relative to the tube axis.
export function yokePinX(pin: number) {
  return (pin - 1.5) * .012
}
