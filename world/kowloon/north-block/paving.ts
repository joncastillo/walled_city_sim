import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The alley floor as photographed: concrete laid in separate pours, damp in the joints and along the walls,
// with greasy marks by the doors. Drawn in metres, so colour, shine and relief come from one layout.
export const tileLength = 6
const across = 1.5, wide = 512, long = wide * tileLength / across, ppm = wide / across

export function paving(seed: number) {
  const q = random(seed)
  const joints: number[] = []
  for (let y = 0; y < tileLength - .6; y += .7 + q() * 1.1) joints.push(y)
  const tones = joints.map(() => 50 + q() * 22)
  // An irregular outline: wet ground and repairs have edges, not soft round fades.
  const blob = (x: number, y: number, rx: number, ry: number) => {
    const phase = q() * 7, points: [number, number][] = []
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, f = .8 + .2 * Math.sin(a * 3 + phase) + .14 * Math.sin(a * 5 - phase * 2) + (q() - .5) * .16
      points.push([(x + Math.cos(a) * rx * f) * ppm, (y + Math.sin(a) * ry * f) * ppm])
    }
    return points
  }
  const wet: [number, number][][] = []
  for (let i = 0; i < 130; i++) {
    const place = q(), y = q() * tileLength
    const x = place < .35 ? q() * .16 : place < .6 ? across - q() * .16 : place < .75 ? .3 + (q() - .5) * .1 : .2 + q() * 1.1
    const at = place < .9 ? y : joints[Math.floor(q() * joints.length)]
    wet.push(blob(x, at, .04 + q() * q() * .3, .08 + q() * q() * .55))
  }
  const repairs = [0, 1, 2].map(() => ({ shape: blob(.3 + q() * .9, q() * tileLength, .18 + q() * .25, .2 + q() * .4), tone: q() < .5 ? 70 : 128 }))
  // Everything is drawn three times along the tile so nothing is cut where it repeats.
  const thrice = (c: CanvasRenderingContext2D, draw: () => void) => {
    for (const shift of [-long, 0, long]) { c.save(); c.translate(0, shift); draw(); c.restore() }
  }
  const fill = (c: CanvasRenderingContext2D, points: [number, number][], style: string) => {
    c.fillStyle = style
    c.beginPath()
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
    c.closePath()
    c.fill()
  }
  const jointLines = (c: CanvasRenderingContext2D, style: string, thick: number) => {
    const j = random(seed + 2)
    c.strokeStyle = style
    for (const y of joints) {
      c.lineWidth = thick * ppm * (.7 + j() * .6)
      c.beginPath()
      for (let x = 0; x <= wide; x += 32) c.lineTo(x, y * ppm + (j() - .5) * 46)
      thrice(c, () => c.stroke())
    }
  }
  const grain = (c: CanvasRenderingContext2D, count: number, styles: string[], size: number) => {
    const k = random(seed + 5)
    for (let i = 0; i < count; i++) {
      c.fillStyle = styles[Math.floor(k() * styles.length)]
      const d = 1 + k() * k() * size
      c.fillRect(k() * wide, k() * long, d, d)
    }
  }
  const walls = (c: CanvasRenderingContext2D, rgb: string, strength: number) => {
    for (const [from, to] of [[0, .28], [across, across - .28]]) {
      const fade = c.createLinearGradient(from * ppm, 0, to * ppm, 0)
      fade.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
      fade.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = fade
      c.fillRect(0, 0, wide, long)
    }
  }
  const map = canvasMap(wide, long, c => {
    joints.forEach((y, i) => {
      const end = joints[i + 1] ?? tileLength
      c.fillStyle = 'rgb(' + tones[i] + ',' + (tones[i] - 5) + ',' + (tones[i] - 14) + ')'
      c.fillRect(0, y * ppm, wide, (end - y) * ppm + 1)
    })
    for (const { shape, tone } of repairs) thrice(c, () => fill(c, shape, 'rgba(' + tone + ',' + (tone - 3) + ',' + (tone - 9) + ',.8)'))
    grain(c, 70000, ['rgba(20,18,15,.5)', 'rgba(20,18,15,.3)', 'rgba(180,174,160,.35)', 'rgba(120,96,70,.35)'], 4)
    walls(c, '34,31,27', .6)
    // Pale silt washed along the channel and left where the water slowed.
    const silt = random(seed + 9)
    for (let i = 0; i < 260; i++) {
      const x = (.82 + (silt() - .5) * (silt() < .8 ? .2 : 1.2)) * ppm, y = silt() * long
      c.fillStyle = 'rgba(148,132,104,' + (.08 + silt() * .2) + ')'
      thrice(c, () => { c.beginPath(); c.ellipse(x, y, 2 + silt() * 12, 4 + silt() * 40, (silt() - .5) * .3, 0, 7); c.fill() })
    }
    for (const shape of wet) thrice(c, () => { c.filter = 'blur(9px)'; fill(c, shape, 'rgba(10,12,13,.3)') })
    // Black gritty silt lying in clots between the raised lumps.
    const mud = random(seed + 13)
    for (let i = 0; i < 800; i++) {
      const x = mud() * wide, y = mud() * long, d = 2 + mud() * mud() * 22
      c.fillStyle = 'rgba(38,26,13,' + (.25 + mud() * .4) + ')'
      for (let j = 0; j < 16; j++) { c.beginPath(); c.arc(x + (mud() - .5) * d * 3, y + (mud() - .5) * d * 4, d * (.08 + mud() * .35), 0, 7); thrice(c, () => c.fill()) }
    }
    // Water beading on the grit: small cold glints, thick in the wet places.
    for (const shape of wet) {
      const cx = shape.reduce((a, p) => a + p[0], 0) / shape.length, cy = shape.reduce((a, p) => a + p[1], 0) / shape.length
      for (let i = 0; i < 46; i++) {
        const p = shape[Math.floor(mud() * shape.length)], t = mud(), d = 1 + mud() * mud() * 3.5
        c.fillStyle = 'rgba(190,196,196,' + (.1 + mud() * .35) + ')'
        c.fillRect(cx + (p[0] - cx) * t, cy + (p[1] - cy) * t, d, d * (.6 + mud()))
      }
    }
    jointLines(c, 'rgba(14,12,9,.85)', .012)
    const k = random(seed + 7)
    c.strokeStyle = 'rgba(15,13,10,.7)'
    for (let i = 0; i < 9; i++) {
      let x = k() < .5 ? 0 : k() * wide, y = joints[Math.floor(k() * joints.length)] * ppm, a = k() * 7
      c.lineWidth = .8 + k() * 1.8
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 14; j++) { a += (k() - .5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y) }
      c.stroke()
    }
    // Grit, paper crumbs and ash swept against the walls.
    for (let i = 0; i < 900; i++) {
      const x = k() < .5 ? k() * k() * .25 : across - k() * k() * .25, d = 1 + k() * k() * 8
      c.fillStyle = ['#8d8572', '#b9b4a6', '#5a4632', '#20201e', '#6d2d24'][Math.floor(k() * k() * 5)]
      c.fillRect(x * ppm, k() * long, d, d * (.4 + k()))
    }
  })
  // Roughness: dry concrete is dull, the wet places throw the lamps back.
  const rough = canvasMap(wide / 2, long / 2, c => {
    c.scale(.5, .5)
    c.fillStyle = '#808080' // Damp everywhere in a lane the sun never reaches.
    c.fillRect(0, 0, wide, long)
    grain(c, 9000, ['#8c8c8c', '#e8e8e8'], 9)
    walls(c, '40,40,40', .5)
    for (const shape of wet) thrice(c, () => { c.filter = 'blur(4px)'; fill(c, shape, '#2a2a2a') })
    jointLines(c, '#262626', .03)
  })
  const bump = canvasMap(wide / 2, long / 2, c => {
    c.scale(.5, .5)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, wide, long)
    grain(c, 30000, ['#585858', '#aaaaaa'], 7)
    const lump = random(seed + 15)
    for (let i = 0; i < 1500; i++) {
      const x = lump() * wide, y = lump() * long, d = 4 + lump() * lump() * 26, g = c.createRadialGradient(x, y, 0, x, y, d)
      const v = lump() < .55 ? '215,215,215' : '40,40,40'
      g.addColorStop(0, 'rgba(' + v + ',.55)'); g.addColorStop(1, 'rgba(' + v + ',0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    for (const shape of wet) thrice(c, () => fill(c, shape, 'rgba(120,120,120,.85)'))
    jointLines(c, '#303030', .014)
  })
  for (const t of [map, rough, bump]) t.wrapS = t.wrapT = T.RepeatWrapping
  rough.colorSpace = bump.colorSpace = T.NoColorSpace
  return { map, rough, bump }
}

