// The street-end wall of the 1 / F passage: a timber casement set in the window opening behind its bars, a cement
// sill and lintel, a lamp switch on its conduit and the wear on the plaster. No photo shows this wall, so all of it
// is inferred, the green joinery after the windows of P38. The shell (build.ts) cuts the opening and hangs the
// bars, and passage-finish.ts paints the dado under it.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { scan } from '../../../../materials/scans'
import { inner } from './plan'
import { landing } from './rooms/landing'
import { floorPlan } from './layout'

// Green oil paint on softwood: brushed, chipped to an older cream coat and to grey wood, dirty in the grain.
function paintMap() {
  return canvasMap(512, 512, c => {
    const r = random(5207)
    c.fillStyle = '#5c7564'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .5 ? `rgba(160,184,160,${r() * .12})` : `rgba(18,30,22,${r() * .18})`
      c.fillRect(r() * 512, r() * 512, 20 + r() * 90, 1 + r() * 2)
    }
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, y = r() * 512, size = 2 + r() * r() * 22
      const points = Array.from({ length: 10 }, (_, k) => [Math.cos(k * .63) * size * (.5 + r()), Math.sin(k * .63) * size * (.25 + r() * .5)])
      for (const [fill, grow] of [['#b9b596', 1.35], [r() < .6 ? '#6e6252' : '#4c4236', .85]] as const) {
        c.fillStyle = fill
        c.beginPath()
        for (const [dx, dy] of points) c.lineTo(x + dx * grow, y + dy * grow)
        c.fill()
      }
    }
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = `rgba(30,22,12,${r() * .45})`
      c.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5)
    }
  })
}

// A pane nobody has washed: a thin grey film, run marks from the head and soot silted along the foot.
function glassMap() {
  return canvasMap(256, 384, c => {
    const r = random(5311)
    c.clearRect(0, 0, 256, 384)
    c.fillStyle = 'rgba(122,140,132,.28)'
    c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = r() * 300, long = 30 + r() * 150, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(70,60,40,0)')
      run.addColorStop(1, `rgba(70,60,40,${.15 + r() * .3})`)
      c.fillStyle = run
      c.fillRect(x, y, 1 + r() * 4, long)
    }
    const silt = c.createLinearGradient(0, 250, 0, 384)
    silt.addColorStop(0, 'rgba(52,40,22,0)')
    silt.addColorStop(1, 'rgba(52,40,22,.85)')
    c.fillStyle = silt
    c.fillRect(0, 250, 256, 134)
    for (const [x, y] of [[0, 0], [256, 0], [0, 384], [256, 384]]) {
      const corner = c.createRadialGradient(x, y, 0, x, y, 120)
      corner.addColorStop(0, 'rgba(34,28,16,.75)')
      corner.addColorStop(1, 'rgba(34,28,16,0)')
      c.fillStyle = corner
      c.fillRect(0, 0, 256, 384)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(36,28,16,${.2 + r() * .6})`
      c.beginPath()
      c.arc(r() * 256, r() * 384, r() * r() * 2.2, 0, 7)
      c.fill()
    }
  })
}

// Multiplied over the whole wall, so the plaster, the dado and their light show through. u runs along z from the
// north corner, v up from the floor; the sizes are in metres.
function wearMap(wide: number, tall: number, from: number, to: number, sill: number, head: number) {
  const k = 512
  return canvasMap(Math.round(wide * k), Math.round(tall * k), c => {
    const r = random(5419), h = Math.round(tall * k)
    const x = (u: number) => u * k, y = (v: number) => h - v * k
    c.clearRect(0, 0, wide * k, h)
    const blot = (u: number, v: number, size: number, color: string, alpha: number) => {
      const g = c.createRadialGradient(x(u), y(v), 0, x(u), y(v), size * k)
      g.addColorStop(0, `rgba(${color},${alpha})`)
      g.addColorStop(1, `rgba(${color},0)`)
      c.fillStyle = g
      c.fillRect(x(u - size), y(v + size), size * 2 * k, size * 2 * k)
    }
    // Soot under the ceiling, the splashed foot and the dirt in both corners.
    for (const [a, b, alpha] of [[tall, tall - .5, .6], [0, .32, .7]]) {
      const g = c.createLinearGradient(0, y(a), 0, y(b))
      g.addColorStop(0, `rgba(48,38,24,${alpha})`)
      g.addColorStop(1, 'rgba(48,38,24,0)')
      c.fillStyle = g
      c.fillRect(0, Math.min(y(a), y(b)), wide * k, Math.abs(y(a) - y(b)))
    }
    for (const [a, b] of [[0, .16], [wide, wide - .16]]) {
      const g = c.createLinearGradient(x(a), 0, x(b), 0)
      g.addColorStop(0, 'rgba(40,32,20,.55)')
      g.addColorStop(1, 'rgba(40,32,20,0)')
      c.fillStyle = g
      c.fillRect(Math.min(x(a), x(b)), 0, .16 * k, h)
    }
    // Rain driven in round the frame runs from the sill, heaviest at its two ends.
    for (let i = 0; i < 46; i++) {
      const end = i % 3, u = end === 2 ? from + r() * (to - from) : (end ? to : from) + (r() - .5) * .1
      const long = .12 + r() * r() * .75, g = c.createLinearGradient(0, y(sill), 0, y(sill - long))
      g.addColorStop(0, `rgba(96,66,30,${.2 + r() * .4})`)
      g.addColorStop(1, 'rgba(96,66,30,0)')
      c.fillStyle = g
      c.fillRect(x(u), y(sill), (.004 + r() * .018) * k, long * k)
    }
    blot(from, sill, .22, '70,56,34', .55)
    blot(to, sill, .2, '70,56,34', .5)
    // An old leak above the window, ringed where each wetting dried.
    for (const [u, v, size] of [[from + .12, head + .24, .2], [to + .18, tall - .12, .26]]) {
      blot(u, v, size, '150,108,52', .35)
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 220; i++) {
        const a = i / 220 * Math.PI * 2, far = size * (.55 + ring * .25 + .08 * Math.sin(a * 5 + ring) + r() * .03)
        blot(u + Math.cos(a) * far, v + Math.sin(a) * far * .7, .006 + r() * .006, '104,70,32', .3)
      }
    }
    // Settlement cracks leave the corners of the opening.
    for (const [u, v, angle] of [[from, head, 2.3], [to, head, .9], [from, sill, 3.9], [to, sill, -.8]]) {
      let px = u, py = v, a = angle
      for (let i = 0; i < 16; i++) {
        const nx = px + Math.cos(a) * (.018 + r() * .02), ny = py + Math.sin(a) * (.018 + r() * .02)
        c.strokeStyle = 'rgba(34,26,16,.85)'
        c.lineWidth = 2.6 * (1 - i / 18)
        c.beginPath()
        c.moveTo(x(px), y(py))
        c.lineTo(x(nx), y(ny))
        c.stroke()
        px = nx
        py = ny
        a += (r() - .5) * .9
      }
    }
    // Hands on the jamb by the open leaf and round the switch.
    for (let i = 0; i < 40; i++) blot(to + .03 + r() * .06, sill + .15 + r() * .5, .015 + r() * .03, '54,38,22', .25)
    for (let i = 0; i < 30; i++) blot(.17 + (r() - .5) * .14, 1.33 + (r() - .5) * .18, .012 + r() * .03, '54,38,22', .25)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(52,40,24,${r() * .45})`
      c.fillRect(r() * wide * k, r() * h, 1 + r() * 3, 1 + r() * 3)
    }
  })
}

