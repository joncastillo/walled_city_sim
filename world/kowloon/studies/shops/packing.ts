import { T, box, rod, plaster, place, shell, light, glow, wire, bag, basket, drum, random, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { grimy } from './flour-wear'
import { concreteFloor } from '../../../../materials/concrete'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { person, loadPeople, loadCrowd, type Person } from '../../../../components/characters/people'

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

// Sit a figure on a low stool at (x, z), turned by yaw, both hands working at table height.
function seat(g: T.Group, who: Person, x: number, z: number, yaw: number, hands: [number, number, number][], sleeve: string, lean = -.2) {
  who.model.position.set(x, -.4, z)
  who.model.rotation.y = yaw
  g.add(who.model)
  const { bones } = who
  bones.hipL.rotation.x = 1.5; bones.hipR.rotation.x = 1.45
  bones.kneeL.rotation.x = -1.5; bones.kneeR.rotation.x = -1.4
  bones.torso.rotation.x = lean
  bones.head.rotation.x = -.22
  who.model.updateMatrixWorld(true)
  for (const [i, side] of (['L', 'R'] as const).entries()) {
    who.reach(side, g.localToWorld(new T.Vector3(...hands[i])))
    who.close(side, .5)
  }
  who.update(0, .5)
  who.model.updateMatrixWorld(true)
  // The shared woman wears a sleeveless top; knitted sleeves go over the posed arms, as the photograph shows.
  const at = (bone: 'armL' | 'armR' | 'elbowL' | 'elbowR' | 'handL' | 'handR'): [number, number, number] => g.worldToLocal(bones[bone].getWorldPosition(new T.Vector3())).toArray()
  const wool = matte(sleeve)
  for (const side of ['L', 'R'] as const) {
    // One sleeve from shoulder to wrist, rumpled, gathered at the elbow and cuff.
    const points = [at(`arm${side}`), at(`elbow${side}`), at(`hand${side}`)].map(p => new T.Vector3(...p))
    const path = new T.CatmullRomCurve3(points, false, 'catmullrom', .25)
    const shape = new T.TubeGeometry(path, 30, 1, 14), v = shape.attributes.position, p = new T.Vector3()
    for (let j = 0; j <= 30; j++) {
      const u = j / 30, centre = path.getPointAt(u)
      for (let k = 0; k <= 14; k++) {
        const i = j * 15 + k
        p.fromBufferAttribute(v, i).sub(centre).multiplyScalar((.064 - .026 * u) * (1 + .16 * Math.sin(u * 47 + k * 1.4) * Math.sin(k * 2.3 + u * 19))).add(centre)
        v.setXYZ(i, p.x, p.y, p.z)
      }
    }
    shape.computeVertexNormals()
    g.add(new T.Mesh(shape, wool))
    place(g, new T.Mesh(new T.SphereGeometry(.064, 12, 8), wool), ...at(`arm${side}`))
    place(g, new T.Mesh(new T.TorusGeometry(.031, .009, 6, 14), wool), ...at(`hand${side}`))
  }
  box(g, [x, .2, z], [.28, .05, .24], '#5a3a20')
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(g, [x + a * .11, 0, z + b * .09], [x + a * .1, .19, z + b * .08], .016, '#4a3018', 6)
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
  const right = .7, left = -1.45, far = -4.6
  // Pale limewash on the right, a dark patched wall on the left, and the lane running on to a shut door.
  const pale = grimy('#aaa595', 36, { dirt: .9, flour: 0, rust: true }), black = grimy('#3a3126', 37, { dirt: 1.5, flour: 0, rust: true }), floor = concreteFloor()
  floor.color.set('#26221c')
  floor.roughness = .25
  box(g, [(left + right) / 2, -.05, far / 2 + .3], [right - left + .2, .1, -far + .8], floor)
  box(g, [right + .06, 1.3, far / 2 + .3], [.12, 2.6, -far + .8], pale)
  box(g, [left - .06, 1.3, far / 2 + .3], [.12, 2.6, -far + .8], black)
  box(g, [(left + right) / 2, 1.3, far - .06], [right - left + .24, 2.6, .12], plaster('#77756a', 38, 2))
  box(g, [-.42, .9, far + .02], [.62, 1.8, .03], '#2f2a20')
  // Upright boards down the dark wall.
  for (let i = 0; i < 9; i++) box(g, [left + .02 + r() * .03, 1.0, -.6 - i * .34], [.03, 1.7 + r() * .5, .16 + r() * .12], ['#4a3a28', '#352a1e', '#5c4830'][i % 3])
  // The ladder leaning on that wall.
  for (const z of [-2.55, -2.95]) rod(g, [-.98, 0, z], [-1.36, 2.15, z], .028, '#5a4026', 8)
  for (let i = 1; i < 7; i++) box(g, [-.98 - .38 * i * .31 / 2.15, i * .31, -2.75], [.07, .032, .46], '#6a4c2e')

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
  // Basket and blue basin on the floor, and litter and matting along the lane.
  drum(g, .5, .32, -1.02, .15, .13, matte('#2f3f8a', .3), matte('#22306a', .3))
  place(g, basket(.2, .3), -1.15, 0, -3.5)
  for (let i = 0; i < 150; i++) box(g, [left + .1 + r() * 1.3, .004 + r() * .008, -.7 - r() * 2.8], [.02 + r() * .07, .004, .015 + r() * .05], ['#55503f', '#8a8674', '#2e2a20', '#6a6250'][i % 4]).rotation.y = r() * 3
  for (let i = 0; i < 16; i++) rod(g, [-1.15 + i * .05, .012, -1.0], [-.95 + i * .05, .012, -2.2], .004, '#57503c', 4)
  box(g, [-1.2, .16, -1.9], [.3, .32, .34], wood)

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
  box(g, [(left + right) / 2, 2.62, far / 2 + .3], [right - left + .2, .06, -far + .8], plaster('#1c1a14', 39, 2))
  said('lane-packing-plastic')
  // A pale pipe and door frame on the right, further down, and cartons stacked at the far end.
  box(g, [.62, 1.45, -3.35], [.09, 1.9, .09], matte('#c2bfb0'))
  for (let i = 0; i < 9; i++) box(g, [.28 + (i % 3) * .14, .14 + Math.floor(i / 3) * .27, -3.75 - r() * .3], [.3, .26, .3], ['#9a7a4a', '#b09068', '#6a5434'][i % 3]).rotation.y = (r() - .5) * .5
  bag(g, .3, .9, -3.55, .14, .24, '#8d2f2a', 77)

  // The bare bulb at the far end, and the camera flash that lights the near table.
  rod(g, [.05, 2.6, -3.55], [.05, 1.83, -3.55], .003, dark, 4)
  place(g, new T.Mesh(new T.SphereGeometry(.05, 14, 10), glow('#ffd58a', 3.5)), .05, 1.78, -3.55)
  light(g, [.0, 1.7, -3.4], '#ffc070', 2.6, 4)
  light(g, [-.2, 1.8, -.4], '#fff2e0', 2.6, 4)
  light(g, [-.3, 2.0, -1.9], '#f4ead8', 1.3, 3)

  // Years of grime: boards, tins, rags, cords and torn paper down both walls, and wet litter underfoot.
  const rag = ['#2e2a20', '#3c382c', '#4a3e28', '#1c1a14', '#382c24', '#545040'].map(tone => matte(tone, .95))
  for (let i = 0; i < 150; i++) {
    const s = random(i + 2100), dark2 = i % 3 > 0, x = dark2 ? left + .02 + s() * .02 : right - .003, y = .05 + s() * (dark2 ? 2.3 : .8), z = -.5 - s() * 3.7
    if (i % 9 === 0 && dark2) bag(g, x + (dark2 ? .09 : -.05), .4 + s() * 1.5, z, .05 + s() * .05, .12 + s() * .2, ['#4a3a30', '#2c2a22', '#6a6250'][i % 3], 500 + i)
    else box(g, [x, y, z], [dark2 ? .02 + s() * .03 : .004, .03 + s() * .24, .03 + s() * .18], rag[i % 6]).rotation.x = (s() - .5) * .5
  }
  for (let i = 0; i < 260; i++) {
    const s = random(i + 2500)
    box(g, [left + .05 + s() * 1.35, .012 + s() * .03 * (i % 7 === 0 ? 3 : 1), -.3 - s() * 3.2], [.015 + s() * .06, .006, .01 + s() * .05], i % 5 ? rag[i % 6] : matte('#b8b4a4')).rotation.set((s() - .5) * .6, s() * 3, (s() - .5) * .6)
  }
  for (let i = 0; i < 10; i++) {
    const s = random(i + 2900), z = -.8 - s() * 3
    wire(g, [[left + .08, 2.45, z], [left + .05 + s() * .1, 1.6 + s() * .5, z + (s() - .5) * .5], [left + .09, .9 + s() * .6, z + (s() - .5) * .9]], .005, '#141008')
  }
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
  // Damp grime has spread up the pale wall from the floor and down from the ceiling.
  const damp = canvasMap(512, 256, c => {
    const s = random(3500)
    c.clearRect(0, 0, 512, 256)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 4 ? 'rgba(52,46,32,.11)' : 'rgba(20,16,10,.16)'
      c.beginPath()
      c.ellipse(s() * 512, i % 3 ? 256 - s() ** 2 * 170 : s() ** 2 * 100, 2 + s() * 12, 2 + s() * 18, s() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(4.2, 2.6), new T.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: 1 })), right - .001, 1.3, -2.2, -Math.PI / 2)
  rod(g, [right - .02, 1.05, -.4], [right - .02, .95, -3.3], .011, dark, 6)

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
  seat(g, person('mum', { top: '#8f989c', bottom: '#23252a' }), -.38, -1.55, -1.95, [[.08, .76, -1.44], [.12, .76, -1.72]], '#8f989c', -.3)
  seat(g, person('mum', { top: '#3d2436', bottom: '#1d1d22' }), -.17, -2.2, -1.75, [[.14, .76, -2.06], [.18, .76, -2.34]], '#3d2436', -.22)
  const standing = person('keeper', { top: '#dcdcd4', bottom: '#8a8676' })
  standing.model.position.set(.02, 0, -3.3)
  standing.model.rotation.y = .12
  g.add(standing.model)
  standing.bones.torso.rotation.x = -.85
  standing.bones.head.rotation.x = .1
  standing.update(0, .5)
  for (const [i, [who, top, x, z, yaw]] of ([['porter', '#1c1c22', -.82, -3.3, -2.5], ['elder', '#a89678', -.56, -3.55, -2.9]] as const).entries()) {
    const man = person(who, { top, bottom: '#23211e' })
    man.model.position.set(x, 0, z)
    man.model.rotation.y = yaw
    man.bones.head.rotation.x = i ? .12 : -.1
    g.add(man.model)
    man.update(0, .5)
  }
  said('lane-packing-people')
  return { group: g, footprint: { width: 2.4, depth: 5.0 }, solids: [[.0, .7, -3.1, -1.1], [-.5, .0, -2.5, -1.4], [-1.45, -.95, -3.05, -2.4]] }
}