export function stone() {
  const map = canvasMap(128, 128, c => {
    const q = random(61)
    c.fillStyle = '#4b4944'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1400; i++) { c.fillStyle = q() < .6 ? 'rgba(12,11,9,.5)' : 'rgba(165,160,148,.35)'; c.fillRect(q() * 128, q() * 128, 1 + q() * 3, 1 + q() * 3) }
    c.strokeStyle = 'rgba(10,9,7,.8)'
    c.lineWidth = 5
    c.strokeRect(2, 2, 124, 124)
  })
  return new T.MeshStandardMaterial({ map, roughness: .28, metalness: .08 })
}

// A cast iron lid with rings of raised studs, as beside the doorway in the pipe canopy photograph.
export function lid(seed: number) {
  const map = canvasMap(128, 128, c => {
    const q = random(seed + 23)
    c.fillStyle = '#26231f'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#4a443d'
    for (let ring = 1; ring < 4; ring++) for (let i = 0; i < ring * 9; i++) {
      const a = i / (ring * 9) * Math.PI * 2
      c.beginPath()
      c.arc(64 + Math.cos(a) * ring * 16, 64 + Math.sin(a) * ring * 16, 3 + q(), 0, 7)
      c.fill()
    }
    c.strokeStyle = '#514a42'
    c.lineWidth = 6
    c.beginPath()
    c.arc(64, 64, 59, 0, 7)
    c.stroke()
  })
  return new T.MeshStandardMaterial({ map, roughness: .28, metalness: .6, envMap: sheen(), envMapIntensity: 1.2 })
}