// A box whose picture keeps its size in metres, the grain along the longer side.
function lath(sx: number, sy: number, sz: number, span = .5) {
  const geometry = new T.BoxGeometry(sx, sy, sz), { uv, normal, position } = geometry.attributes
  const size = [sx, sy, sz]
  for (let i = 0; i < uv.count; i++) {
    const face = Math.abs(normal.getX(i)) > .5 ? 0 : Math.abs(normal.getY(i)) > .5 ? 1 : 2
    const [long, short] = [0, 1, 2].filter(a => a !== face).sort((a, b) => size[b] - size[a])
    const p = [position.getX(i), position.getY(i), position.getZ(i)]
    uv.setXY(i, p[long] / span + sy * 3.1, p[short] / span + sz * 7.3)
  }
  return geometry
}

export function passageWindow(parent: T.Object3D, floor: number, ceiling: number) {
  const room = floorPlan(1).find(p => p.name === landing.name)!
  const [hole] = room.room.windows
  const from = room.z + hole.from, to = room.z + hole.to, mid = (from + to) / 2
  const sill = floor + hole.sill, head = floor + hole.head, face = inner.east
  const north = room.z, south = room.z + room.room.depth

  const joinery = tag(new T.Group(), 'room-window'), wall = tag(new T.Group(), 'home-walls')
  parent.add(joinery, wall)
  const add = (into: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    into.add(mesh)
    return mesh
  }
  const green = paintMap()
  const paint = new T.MeshStandardMaterial({ map: green, bumpMap: green, bumpScale: 1.2, roughness: .6 })
  const cement = new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color: '#8d877a', roughness: .92 })
  const iron = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#8d8272', roughness: .6, metalness: .5 })
  // The panes pass the grey of the lane behind them.
  const pane = glassMap()
  const glass = new T.MeshStandardMaterial({ map: pane, transparent: true, depthWrite: false, roughness: .14,
    emissive: '#8b9a98', emissiveMap: pane, emissiveIntensity: .09, side: T.DoubleSide })
  const card = new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#b49a70', roughness: .97 })
  const tape = new T.MeshStandardMaterial({ color: '#8a6d3c', roughness: .4 })

  // The fixed frame stands in the reveal, on the room side of the bars.
  const set = face + .034, low = sill + .028, rail = head - .32
  for (const z of [from + .022, to - .022]) add(joinery, lath(.042, head - low, .044), paint, set, (low + head) / 2, z)
  for (const [y, tall] of [[low + .022, .044], [head - .022, .044], [rail, .038]])
    add(joinery, lath(.046, tall, to - from - .088), paint, set, y, mid)
  add(joinery, lath(.04, head - low - .088, .032), paint, set + .001, (low + head) / 2, mid)
  // Two fixed lights over the casements.
  const clear = (to - from - .088 - .032) / 2
  for (const z of [mid - .016 - clear / 2, mid + .016 + clear / 2])
    add(joinery, new T.PlaneGeometry(clear, head - rail - .063).rotateY(-Math.PI / 2), glass, set + .004, (rail + head - .044) / 2, z)

  // Two casements. The north one is shut with a lost pane patched; the south one stands a little open.
  const foot = low + .046, top = rail - .021, height = top - foot, wide = clear - .004
  for (const [hinge, way, open, patched] of [[from + .046, 1, 0, true], [to - .046, -1, .5, false]] as const) {
    const leaf = new T.Group()
    leaf.position.set(set - .014, foot, hinge)
    leaf.rotation.y = open
    joinery.add(leaf)
    for (const z of [.018, wide - .018]) add(leaf, lath(.028, height, .036), paint, 0, height / 2, way * z)
    for (const [y, tall] of [[.03, .06], [height * .53, .022], [height - .019, .038]])
      add(leaf, lath(.026, tall, wide - .072), paint, 0, y, way * wide / 2)
    for (const [i, [a, b]] of [[.06, height * .53 - .011], [height * .53 + .011, height - .038]].entries()) {
      if (patched && i === 0) {
        add(leaf, lath(.006, b - a + .014, wide - .058), card, -.004, (a + b) / 2, way * wide / 2).rotation.x = .018
        for (const [y, z] of [[b, .06], [a, wide - .07]]) add(leaf, new T.BoxGeometry(.0015, .026, .09), tape, -.0085, y, way * z).rotation.x = way * .7
      } else add(leaf, new T.PlaneGeometry(wide - .072, b - a).rotateY(-Math.PI / 2), glass, 0, (a + b) / 2, way * wide / 2)
    }
    for (const y of [.12, height - .12]) add(leaf, new T.CylinderGeometry(.007, .007, .075, 8), iron, -.017, y, way * .004)
    // The turn-button by the meeting stiles.
    add(leaf, new T.BoxGeometry(.012, .058, .014), iron, -.022, height * .48, way * (wide - .02))
    add(leaf, new T.CylinderGeometry(.008, .008, .014, 10).rotateZ(Math.PI / 2), iron, -.018, height * .48, way * (wide - .02))
  }

  // Painted architraves, mitred by eye, cover the joint with the plaster.
  for (const z of [from - .024, to + .024]) add(joinery, lath(.014, head - sill - .028, .046), paint, face - .007, (low + head) / 2, z)
  add(joinery, lath(.017, .05, to - from + .11), paint, face - .0085, head + .025, mid)
  // A cement sill, its lip proud of the dado rail and chipped along the front.
  const deep = .112, front = face - .058
  add(joinery, lath(deep, .034, to - from + .1, 1), cement, front + deep / 2, sill + .011, mid)
  const r = random(5501)
  for (let i = 0; i < 26; i++) {
    const chip = add(joinery, new T.IcosahedronGeometry(.004 + r() * r() * .009, 0), cement, front + .001, sill + (r() < .5 ? .026 : -.005), from - .04 + r() * (to - from + .08))
    chip.scale.set(.5, .5, 1 + r())
  }
  // Left on the sill: a chipped enamel mug, a stiff rag and cigarette ends.
  const up = sill + .028
  const enamel = new T.MeshStandardMaterial({ color: '#d5d2c2', roughness: .28, side: T.DoubleSide })
  const blue = new T.MeshStandardMaterial({ color: '#27384f', roughness: .3 })
  add(joinery, new T.CylinderGeometry(.034, .031, .072, 20, 1, true), enamel, face - .027, up + .036, from + .13)
  add(joinery, new T.CircleGeometry(.031, 20).rotateX(-Math.PI / 2), blue, face - .027, up + .004, from + .13)
  add(joinery, new T.TorusGeometry(.034, .0028, 6, 24).rotateX(Math.PI / 2), blue, face - .027, up + .072, from + .13)
  add(joinery, new T.TorusGeometry(.022, .004, 6, 16, Math.PI), enamel, face - .027, up + .038, from + .096).rotation.set(0, Math.PI / 2, Math.PI / 2)
  const rag = new T.PlaneGeometry(.06, .17, 8, 14).rotateX(-Math.PI / 2), folds = rag.attributes.position
  for (let i = 0; i < folds.count; i++) folds.setY(i, .009 + Math.sin(folds.getZ(i) * 95 + folds.getX(i) * 40) * .006 + Math.sin(folds.getX(i) * 130) * .003)
  rag.computeVertexNormals()
  add(joinery, rag, new T.MeshStandardMaterial({ color: '#6f6a58', roughness: 1, side: T.DoubleSide }), face - .028, up, to - .2).rotation.y = .1
  const stub = new T.MeshStandardMaterial({ color: '#c9bfa4', roughness: .9 })
  for (const [x, z, turn] of [[-.035, .01, .4], [-.02, .045, 1.9], [-.042, .07, 2.6]])
    add(joinery, new T.CylinderGeometry(.004, .004, .024, 6).rotateZ(Math.PI / 2), stub, face + x, up + .004, mid + z).rotation.y = turn

  // The concrete lintel stands just proud of the plaster. Its south end has spalled to the rusting bars.
  add(wall, lath(.012, .11, to - from + .24, 1), cement, face - .006, head + .11, mid)
  const hollow = new T.MeshStandardMaterial({ color: '#3f362b', roughness: 1 })
  const spall = add(wall, new T.CircleGeometry(1, 11).rotateY(-Math.PI / 2), hollow, face - .0125, head + .098, to + .045)
  spall.scale.set(1, .038, .072)
  for (const y of [.084, .112]) add(wall, new T.CylinderGeometry(.0045, .0045, .125, 6).rotateX(Math.PI / 2), iron, face - .0135, head + y, to + .045)

  // North of the window, a round bakelite switch fed by a steel conduit saddled down from the ceiling.
  const lamp = north + .17, button = floor + 1.33
  const bakelite = new T.MeshStandardMaterial({ color: '#2c1b12', roughness: .32 })
  add(wall, new T.CylinderGeometry(.009, .009, ceiling - button - .04, 10), iron, face - .012, (ceiling + button + .04) / 2, lamp)
  for (let y = button + .14; y < ceiling; y += .42) add(wall, new T.BoxGeometry(.012, .016, .046), iron, face - .012, y, lamp)
  add(wall, lath(.014, .13, .1), new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#8a6a4c', roughness: .7 }), face - .007, button, lamp)
  add(wall, new T.CylinderGeometry(.036, .04, .028, 24).rotateZ(Math.PI / 2), bakelite, face - .028, button, lamp)
  add(wall, new T.CapsuleGeometry(.006, .022, 4, 8), bakelite, face - .05, button - .008, lamp).rotation.z = .6
  for (const y of [-.05, .05]) add(wall, new T.SphereGeometry(.0045, 8, 6), iron, face - .0145, button + y, lamp - .03)

  // South of it, a coil of washing line hung on a bent nail.
  const hang = to + .17, nail = floor + 1.66
  add(wall, new T.CylinderGeometry(.004, .004, .045, 6).rotateZ(Math.PI / 2 - .25), iron, face - .022, nail, hang)
  const line = new T.MeshStandardMaterial({ color: '#a39a80', roughness: .95 })
  for (let i = 0; i < 6; i++) {
    const loop = add(wall, new T.TorusGeometry(.064 + r() * .012, .0035, 6, 36).rotateY(Math.PI / 2), line, face - .016 - i * .004, nail - .088 - r() * .008, hang + (r() - .5) * .018)
    loop.scale.y = 1.3
    loop.rotation.x = (r() - .5) * .14
  }

  // The wear, over wall and dado with the opening left clear.
  const long = south - north, tall = ceiling - floor
  const sheet = new T.Shape([new T.Vector2(0, 0), new T.Vector2(long, 0), new T.Vector2(long, tall), new T.Vector2(0, tall)])
  sheet.holes.push(new T.Path([[hole.from, hole.sill], [hole.from, hole.head], [hole.to, hole.head], [hole.to, hole.sill]].map(([u, v]) => new T.Vector2(u, v))))
  const skin = new T.ShapeGeometry(sheet), at = skin.attributes.position, uv = skin.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / long, at.getY(i) / tall)
  skin.rotateY(-Math.PI / 2)
  add(wall, skin, new T.MeshBasicMaterial({ map: wearMap(long, tall, hole.from, hole.to, hole.sill, hole.head), transparent: true,
    premultipliedAlpha: true, blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false }), face - .0058, floor, north)
}
