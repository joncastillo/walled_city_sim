import { T, box, rod, place, light, wire, bag, drum, random, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { packingRoom, RIGHT, LEFT } from './packing-room'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { loadPeople, loadCrowd } from '../../../../components/characters/people'
import { packingCrew } from '../../../../components/characters/people/packers'

// Women packing food at a table along the lane, under rigged plastic, after P36.
export async function packingFigures() {
  await loadPeople(true)
  await loadCrowd()
}

const matte = (color: string, roughness = .85) => new T.MeshStandardMaterial({ color, roughness })

// A carton printed with oranges and the word on its front, as in the photograph.
function honeyCarton() {
  const face = canvasMap(384, 320, c => {
    c.fillStyle = '#d8d2bc'
    c.fillRect(0, 0, 384, 320)
    c.fillStyle = '#c9761f'
    for (const [x, y, r] of [[300, 60, 38], [315, 250, 44], [70, 275, 26], [62, 40, 20]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#4f7236'
    for (const [x, y] of [[268, 40], [284, 222], [96, 258]]) { c.beginPath(); c.ellipse(x, y, 26, 11, -.6, 0, Math.PI * 2); c.fill() }
    c.fillStyle = '#2b2620'
    c.fillRect(132, 12, 104, 296)
    c.save()
    c.translate(184, 160)
    c.rotate(Math.PI / 2)
    c.fillStyle = '#d9c9a0'
    c.font = 'bold 84px Impact, "Arial Black", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('HONEY', 0, 4, 280)
    c.restore()
  })
  const card = matte('#cfc8b0'), front = new T.MeshStandardMaterial({ map: face, roughness: .7 })
  return new T.Mesh(new T.BoxGeometry(.35, .31, .26), [card, card, card, card, front, card])
}

// An enamel tray heaped with cut pieces of dark red food.
function tray(g: T.Object3D, x: number, y: number, z: number, seed: number) {
  const r = random(seed), rim = matte('#b9bdb4', .35), food = ['#8c2f14', '#a8481c', '#6e2410', '#b86a2a'].map(tone => matte(tone, .5))
  box(g, [x, y + .008, z], [.34, .016, .26], rim)
  for (const s of [-1, 1]) {
    box(g, [x + s * .17, y + .028, z], [.012, .034, .27], rim)
    box(g, [x, y + .028, z + s * .13], [.35, .034, .012], rim)
  }
  const piece = new T.DodecahedronGeometry(.022)
  for (let i = 0; i < 90; i++) {
    const u = r() - .5, v = r() - .5
    place(g, new T.Mesh(piece, food[i % 4]), x + u * .29, y + .024 + r() * .03 * (1 - 3 * (u * u + v * v)), z + v * .21, r() * 3).scale.set(1.2, .6, .9)
  }
}

// A sheet of plastic slung overhead, sagging and creased.
function sheet(g: T.Object3D, w: number, d: number, sag: number, seed: number, material: T.Material) {
  const geometry = new T.PlaneGeometry(w, d, 24, 24), at = geometry.attributes.position, r = random(seed), phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / d
    at.setZ(i, -sag * (1 - 4 * u * u) * (1 - 2 * v * v) + .025 * Math.sin(u * 31 + phase) * Math.sin(v * 9) + .03 * Math.abs(Math.sin(v * 23 + u * 13 + phase)) + .014 * Math.sin(v * 57 - u * 29))
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  g.add(mesh)
  // Creases that run every way, so no two folds repeat.
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + .018 * Math.sin(at.getX(i) * 43 + at.getY(i) * 29 + seed) * Math.sin(at.getY(i) * 61 - at.getX(i) * 17) + (r() - .5) * .014)
  geometry.computeVertexNormals()
  return mesh
}

export function packing(): Shop {
  const g = new T.Group(), r = random(36), wood = reclaimed(5), timber = new T.MeshStandardMaterial({ map: canvasMap(256, 256, c => {
    const s = random(8)
    c.fillStyle = '#a5773c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 3 ? 'rgba(96,60,24,.22)' : 'rgba(214,170,100,.2)'
      c.fillRect(s() * 256, s() * 256, 1 + s() * 3, 20 + s() * 110)
    }
  }), roughness: .45 }), dark = matte('#2a2118')
  const said = sections(tag(g, 'lane-packing'))
  const right = RIGHT, left = LEFT
  packingRoom(g)

  said('lane-packing')
  // Two folding tables end to end along the right wall.
  for (const [z, len] of [[-1.62, .94], [-2.6, .94]] as const) {
    box(g, [.35, .7, z], [.66, .04, len], timber)
    for (const e of [-len / 2 + .07, len / 2 - .07]) {
      rod(g, [.08, 0, z + e], [.6, .68, z + e], .014, dark, 8)
      rod(g, [.6, 0, z + e], [.08, .68, z + e], .014, dark, 8)
    }
  }
  tray(g, .2, .72, -1.56, 1)
  tray(g, .22, .72, -2.36, 2)
  tray(g, .24, .72, -2.72, 3)
  box(g, [.5, .722, -1.34], [.24, .004, .18], matte('#d9d6c8')).rotation.y = .25
  box(g, [.27, .735, -1.32], [.1, .03, .1], matte('#cfccc0'))
  // Bags of wrapped sweets or buns, banked against the wall.
  for (let i = 0; i < 14; i++) bag(g, .24 + r() * .18, .72 + (i % 3) * .085, -1.95 - r() * .2, .07 + r() * .03, .13 + r() * .06, ['#c9aaa6', '#d5c4bc', '#b9a49a'][i % 3], 200 + i)
  for (let i = 0; i < 10; i++) bag(g, .48 + r() * .1, .72 + (i % 2) * .08, -2.5 - r() * .6, .06, .12, ['#c9aaa6', '#d5d0c4'][i % 2], 300 + i)
  place(g, honeyCarton(), .5, .875, -1.82, -.45)
  bag(g, .52, 1.03, -1.85, .11, .16, '#c4c2b6', 41)

  said('lane-packing-table')
  drum(g, .5, .32, -1.02, .15, .13, matte('#2f3f8a', .3), matte('#22306a', .3))
  // Pale paper, a notice and red brush strokes on the right wall; a white sheet hangs close by.
  const writing = canvasMap(128, 384, c => {
    const s = random(12)
    c.clearRect(0, 0, 128, 384)
    c.strokeStyle = '#8a2a1e'
    c.lineCap = 'round'
    for (let n = 0; n < 3; n++) for (let i = 0; i < 9; i++) {
      c.lineWidth = 5 + s() * 5
      const x = 30 + s() * 70, y = 30 + n * 120 + s() * 80
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (s() - .35) * 56, y + (i % 2 ? s() * 36 : (s() - .5) * 10)); c.stroke()
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.2, .6), new T.MeshStandardMaterial({ map: writing, transparent: true, roughness: 1 })), right - .004, 1.5, -2.3, -Math.PI / 2)
  place(g, new T.Mesh(new T.PlaneGeometry(.3, .36), matte('#b9b4a0')), right - .005, 1.66, -1.72, -Math.PI / 2)
  for (let i = 0; i < 5; i++) box(g, [right - .008, 1.76 - i * .05, -1.72], [.002, .012, .2], '#3a352a')
  const white = new T.MeshStandardMaterial({ color: '#d6d8d2', roughness: .7, transparent: true, opacity: .93, side: T.DoubleSide })
  const drape = sheet(g, .5, .72, .09, 7, white)
  drape.rotation.set(0, -Math.PI / 2 + .25, .12)
  drape.position.set(.66, 1.72, -1.15)

  said('lane-packing')
  // Plastic and sacking rigged overhead to catch the drips, on cords and poles, with a timber box beam.
  const brown = new T.MeshStandardMaterial({ color: '#4a3220', roughness: .55, transparent: true, opacity: .84, side: T.DoubleSide, depthWrite: false })
  const clear = new T.MeshStandardMaterial({ color: '#8f8a78', roughness: .5, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false })
  sheet(g, .9, 1.3, .26, 3, brown).position.set(-.92, 2.02, -2.0)
  sheet(g, .8, .9, .2, 5, clear).position.set(-.55, 2.14, -3.0)
  sheet(g, .7, 1.0, .18, 9, brown).position.set(-1.0, 2.2, -3.4)
  const hang = sheet(g, .5, 1.1, .12, 11, brown)
  hang.rotation.set(0, Math.PI / 2 - .2, 0)
  hang.position.set(-1.28, 1.75, -1.75)
  for (const [z, y] of [[-1.4, 2.12], [-2.2, 2.2], [-3.1, 2.3]] as const) rod(g, [left, y, z], [right, y + .08, z], .016, dark, 8)
  for (let i = 0; i < 14; i++) wire(g, [[left + r() * 2, 2.55, -1 - r() * 2.6], [left + .2 + r() * 1.7, 2.0 + r() * .3, -1.2 - r() * 2.4], [left + r() * 2, 2.5, -1.5 - r() * 2]], .004, '#17130e')
  box(g, [.08, 2.08, -3.0], [.8, .2, .5], wood)
  box(g, [.42, 2.0, -2.75], [.56, .1, .4], matte('#8a6030', .6)).rotation.z = -.35
  said('lane-packing-plastic')
  light(g, [.0, 1.7, -3.4], '#ffc070', 2.6, 4)
  light(g, [-.2, 1.8, -.4], '#fff2e0', 2.6, 4)
  light(g, [-.3, 2.0, -1.9], '#f4ead8', 1.3, 3)

  // Offcuts and wrappers over the near end of the table.
  for (let i = 0; i < 36; i++) {
    const s = random(i + 3100)
    box(g, [.08 + s() * .56, .724, -1.15 - s() * 1.9], [.015 + s() * .035, .004, .012 + s() * .03], i % 2 ? matte('#d9d6c8') : matte('#8c4a24')).rotation.y = s() * 3
  }

  // The tall stack of small clear packets beside the carton, and the blue basin on the floor by the table leg.
  const packet = ['#d8cfc4', '#c9a8a4', '#bfb6a4'].map(tone => matte(tone, .35))
  for (let i = 0; i < 90; i++) {
    const s = random(i + 3300), level = Math.floor(i / 9)
    box(g, [.24 + (i % 3) * .055 + (s() - .5) * .02, .735 + level * .03, -1.92 + (Math.floor(i / 3) % 3) * .055 + (s() - .5) * .02], [.05, .028, .045], packet[(i + level) % 3]).rotation.set((s() - .5) * .25, s() * 3, (s() - .5) * .25)
  }
  drum(g, .34, 0, -.62, .2, .17, matte('#2f3f8a', .35), matte('#22306a', .35))
  place(g, new T.Mesh(new T.TorusGeometry(.2, .014, 8, 28), matte('#3a4a9a', .35)), .34, .17, -.62, 0).rotation.x = Math.PI / 2
  // Two filled pale sacks rest against the wall behind the carton, and a broad heap of clear packets stands in front of it.
  bag(g, .55, 1.03, -2.05, .12, .24, '#d2d0c6', 95)
  bag(g, .56, 1.08, -2.3, .11, .2, '#c2c4bc', 96)
  const clearPack = new T.MeshStandardMaterial({ color: '#e4ddd2', roughness: .25, transparent: true, opacity: .78 })
  for (let i = 0; i < 130; i++) {
    const s = random(i + 3900), up = s()
    box(g, [.27 + (s() - .5) * .2 * (1 - up * .5), .73 + up * .24, -1.74 - .1 * s() - (s() - .5) * .1], [.045, .022, .035], i % 7 ? clearPack : matte('#b4544a', .4)).rotation.set((s() - .5) * 1.2, s() * 3, (s() - .5) * 1.2)
  }
  // Bundles of sacking and a red bag lashed up under the plastic on the left, and a cloth thrown on the table.
  bag(g, -.92, 1.78, -1.95, .2, .32, '#5a2c1c', 91)
  bag(g, -.72, 1.9, -2.3, .17, .26, '#4a3a24', 92)
  bag(g, -1.05, 1.72, -2.55, .14, .24, '#6a5434', 93)
  for (const [x, z] of [[-.92, -1.95], [-.72, -2.3], [-1.05, -2.55]] as const) wire(g, [[x, 2.0, z], [x + .06, 2.5, z]], .006, '#17130e')
  for (const [x, z, turn] of [[.13, -1.28, .3], [.17, -1.36, -.5]] as const) box(g, [x, .73, z], [.11, .012, .15], matte('#d2cfc2', .9)).rotation.y = turn

  said('lane-packing')
  // Three at the table and two men talking by the ladder.
  g.add(...packingCrew())
  said('lane-packing-people')
  return { group: g, footprint: { width: 2.4, depth: 5.0 }, solids: [[.0, .7, -3.1, -1.1], [-.5, .0, -2.5, -1.4], [-1.45, -.95, -3.05, -2.4]] }
}