// The lid's domed studs and raised rim, standing proud of its face.
export function studs(material: T.Material) {
  const spots: [number, number][] = []
  // Cast in even offset rows, domed (P22).
  for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
    const px = (col + (row & 1) * .5) * .042, pz = row * .036
    if (Math.hypot(px, pz) < .165) spots.push([px, pz])
  }
  const steel = new T.MeshStandardMaterial({ color: '#645f55', roughness: .25, metalness: .7, envMap: sheen(), envMapIntensity: 1.1 })
  const mesh = new T.InstancedMesh(new T.SphereGeometry(.0155, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), steel, spots.length), at = new T.Matrix4()
  spots.forEach(([x, z], i) => mesh.setMatrixAt(i, at.makeRotationY(Math.PI / 2 - Math.atan2(z, x)).setPosition(x, .015, z)))
  const rim = new T.Mesh(new T.TorusGeometry(.19, .012, 5, 32).rotateX(Math.PI / 2), material)
  rim.position.y = .016
  return [mesh, rim]
}

// Two centimetre glass mosaic in grey grout, cracked away here and there.
export function mosaic(seed: number) {
  const map = canvasMap(96, 288, c => {
    const q = random(seed + 29), cell = 12
    c.fillStyle = '#676154'
    c.fillRect(0, 0, 96, 288)
    for (let y = 0; y < 288; y += cell) for (let x = 0; x < 96; x += cell) {
      if (q() < .07) continue
      c.fillStyle = ['#b4ad99', '#918c7d', '#c6bfa8', '#54696d', '#6e382c', '#38332c', '#8d7650'][Math.floor(q() * 7 * (.4 + q() * .6))]
      c.fillRect(x + .5 + q() * 1.5, y + .5 + q() * 1.5, cell - 1.5 - q() * 2.5, cell - 1.5 - q() * 2.5)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(48,34,18,' + (.12 + q() * .3) + ')'; c.fillRect(q() * 96, q() * q() * 288, 1 + q() * 4, 1 + q() * 4) }
    c.fillStyle = 'rgba(52,38,20,.08)'; c.fillRect(0, 0, 96, 288) // wet grime
  })
  return new T.MeshStandardMaterial({ map, roughness: .3, metalness: .05 })
}

// What a wet floor throws back: a near black ceiling with the odd tube and a strip of grey daylight far above.
export function sheen() {
  const map = canvasMap(256, 128, c => {
    const q = random(83)
    c.fillStyle = '#07090b'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#77706a'
    c.fillRect(0, 0, 256, 16)
    for (let i = 0; i < 16; i++) {
      const x = q() * 256, y = 16 + q() * 40, g = c.createRadialGradient(x, y, 0, x, y, 10 + q() * 16)
      g.addColorStop(0, 'rgba(250,246,238,.95)'); g.addColorStop(1, 'rgba(235,224,206,0)')
      c.fillStyle = g; c.fillRect(x - 28, y - 28, 56, 56)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = q() < .5 ? '#fbf8f0' : '#d0ccc2'; c.fillRect(q() * 256, 14 + q() * 44, 2 + q() * 14, 1 + q() * 3) }
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

// Rubble, paper and a length of old pipe lying in the channel. One mesh for each kind.
export function debris(seed: number, length: number, place: (s: number, o: number) => number[], width: number) {
  const q = random(seed + 51), dummy = new T.Object3D()
  const many = (geometry: T.BufferGeometry, material: T.Material, count: number, lay: () => void) => {
    const mesh = new T.InstancedMesh(geometry, material, count)
    for (let i = 0; i < count; i++) {
      lay()
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    return mesh
  }
  const atEdge = () => (q() < .5 ? -1 : 1) * width * (.5 - q() * q() * .25) * .96
  const rubble = many(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#332c22', roughness: .35, flatShading: true }), Math.round(length * 2), () => {
    const [x, y, z] = place(q() * length, q() < .7 ? atEdge() : (q() - .5) * width * .8), d = .006 + q() * q() * .022
    dummy.position.set(x, y + d * .25, z)
    dummy.rotation.set(q() * 7, q() * 7, q() * 7)
    dummy.scale.set(d * (1 + q()), d * .55, d)
  })
  const paper = many(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#9b968a', roughness: .8, side: T.DoubleSide }), Math.round(length * 3), () => {
    const [x, y, z] = place(q() * length, q() < .75 ? atEdge() : (q() - .5) * width * .7), d = .02 + q() * q() * .11
    dummy.position.set(x, y + .006, z)
    dummy.rotation.set((q() - .5) * .25, q() * 7, (q() - .5) * .25)
    dummy.scale.set(d, 1, d * (.4 + q() * .7))
  })
  const pipes = many(new T.CylinderGeometry(.022, .022, 1, 7).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#5b554a', roughness: .3, metalness: .5 }), Math.max(1, Math.round(length / 4)), () => {
    const s = q() * (length - 2) + 1, [x, y, z, turn] = place(s, width * .06 + .03 * Math.sin(s * 1.7))
    dummy.position.set(x, y + .012, z)
    dummy.rotation.set(0, turn, 0)
    dummy.scale.set(1, 1, .3 + q() * .6)
  })
  // A few crumpled wrappers and leaves, dulled by the wet, mostly along the sides (P22).
  const crumple = new T.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), cv = crumple.getAttribute('position')
  for (let i = 0; i < cv.count; i++) {
    const x = cv.getX(i), z = cv.getZ(i), f = 1 + .3 * Math.sin(x * 11 + z * 7)
    cv.setXYZ(i, x * f, .22 * Math.abs(Math.sin(x * 9 + z * 4) * Math.sin(z * 8 - x * 3)), z * f)
  }
  crumple.computeVertexNormals()
  const tints = ['#77736a', '#6a5b48', '#5f6660', '#705049', '#868276']
  const scraps = many(crumple, new T.MeshStandardMaterial({ roughness: .3, flatShading: true, side: T.DoubleSide }), Math.round(length * 3), () => {
    const [x, y, z] = place(q() * length, (q() < .5 ? -1 : 1) * width * (.2 + q() * .26)), d = .035 + q() * .05
    dummy.position.set(x, y + .004, z)
    dummy.rotation.set((q() - .5) * .3, q() * 7, (q() - .5) * .3)
    dummy.scale.set(d, d, d * (.5 + q() * .5))
  })
  const tint = new T.Color()
  for (let i = 0; i < scraps.count; i++) scraps.setColorAt(i, tint.set(tints[Math.floor(q() * tints.length)]))
  return [rubble, paper, pipes, scraps]
}
