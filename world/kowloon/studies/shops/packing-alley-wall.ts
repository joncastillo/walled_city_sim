// The right wall of the alley mouth as city2 shows it: grey cement render gone black at the foot, a bulging
// plinth, the hand painted road name, the welfare association's enamel plate, a rusty box, three high windows
// and a shut door with its hinge and bolt strip. It skins the packing shop's right wall (x = WALL) from the
// front line back to the door. +z is towards the street. Heights and spacing are read from the photo.
import { T, box, rod, place, random, canvasMap, wire, glow } from './kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { art, artMaterial } from './art'
import { aged } from '../../../../materials/oxidation'
import { glossy } from '../../../../materials/shop-reflection'

const WALL = .7, SKIN = WALL - .005, FRONT = .694, BACK = -1.19, TALL = 2.586
const DOOR = { near: -.74, far: -1.14, height: 1.97 }

type Stain = { z: number, y: number, rx: number, ry: number, tone: string }
// Grey render with pour mottling, damp runs, black mould rising from the floor and the marks the photo shows.
function cement(z0: number, z1: number, height: number, base: string, seed: number, stains: Stain[] = []) {
  const wide = 1024, high = Math.round(1024 * height / (z1 - z0))
  const paint = (relief: boolean) => canvasMap(wide, Math.min(2048, high), c => {
    const r = random(seed), h = c.canvas.height
    const u = (z: number) => (z - z0) / (z1 - z0) * wide, v = (y: number) => (1 - y / height) * h
    c.fillStyle = relief ? '#808080' : base
    c.fillRect(0, 0, wide, h)
    const blot = (x: number, y: number, rx: number, ry: number, tone: string) => {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, tone)
      g.addColorStop(.6, tone.slice(0, 7) + Math.round(parseInt(tone.slice(7), 16) * .6).toString(16).padStart(2, '0'))
      g.addColorStop(1, tone.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 260; i++) {
      const s = 14 + r() ** 2 * 110
      blot(r() * wide, r() * h, s, s * (.6 + r()), relief ? (r() < .5 ? '#60606050' : '#a0a0a050') : r() < .6 ? '#3f384430' : '#e4e0d830')
    }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = relief ? (i % 2 ? '#b8b8b8' : '#484848') : i % 2 ? '#e8e4dc2c' : '#1c181c34'
      const s = 1 + r() ** 4 * 4
      c.fillRect(r() * wide, r() * h, s, s)
    }
    if (relief) return
    // Damp runs from the window sill and the head of the wall.
    for (let i = 0; i < 48; i++) {
      const x = r() * wide, y = r() < .6 ? v(2.14) : 0, long = 40 + r() ** 2 * h * .4, w = 4 + r() ** 2 * 18
      for (let k = 0; k < long; k += w * .6)
        blot(x + (r() - .5) * w * .7, y + k, w * (1.2 - .8 * k / long), w * (.8 + r()), '#2a242a1c')
    }
    // Broad clouds of old damp.
    for (let i = 0; i < 26; i++) blot(r() * wide, r() * h, 70 + r() * 160, 90 + r() * 200, r() < .7 ? '#35303a3c' : '#d8d4cc30')
    for (let i = 0; i < 520; i++) {
      const low = r() ** 2.2, s = 4 + r() ** 2 * 34
      blot(r() * wide, v(low * .75), s, s * .8, low < .25 ? '#141014a0' : '#251e2455')
    }
    const foot = c.createLinearGradient(0, v(.5), 0, h)
    foot.addColorStop(0, '#100c1000')
    foot.addColorStop(1, '#100c10d0')
    c.fillStyle = foot
    c.fillRect(0, v(.5), wide, h - v(.5))
    for (const s of stains) for (let i = 0; i < 14; i++)
      blot(u(s.z) + (r() - .5) * s.rx * wide / (z1 - z0), v(s.y) + (r() - .5) * s.ry * h / height, s.rx * (.25 + r() * .5) * wide / (z1 - z0), s.ry * (.25 + r() * .5) * h / height, s.tone)
  })
  const map = paint(false)
  return new T.MeshStandardMaterial({ map, bumpMap: paint(true), bumpScale: 1.4, roughness: .88 })
}

