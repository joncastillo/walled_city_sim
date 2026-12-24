import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A three blade ceiling fan in painted steel, hung from the origin, turning slowly. All fans share one rotor shape
// and its paint; the rotor turns as it is drawn, so no scene has to update it.
const enamel = new T.MeshStandardMaterial({ color: '#c4bc9e', roughness: .42, metalness: .3 })
const flex = new T.MeshStandardMaterial({ color: '#4a3c28', roughness: .7 })
const vane = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .5, metalness: .25 })
const brass = new T.MeshStandardMaterial({ color: '#a8884c', roughness: .34, metalness: .85 })
const dark = new T.MeshStandardMaterial({ color: '#2c261c', roughness: .8 })
let rotorShape: T.BufferGeometry | undefined

// The rotor's picture. The lower three quarters is a blade, root to tip from left to right, with the grey felt
// that dust builds along the edge that cuts the air; the strip above paints the irons and screws.
function painted() {
  if (vane.map) return
  vane.map = canvasMap(512, 256, c => {
    const r = random(7741)
    c.fillStyle = '#cbc2a4'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 120; i++) {
      c.fillStyle = r() < .6 ? '#7a5c2a16' : '#fff8e014'
      c.beginPath()
      c.ellipse(r() * 512, 64 + r() * 192, 6 + r() * 40, 3 + r() * 16, 0, 0, 7)
      c.fill()
    }
    // Rows 64 to 256 of the canvas are the blade; its leading edge is at the bottom.
    for (let i = 0; i < 2600; i++) {
      const deep = r() ** 3 * 46, x = r() * 512
      c.fillStyle = `rgba(52,44,32,${.1 + .4 * (1 - deep / 46) * (.35 + .65 * x / 512)})`
      c.fillRect(x, 256 - deep, 1 + r() * 4, 1 + r() * 3)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = '#3a2a1660'
      c.fillRect(r() * 512, 64 + r() * 192, 1 + r() * 2, 1 + r())
    }
    // Paint rubbed through to primer and rust at the tip.
    for (let i = 0; i < 26; i++) {
      c.fillStyle = r() < .5 ? '#7a4a2690' : '#8d8a7ea0'
      c.fillRect(496 + r() * 16, 80 + r() * 170, 2 + r() * 8, 1 + r() * 4)
    }
    c.fillStyle = '#8f8a72'
    c.fillRect(0, 0, 512, 56)
    for (let i = 0; i < 200; i++) {
      c.fillStyle = r() < .5 ? '#3a2c1850' : '#d8d2b840'
      c.fillRect(r() * 512, r() * 56, 1 + r() * 9, 1 + r() * 2)
    }
  })
  vane.needsUpdate = true
}

// Old cream enamel on the stem and motor: yellowed, greasy low down, fly specks and a few chips gone to rust.
// The relief and shine follow the same picture, so the chips read as pits.
function stained() {
  if (enamel.map) return
  const map = canvasMap(512, 256, c => {
    const r = random(2281)
    c.fillStyle = '#c6bd9c'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ['#8a6a2c18', '#5a48241c', '#fff6da14'][i % 3]
      c.beginPath()
      c.ellipse(r() * 512, r() * 256, 4 + r() * 34, 3 + r() * 22, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = '#4a361830'
      c.fillRect(r() * 512, r() * 200, 1 + r() * 3, 10 + r() * 60)
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = '#2c201070'
      c.beginPath()
      c.arc(r() * 512, r() * 256, .4 + r() * r() * 1.4, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 34; i++) {
      const x = r() * 512, y = r() * 256, size = 1.5 + r() * r() * 7
      for (const [shrink, color] of [[1, '#8a7a58'], [.65, '#6a3418']] as const) {
        c.fillStyle = color
        c.beginPath()
        c.ellipse(x, y, size * shrink * 1.4, size * shrink, r() * 3, 0, 7)
        c.fill()
      }
    }
  })
  enamel.map = enamel.bumpMap = map
  enamel.bumpScale = .5
  enamel.color.set('#ffffff')
  enamel.needsUpdate = true
}

// Put every point of a part on one patch of the picture.
function mapped(geometry: T.BufferGeometry, place: (x: number, z: number) => [number, number]) {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  const at = part.attributes.position, uv = part.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, ...place(at.getX(i), at.getZ(i)))
  return part
}
const metal = (x: number, z: number): [number, number] => [.1 + Math.abs(x) * 2, .86 + (z + .05) * .5]