// A flat piece facing into the alley, its picture reading towards the street.
function facing(g: T.Object3D, w: number, h: number, m: T.Material, x: number, y: number, z: number) {
  return place(g, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z, -Math.PI / 2)
}
const rounded = (g: T.Object3D, w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, edge = .006) =>
  place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(edge, w / 3, h / 3, d / 3)), m), x, y, z)

function windows(g: T.Object3D) {
  const frame = aged('#1d1c19'), bar = aged('#2a2622'), y = 2.355, high = .37, near = .6, far = -.54
  const each = (near - far) / 3
  for (let i = 0; i < 3; i++) {
    const z = far + each * (i + .5), w = each - .012
    // Head, cill rail and the two stiles, the stiles standing between the rails.
    for (const dy of [-1, 1]) box(g, [WALL - .045, y + dy * (high / 2 - .018), z], [.066, .036, w], frame)
    for (const dz of [-1, 1]) box(g, [WALL - .044, y, z + dz * (w / 2 - .017)], [.062, high - .072, .034], frame)
    const inner = w - .068, tall = high - .072
    if (i === 1) {
      // The middle light stands open on a green lit room, barred.
      facing(g, inner, tall, glow('#4c7a58', .7), WALL - .014, y, z)
      for (const k of [-.28, .02, .3]) rod(g, [WALL - .052, y - tall / 2, z + k * inner], [WALL - .052, y + tall / 2, z + k * inner + .012], .0055, bar, 8)
      rod(g, [WALL - .062, y + .02, z - inner / 2], [WALL - .062, y - .015, z + inner / 2], .0055, bar, 8)
    } else {
      const pane = canvasMap(256, 256, c => {
        const r = random(1700 + i)
        c.fillStyle = i ? '#7c7a74' : '#46564c'
        c.fillRect(0, 0, 256, 256)
        for (let k = 0; k < 120; k++) {
          const x = r() * 256, py = r() * 256, s = 6 + r() ** 2 * 60, gr = c.createRadialGradient(x, py, 0, x, py, s)
          gr.addColorStop(0, r() < .65 ? '#14100c40' : '#c8d4c430')
          gr.addColorStop(1, '#14100c00')
          c.fillStyle = gr
          c.fillRect(x - s, py - s, s * 2, s * 2)
        }
        if (i) { c.fillStyle = '#5a321c90'; c.fillRect(0, 218, 256, 38) }
      })
      facing(g, inner, tall, glossy({ map: pane }, i ? .15 : .4), WALL - .036, y, z)
    }
  }
  // The black cill that the dirt of years sits on.
  rounded(g, .078, .034, near - far + .05, aged('#161412'), WALL - .044, y - high / 2 - .019, (near + far) / 2)
}

function door(g: T.Object3D) {
  const { near, far, height } = DOOR, mid = (near + far) / 2, wide = near - far
  const skin = canvasMap(256, 1024, c => {
    const r = random(2207)
    c.fillStyle = '#33261b'
    c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 700; i++) {
      const x = r() * 256, y = r() * 1024, s = 3 + r() ** 3 * 50, gr = c.createRadialGradient(x, y, 0, x, y, s)
      gr.addColorStop(0, ['#0c080660', '#7a562c40', '#14100c70', '#5a442c40'][i % 4])
      gr.addColorStop(1, '#0c080600')
      c.fillStyle = gr
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 80; i++) { c.fillStyle = '#b8966a28'; c.fillRect(r() * 256, 380 + r() * 500, 1, 6 + r() * 30) }
  })
  const leaf = new T.MeshStandardMaterial({ map: skin, roughness: .5, bumpMap: skin, bumpScale: .8 })
  const steel = aged('#39443e'), dark = aged('#22201c'), bright = glossy({ color: '#a9a894' }, .35)
  facing(g, wide - .02, height - .02, leaf, WALL - .012, (height - .02) / 2, mid)
  // Frame: two jambs and a head standing proud of the render.
  for (const z of [near + .012, far - .012]) box(g, [WALL - .027, height / 2, z], [.05, height, .032], steel)
  box(g, [WALL - .028, height + .019, mid], [.054, .036, wide + .08], steel)
  // Hinges and the pale bolt strip down the far jamb, the left one as the lane sees it.
  for (const y of [.28, 1.18, 1.72]) {
    box(g, [WALL - .058, y, far - .006], [.012, .075, .03], dark)
    rod(g, [WALL - .068, y - .042, far + .008], [WALL - .068, y + .042, far + .008], .007, dark, 8)
  }
  rod(g, [WALL - .03, .55, far + .024], [WALL - .03, 1.75, far + .024], .0065, bright, 8)
  for (const y of [.6, 1.1, 1.7]) box(g, [WALL - .022, y, far + .024], [.016, .022, .024], dark)
  // Knob, rose and keyhole towards the near jamb.
  rod(g, [WALL - .012, 1.02, near - .07], [WALL - .048, 1.02, near - .07], .008, bright, 10)
  place(g, new T.Mesh(new T.SphereGeometry(.022, 16, 12), bright), WALL - .058, 1.02, near - .07)
  rod(g, [WALL - .012, 1.13, near - .07], [WALL - .022, 1.13, near - .07], .019, bright, 14)
  rod(g, [WALL - .022, 1.13, near - .07], [WALL - .024, 1.13, near - .07], .005, dark, 8)
  // The painted wall over the door, grey-green and cracked.
  const green = cement(BACK, near + .04, TALL - height - .037, '#647265', 2209)
  facing(g, near + .04 - BACK, TALL - height - .037, green, SKIN - .002, (TALL + height + .037) / 2, (near + .04 + BACK) / 2)
}