// A flat plate cut to an outline in X and Z, its middle at y 0.
function plate(outline: [number, number][], thick: number) {
  const s = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  return new T.ExtrudeGeometry(s, { depth: thick, bevelThickness: .0016, bevelSize: .0016, bevelSegments: 1, curveSegments: 4 })
    .rotateX(-Math.PI / 2).translate(0, -thick / 2, 0)
}

function rotor() {
  painted()
  if (rotorShape) return rotorShape
  const parts: T.BufferGeometry[] = [mapped(new T.CylinderGeometry(.078, .078, .018, 24), metal)]
  // Narrow at the iron, swelling towards a rounded tip.
  const edge: [number, number][] = [[.15, .036], [.22, .047], [.36, .058], [.5, .064], [.585, .062], [.612, .052], [.628, .034], [.633, .012]]
  const outline: [number, number][] = [...edge, ...edge.slice().reverse().map(([x, z]) => [x, -z] as [number, number])]
  for (let i = 0; i < 3; i++) {
    const turn = i * Math.PI * 2 / 3
    const blade = mapped(plate(outline, .004), (x, z) => [(x - .15) / .485, .375 + z / .128 * .75])
    // Pitched to move the air, and sagging a touch with age.
    blade.rotateX(.2)
    const at = blade.attributes.position
    for (let k = 0; k < at.count; k++) at.setY(k, at.getY(k) - ((at.getX(k) - .15) / .48) ** 2 * .009)
    blade.computeVertexNormals()
    // The iron: an arm from the motor that widens under the blade root, held by three screws.
    const iron = mapped(plate([[.06, .016], [.12, .011], [.17, .034], [.235, .03], [.245, 0], [.235, -.03], [.17, -.034], [.12, -.011], [.06, -.016]], .005), metal)
    iron.rotateX(.2).translate(0, -.0062, 0)
    const screws = [[.172, .02], [.172, -.02], [.222, 0]].map(([x, z]) =>
      mapped(new T.SphereGeometry(.0058, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal).translate(x, -.0095, z).rotateX(.2))
    for (const part of [blade, iron, ...screws]) parts.push(part.rotateY(turn))
  }
  return rotorShape = mergeGeometries(parts)
}

// Many fans for one builder: fixed stems and motors, and every rotor in one instanced mesh. Each spot is the
// point on the ceiling and the angle its blades start at.
export function ceilingFans(spots: [x: number, ceiling: number, z: number, phase: number][], drop = .22, speed = 2.1) {
  const g = new T.Group()
  for (const [x, y, z] of spots) {
    rod(g, [x, y - .035, z], [x, y, z], .055, '#b7b09a', 10)
    rod(g, [x, y - drop, z], [x, y - .03, z], .012, '#b7b09a', 6)
    rod(g, [x, y - drop - .1, z], [x, y - drop, z], .085, '#b7b09a', 12)
  }
  const blades = new T.InstancedMesh(rotor(), vane, spots.length)
  const at = new T.Object3D()
  const turn = (time: number) => {
    spots.forEach(([x, y, z, phase], i) => {
      at.position.set(x, y - drop - .075, z)
      at.rotation.y = phase + time * speed
      at.updateMatrix()
      blades.setMatrixAt(i, at.matrix)
    })
    blades.instanceMatrix.needsUpdate = true
  }
  turn(0)
  blades.computeBoundingSphere()
  blades.userData.live = true
  blades.onBeforeRender = () => turn(performance.now() / 1000)
  g.add(blades)
  return g
}

let badge: T.Material | undefined, halo: T.Material | undefined

export function ceilingFan(drop = .28, phase = 0, speed = 2.1) {
  stained()
  const g = new T.Group()
  const turned = (profile: [number, number][], y: number, material: T.Material = enamel) => {
    const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 32), material)
    m.position.y = y
    g.add(m)
    return m
  }
  // Soot and damp have marked the ceiling round the fitting.
  halo ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 128, c => {
    const soot = c.createRadialGradient(64, 64, 18, 64, 64, 64)
    soot.addColorStop(0, '#0c080499')
    soot.addColorStop(1, '#0c080400')
    c.fillStyle = soot
    c.fillRect(0, 0, 128, 128)
  }) })
  const mark = new T.Mesh(new T.PlaneGeometry(.3, .3).rotateX(Math.PI / 2), halo)
  mark.position.y = -.0015
  g.add(mark)
  // The canopy over the hook, with its two screws, then the down rod and its locking collar.
  turned([[0, -.052], [.022, -.05], [.046, -.036], [.058, -.014], [.064, -.008], [.064, 0]], 0)
  for (const x of [-.047, .047]) rod(g, [x, -.035, 0], [x * 1.06, -.04, 0], .005, brass, 8)
  // Twisted flex runs from the canopy along the ceiling to a bakelite joint box, clipped once on the way.
  for (const s of [-1, 1]) {
    const lay = new T.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => {
      const t = i / 32, twist = t * Math.PI * 16 + (s > 0 ? Math.PI : 0)
      return new T.Vector3(.05 + t * .28, -.007 - Math.sin(t * Math.PI) * .006 + Math.sin(twist) * .0028, -t * .16 + Math.cos(twist) * .0028)
    }))
    g.add(new T.Mesh(new T.TubeGeometry(lay, 64, .0028, 5), flex))
  }
  rod(g, [.34, -.022, -.166], [.34, 0, -.166], .026, dark, 16)
  rod(g, [.187, -.012, -.092], [.193, -.012, -.068], .003, brass, 6)
  rod(g, [0, -drop, 0], [0, -.04, 0], .013, enamel, 12)
  rod(g, [0, -drop + .012, 0], [0, -drop + .034, 0], .021, enamel, 14)
  // The motor: a squat drum with rounded shoulders, a brass band, cooling slots and a domed cap below.
  turned([[0, -.112], [.07, -.112], [.092, -.104], [.1, -.084], [.1, -.066]], -drop)
  turned([[.092, -.066], [.092, -.05], [.1, -.05], [.098, -.028], [.086, -.01], [.056, 0], [.026, .004], [.02, .022], [0, .022]], -drop)
  for (const y of [-.066, -.05]) {
    const band = new T.Mesh(new T.TorusGeometry(.098, .0033, 8, 48).rotateX(Math.PI / 2), brass)
    band.position.y = -drop + y
    g.add(band)
  }
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2
    rod(g, [Math.cos(a) * .072, -drop - .004, Math.sin(a) * .072], [Math.cos(a) * .089, -drop - .016, Math.sin(a) * .089], .0035, dark, 5)
  }
  // The stem flares into the top of the motor, as drawn.
  turned([[.05, 0], [.034, .012], [.024, .034], [.019, .058], [.013, .064]], -drop)
  turned([[0, -.168], [.022, -.165], [.048, -.152], [.062, -.132], [.064, -.112]], -drop)
  turned([[0, -.182], [.008, -.18], [.01, -.168]], -drop, brass)
  // An invented maker's plate on the drum.
  badge ??= new T.MeshStandardMaterial({ roughness: .4, metalness: .5, map: canvasMap(128, 48, c => {
    c.fillStyle = '#8c241c'
    c.fillRect(0, 0, 128, 48)
    c.strokeStyle = c.fillStyle = '#e6cf8a'
    c.lineWidth = 3
    c.strokeRect(4, 4, 120, 40)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 28px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u6a02\u98a8\u724c', 64, 26)
  }) })
  const label = new T.Mesh(new T.CylinderGeometry(.1012, .1012, .015, 8, 1, true, -.22, .44), badge)
  label.position.y = -drop - .082
  g.add(label)
  // A bead chain from the switch in the cap, with a turned knob to pull.
  const chain = .26
  rod(g, [.052, -drop - .14, 0], [.052, -drop - .14 - chain, 0], .0009, brass, 4)
  const bead = new T.SphereGeometry(.0034, 8, 6)
  const beads = new T.InstancedMesh(bead, brass, 24)
  const at = new T.Matrix4()
  for (let i = 0; i < 24; i++) beads.setMatrixAt(i, at.makeTranslation(.052, -drop - .14 - i / 24 * chain, 0))
  g.add(beads)
  // The drawing ends the pull in a diamond tag: a bakelite square turned on its corner.
  const tag = new T.Mesh(new T.BoxGeometry(.034, .034, .007), dark)
  tag.position.set(.052, -drop - .14 - chain - .022, 0)
  tag.rotation.z = Math.PI / 4
  g.add(tag)
  const blades = new T.Mesh(rotor(), vane)
  blades.position.y = -drop - .075
  blades.rotation.y = phase
  blades.userData.live = true
  blades.onBeforeRender = () => {
    blades.rotation.y = phase + performance.now() / 1000 * speed
    blades.updateMatrixWorld()
  }
  g.add(blades)
  return g
}