export function alleyWall(g: T.Object3D) {
  // The render, stopping at the door's far jamb and again above it, so the leaf sits in an opening.
  const render = cement(BACK, FRONT, TALL, '#858086', 2201, [
    { z: -.6, y: 1.24, rx: .11, ry: .24, tone: '#2c222474' },
    { z: .57, y: 1.1, rx: .05, ry: .8, tone: '#1e181c70' },
    { z: .66, y: .9, rx: .09, ry: .9, tone: '#100c1090' },
    { z: .3, y: .62, rx: .4, ry: .2, tone: '#3a2c3450' },
    { z: -.2, y: 2.08, rx: .45, ry: .09, tone: '#1a141660' },
  ])
  const sheet = new T.PlaneGeometry(FRONT - DOOR.near, TALL)
  const uv = sheet.attributes.uv, from = (DOOR.near - BACK) / (FRONT - BACK)
  for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * (1 - from))
  place(g, new T.Mesh(sheet, render), SKIN, TALL / 2, (FRONT + DOOR.near) / 2, -Math.PI / 2)

  // The foot of the wall swells out in a rounded plinth, black where it meets the floor.
  const low = cement(DOOR.near + .03, FRONT, .44, '#6c646c', 2203, [{ z: 0, y: .02, rx: 1.2, ry: .18, tone: '#0a0808c0' }])
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  shape.lineTo(.052, 0)
  shape.bezierCurveTo(.064, .2, .058, .34, .03, .39)
  shape.quadraticCurveTo(.012, .425, 0, .44)
  const long = FRONT - DOOR.near - .03
  const bulge = new T.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false, curveSegments: 10 })
  // Extruded along z, standing out towards -x; its picture is laid on from the front.
  bulge.scale(-1, 1, 1)
  const at = bulge.attributes.position, map = bulge.attributes.uv
  for (let i = 0; i < at.count; i++) map.setXY(i, at.getZ(i) / long, at.getY(i) / .44)
  const index = [...Array(at.count).keys()]
  // Mirroring turned the faces inside out, so wind them back.
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  bulge.setIndex(index)
  bulge.computeVertexNormals()
  place(g, new T.Mesh(bulge, low), SKIN - .001, 0, DOOR.near + .03)

  // A raised seam runs down the render near the street corner, and the corner beside the door is chipped.
  const seam = cement(0, .1, 1.5, '#837d82', 2204)
  const ridge = rod(g, [SKIN - .001, .44, .575], [SKIN - .001, 1.93, .6], .008, seam, 10)
  ridge.scale.x = .5
  const r = random(2205), arris = cement(0, .2, 2, '#7a757a', 2206)
  const corner = new T.BoxGeometry(.014, 1.5, .026, 2, 60, 2), edge = corner.attributes.position
  for (let i = 0; i < edge.count; i++) {
    const y = edge.getY(i), bite = Math.max(0, Math.sin(y * 23) * Math.sin(y * 7.3 + 1) - .35) + r() * .08
    edge.setZ(i, edge.getZ(i) * (1 - .75 * Math.min(1, bite)))
    if (edge.getX(i) < 0) edge.setX(i, edge.getX(i) * (1 - .6 * Math.min(1, bite)))
  }
  corner.computeVertexNormals()
  place(g, new T.Mesh(corner, arris), SKIN - .004, 1.19, DOOR.near + .075)

  // 西城路 brushed straight onto the render, and a dab of the same red beside the plate.
  const red = artMaterial('xicheng-road').clone()
  red.alphaTest = .35
  red.roughness = .7
  facing(g, .42, .14, red, SKIN - .003, 1.74, -.3)
  facing(g, .016, .02, new T.MeshStandardMaterial({ color: '#8e1f28', roughness: .7 }), SKIN - .003, 1.73, -.04)

  // The enamel plate on four screws, standing a few millimetres off the wall.
  rounded(g, .008, .325, .52, glossy({ color: '#b9b5a8' }, .3), SKIN - .009, 1.72, .26, .003)
  const plate = art('xicheng-plate', .516, .322)
  plate.position.set(SKIN - .0145, 1.72, .26)
  plate.rotation.y = -Math.PI / 2
  g.add(plate)
  for (const y of [-.135, .135]) for (const z of [-.234, .234]) {
    rod(g, [SKIN - .0145, 1.72 + y, .26 + z], [SKIN - .0185, 1.72 + y, .26 + z], .0085, aged('#4a4038'), 12)
    box(g, [SKIN - .019, 1.72 + y, .26 + z], [.0012, .0026, .012], '#15110e').rotation.x = .5 + z + y
  }

  // A small rusty iron box screwed up beside the door: lid, hasp and two ears.
  const iron = aged('#46301f'), lip = aged('#2e2119'), z = -.585
  rounded(g, .044, .165, .095, iron, SKIN - .023, 1.55, z, .007)
  rounded(g, .06, .022, .112, lip, SKIN - .031, 1.646, z, .005)
  box(g, [SKIN - .048, 1.6, z], [.006, .055, .022], lip)
  place(g, new T.Mesh(new T.TorusGeometry(.008, .0025, 6, 14), aged('#6a5a46')), SKIN - .054, 1.572, z, Math.PI / 2)
  box(g, [SKIN - .046, 1.52, z], [.003, .012, .06], '#120c08')
  for (const y of [1.455, 1.675]) {
    box(g, [SKIN - .004, y, z], [.004, .024, .02], iron)
    rod(g, [SKIN - .006, y, z], [SKIN - .01, y, z], .0045, aged('#8a7a62'), 8)
  }

  windows(g)
  door(g)
  // A slack black lead over the windows, clipped to the render.
  wire(g, [[SKIN - .012, 2.57, .68], [SKIN - .02, 2.55, .2], [SKIN - .014, 2.575, -.4], [SKIN - .012, 2.55, -1.1]], .006, '#131110')
}
