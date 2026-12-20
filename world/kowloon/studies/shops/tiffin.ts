import { T, box, rod, plaster, tube, place, label, basket, random, light, glow, drum, wire, type Shop } from './kit'
import { art } from './art'
import { bag } from './crumple'
import { wallWear, grimy } from './flour-wear'
import { loadRubbish } from '../../../../components/props/rubbish'
import { wares, cartons, bottle, board, print } from './wares'
import { concreteFloor } from '../../../../materials/concrete'
import { canvasMap } from '../../../../materials/canvas-map'
import { person, loadPeople, loadCrowd } from '../../../../components/characters/people'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// A wet floor: clear water lying in irregular pools.
function water(w: number, d: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(91)
    c.clearRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = 40 + r() * 432, y = 40 + r() * 432, reach = 8 + r() ** 2 * 60
      const pool = c.createRadialGradient(x, y, reach * .5, x, y, reach)
      pool.addColorStop(0, '#0b0a09b0')
      pool.addColorStop(1, '#0b0a0900')
      c.fillStyle = pool
      c.save()
      c.translate(x, y)
      c.scale(1, .4 + r())
      c.translate(-x, -y)
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      c.restore()
    }
  })
  const sheen = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: .07, specularIntensity: 1, envMapIntensity: 4 }))
  sheen.rotation.x = -Math.PI / 2
  return sheen
}

// Lamp light smeared along the wet floor, drawn over the dark water.
function glints(w: number, d: number) {
  const map = canvasMap(256, 512, c => {
    const r = random(17)
    c.clearRect(0, 0, 256, 512)
    for (let i = 0; i < 340; i++) {
      const x = 128 + (r() - .5) * 250, y = r() * 512
      c.fillStyle = i % 5 ? '#8c968e12' : '#c8d0c22a'
      c.beginPath()
      c.ellipse(x, y, .5 + r() * 1.2, 18 + r() * 60, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  const sheen = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .35 }))
  sheen.rotation.x = -Math.PI / 2
  return sheen
}

// Old paint flaking off the timber between the bench and the door.
function flaking(w: number, h: number) {
  const map = canvasMap(128, 1024, c => {
    const r = random(46)
    c.clearRect(0, 0, 128, 1024)
    for (let i = 0; i < 260; i++) {
      let x = r() * 128, y = r() * 1024
      c.fillStyle = ['#b9b2a0cc', '#8c8676bb', '#6a3a22bb', '#241a12aa'][i % 4]
      for (let j = 0; j < 14; j++) {
        c.fillRect(x, y, 1 + r() * 7, 3 + r() * 22)
        x += (r() - .5) * 7
        y += r() * 14
      }
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .8 }))
}

// The woman at the bench and the man carrying wrapped dishes down the step.
export async function figures() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
}

function cast(g: T.Group, wrapped: (p: T.Object3D, x: number, y: number, z: number) => void) {
  const hand = new T.Vector3()
  const carrier = person('porter', { bare: true, vest: 'shorts', top: '#111113', bottom: '#111113' })
  carrier.model.position.set(.68, .2, -.36)
  carrier.model.rotation.y = Math.PI - .15
  g.add(carrier.model)
  const { bones } = carrier
  bones.hipL.rotation.x = .5; bones.kneeL.rotation.x = -.7; bones.ankleL.rotation.x = .2
  bones.hipR.rotation.x = -.12
  bones.torso.rotation.x = -.2
  bones.torso.rotation.z = .06
  bones.head.rotation.set(-.36, .15, -.05)
  carrier.model.updateMatrixWorld(true)
  for (const [side, x] of [['R', .4], ['L', .98]] as const) {
    carrier.reach(side, carrier.model.localToWorld(carrier.model.worldToLocal(g.localToWorld(hand.set(x, .84, -.28)))))
    carrier.close(side, .9)
  }
  carrier.update(0, .5)
  carrier.model.updateMatrixWorld(true)
  // Hang each load from where the fist really ended up.
  for (const side of ['L', 'R'] as const) {
    const at = g.worldToLocal(bones[`grip${side}`].getWorldPosition(new T.Vector3()))
    wrapped(g, at.x, at.y, at.z)
  }
  // Sweat on bare skin, the shadow under the chest, white shoes and a cigarette.
  const shoe = new T.MeshStandardMaterial({ color: '#c9c8c0', roughness: .6 })
  carrier.model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (part.material instanceof T.MeshStandardMaterial && part.material.color.getHexString() === '283e49') part.material = shoe
    if (part instanceof T.SkinnedMesh && part.material instanceof T.MeshPhysicalMaterial) {
      part.material.roughness = Math.min(part.material.roughness, .42)
      part.material.color.multiplyScalar(.8)
    }
  })
  const sternum = g.worldToLocal(bones.neck.getWorldPosition(new T.Vector3()))
  const shade = new T.MeshStandardMaterial({ color: '#6e4230', roughness: .7, transparent: true, opacity: .55 })
  for (const s of [-1, 1]) {
    wire(g, [[sternum.x + s * .012, sternum.y - .2, sternum.z + .128], [sternum.x + s * .07, sternum.y - .225, sternum.z + .128], [sternum.x + s * .12, sternum.y - .19, sternum.z + .105]], .0016, '#b4785a')
    place(g, new T.Mesh(new T.CircleGeometry(.008, 10), shade), sternum.x + s * .078, sternum.y - .19, sternum.z + .134)
  }
  place(g, new T.Mesh(new T.CircleGeometry(.006, 10), shade), sternum.x, sternum.y - .42, sternum.z + .112)
  const mouth = g.worldToLocal(bones.chin.getWorldPosition(new T.Vector3()))
  rod(g, [mouth.x - .012, mouth.y + .012, mouth.z + .07], [mouth.x - .05, mouth.y - .012, mouth.z + .11], .0036, '#e8e4d8', 6)
  // A thin chain and medal, and the drawstring of the shorts.
  const chest = g.worldToLocal(bones.neck.getWorldPosition(new T.Vector3()))
  wire(g, [[chest.x - .055, chest.y - .02, chest.z + .085], [chest.x, chest.y - .17, chest.z + .135], [chest.x + .055, chest.y - .02, chest.z + .085]], .0022, '#8d8a80')
  place(g, new T.Mesh(new T.CircleGeometry(.012, 12), new T.MeshStandardMaterial({ color: '#b4b0a0', metalness: .8, roughness: .3 })), chest.x, chest.y - .18, chest.z + .138)
  const waist = g.worldToLocal(bones.hips.getWorldPosition(new T.Vector3()))
  for (const s of [-1, 1]) wire(g, [[waist.x + s * .012, waist.y, waist.z + .13], [waist.x + s * .02, waist.y - .12, waist.z + .135]], .003, '#cfccc0')
  // A striped towel over one shoulder, hanging front and back.
  const shoulder = g.worldToLocal(bones.armR.getWorldPosition(new T.Vector3()))
  const stripes = canvasMap(64, 128, c => {
    c.fillStyle = '#d8c4bc'
    c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#a8605c'
    for (let y = 6; y < 128; y += 14) c.fillRect(0, y, 64, 3)
  })
  const cloth = new T.MeshStandardMaterial({ map: stripes, roughness: 1, side: T.DoubleSide })
  const drape = new T.PlaneGeometry(.15, .48, 6, 24), at = drape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), s = at.getY(i) / .48 * 2, fold = .007 * Math.sin(x * 130 + s * 3)
    at.setXYZ(i, x + s * .012, .035 - .24 * Math.abs(s) ** 1.6, Math.sin(Math.max(-1, Math.min(1, s * 2.6)) * Math.PI / 2) * .115 + fold)
  }
  drape.computeVertexNormals()
  place(g, new T.Mesh(drape, cloth), shoulder.x + .065, shoulder.y + .045, shoulder.z, -.15)

  const cook = person('clerk', { top: '#b59a3c', bottom: '#8a6a24' })
  cook.model.position.set(-1.12, 0, -.95)
  cook.model.rotation.y = -1.95
  g.add(cook.model)
  cook.bones.torso.rotation.x = -.42
  cook.bones.head.rotation.x = -.15
  cook.model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    cook.reach(side, cook.model.localToWorld(hand.set(side === 'L' ? -.14 : .14, .84, -.42)))
    cook.close(side, .4)
  }
  cook.update(0, .5)
  // Her shirt in the photograph is a yellow and white check.
  const check = canvasMap(256, 256, c => {
    c.fillStyle = '#d8cfa8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 32) {
      c.fillStyle = '#c89a2a90'
      c.fillRect(i, 0, 14, 256)
      c.fillRect(0, i, 256, 14)
      c.fillStyle = '#4a5a7a80'
      c.fillRect(i + 20, 0, 3, 256)
      c.fillRect(0, i + 20, 256, 3)
    }
  })
  check.wrapS = check.wrapT = T.RepeatWrapping
  check.repeat.set(3, 3)
  cook.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== 'b59a3c') return
    part.material = part.material.clone()
    part.material.map = check
    part.material.color.set('#ffffff')
  })
}

// A food packer's bench along a wall beside a stepped doorway, after P35. The cook and the carrier use the shared cast, so call loadPeople and loadCrowd first (see figures).
export function tiffin(): Shop {
  const g = new T.Group(), r = random(355), wall = grimy('#555044', 15, { dirt: 1.3, flour: .1, rust: true }), wood = reclaimed(1)
  const floor = concreteFloor()
  floor.color.set('#3d3831')
  floor.roughness = .35
  box(g, [-.24, -.04, -1.1], [3.32, .08, 2.2], floor)
  place(g, water(2.4, 2.1), -1.0, .004, -1.0)
  place(g, glints(1.5, 2.0), -1.15, .007, -.8)
  // One back wall, two side walls and a ceiling close the whole footprint.
  box(g, [-.06, 1.3, -2.26], [3.92, 2.6, .12], wall)
  box(g, [-1.96, 1.3, -1.1], [.12, 2.6, 2.2], wall)
  box(g, [-.06, 2.66, -1.16], [3.92, .12, 2.32], plaster('#34302a', 20, 2))

  // Timber posts and boards between the bench and the doorway.
  for (const [x, w, z] of [[-.18, .09, -.03], [-.07, .11, -.06], [.06, .1, -.04]]) box(g, [x, 1.25, z], [w, 2.5, .08], wood)
  place(g, flaking(.11, 2.5), -.07, 1.25, -.018)
  place(g, flaking(.1, 2.5), .06, 1.25, .001)
  box(g, [-.03, 1.25, -.6], [.14, 2.5, 1.04], wall)

  // Partition behind the bench, running back and to the left.
  const run = place(g, new T.Group(), -.22, 0, -.12, -1.02)
  // Local +X runs along the partition towards the back; local +Z faces the lane.
  box(run, [.95, 1.2, -.07], [1.9, 2.4, .1], wall)
  for (const x of [.02, .5, 1.25]) box(run, [x, 1.2, .0], [.05, 2.4, .05], wood)
  // A chalked slate; the writing in the photograph cannot be read, so it stays as strokes.
  box(run, [.36, 1.62, .0], [.32, .46, .02], '#1f2622')
  for (let i = 0; i < 34; i++) box(run, [.24 + (i % 5) * .055 + r() * .02, 1.8 - Math.floor(i / 5) * .06 - r() * .015, .012], [.012 + r() * .026, .004, .002], '#9ea39a')
  for (const y of [1.3, 1.78]) board(run, .55, 1.6, y, .09, .2)
  for (let i = 0; i < 9; i++) {
    if (i % 3) bag(run, .62 + i * .11, 1.3, .1, .06, .1 + r() * .1, ['#b9b4a2', '#8a7a5a', '#cfccc0'][i % 3], i + 40)
    else bottle(run, .62 + i * .11, 1.3, .1, .22, '#3a2410', wares.sauce, '#b3281c')
  }
  cartons(run, wares.soap, .58, 1.78, .09, 5, 2, [.18, .11, .15], 352)
  for (let i = 0; i < 5; i++) {
    rod(run, [.2 + i * .3, 2.3, .06], [.2 + i * .3, 1.95 + r() * .2, .06], .003, '#1c1914', 4)
    bag(run, .2 + i * .3, 1.75 + r() * .2, .09, .07, .2, ['#8d2f2a', '#cfccc0', '#5a554a'][i % 3], i + 60)
  }
  rod(run, [0, 2.3, .06], [1.8, 2.3, .06], .012, '#3a2a1c')

  // Steel bench with two rice cookers and a tin box.
  const steel = aged('#7d807a'), bright = glossy({ color: '#b6b8b0' }, .45), cream = plaster('#b3ad8c', 61, 1.8)
  const bench = place(run, new T.Group(), .48, 0, .2)
  box(bench, [0, .72, 0], [.66, .035, .34], steel)
  for (const x of [-.31, .31]) for (const z of [-.15, .15]) rod(bench, [x, 0, z], [x, .72, z], .016, steel, 8)
  box(bench, [0, .26, 0], [.62, .02, .3], steel)
  for (const [i, x] of [-.15, .17].entries()) {
    drum(bench, x, .74, 0, .12, .18, cream, cream)
    drum(bench, x, .92, 0, .125, .025, bright, bright)
    drum(bench, x, .945, 0, .03, .03, bright, bright)
    box(bench, [x, .8, .122], [.09, .05, .008], '#8d2f22')
    rod(bench, [x + .08, .75, .1], [x + .2 + i * .1, .2, .2], .006, '#17150f', 5)
  }
  bag(bench, -.3, .73, .05, .08, .14, '#cfd0c4', 4)
  bag(bench, .0, .28, .02, .12, .24, '#b9b4a2', 7)
  drum(bench, -.19, .28, 0, .09, .16, print(wares.knorr, 2), bright)

  // Stacks of lidded aluminium dishes.
  const alloy = new T.MeshStandardMaterial({ color: '#b9bbb5', metalness: .75, roughness: .38 })
  const stack = (p: T.Object3D, x: number, y: number, z: number, count: number, radius: number) => {
    for (let i = 0; i < count; i++) {
      const dx = (r() - .5) * .012, dz = (r() - .5) * .012
      drum(p, x + dx, y + i * .052, z + dz, radius, .042, alloy, alloy)
      drum(p, x + dx, y + i * .052 + .042, z + dz, radius * 1.07, .009, bright, bright)
    }
  }
  stack(run, .98, 0, .3, 8, .11)
  stack(run, 1.2, 0, .2, 6, .095)
  stack(run, .86, .72, .16, 5, .08)
  drum(run, .86, .0, .16, .13, .72, wood as T.Material, wood as T.Material)
  stack(run, 1.55, .9, .1, 4, .09)
  box(run, [1.55, .45, .1], [.3, .9, .2], wood)
  // Wrapped containers, banded with string.
  const wrap = plaster('#cfccbc', 62, .5)
  for (const [x, z, n] of [[1.42, .34, 3], [1.62, .3, 2]] as const) for (let i = 0; i < n; i++) {
    drum(run, x, i * .14, z, .09, .13, wrap, wrap)
    place(run, new T.Mesh(new T.TorusGeometry(.091, .003, 4, 24), new T.MeshBasicMaterial({ color: '#8d897a' })), x, i * .14 + .065, z).rotation.x = Math.PI / 2
  }
  // Blue tub under the bench.
  drum(run, .76, 0, .36, .12, .18, glossy({ color: '#1f4f9a' }, .2), glossy({ color: '#163a70' }, .2))

  // Built with +X away from the post, then mirrored so the run goes back and left.
  for (const child of run.children) child.position.x = -child.position.x

  // Tied white bags and a cooking oil tin at the post.
  const oil = new T.Group()
  place(g, oil, -.34, 0, .1, .15)
  box(oil, [0, .15, 0], [.2, .3, .2], glossy({ color: '#b9bbb0' }, .35))
  place(oil, art('oil', .13, .28), 0, .15, .102)
  bag(g, -.34, .3, .1, .13, .27, '#d8d6cc', 2)
  bag(g, -.13, .0, .16, .16, .24, '#cfcdc2', 5)
  bag(g, -.13, .2, .1, .13, .24, '#c4c2b6', 9)
  g.traverse(part => {
    if (!(part instanceof T.Mesh) || part.position.x < -.45 || part.position.x > -.05 || part.position.y > .5 || part.geometry.type !== 'BufferGeometry' || !(part.material instanceof T.MeshStandardMaterial)) return
    part.material = part.material.clone()
    part.material.normalMap = null
    part.material.map = null
    part.material.color.set('#dcdad0')
    part.material.roughness = .42
  })
  // Lidded pots and a second basket deep in the kitchen, and a rail of dark clothes.
  for (let i = 0; i < 14; i++) {
    const x = -1.86 + r() * .5, z = -2.05 + r() * .5, rad = .07 + r() * .07
    drum(g, x, 0, z, rad, .09 + r() * .14, steel, bright)
  }
  for (let i = 0; i < 12; i++) {
    const coat = box(g, [-1.87, 1.62 - r() * .1, -1.7 + i * .11], [.05, .5 + r() * .3, .1], ['#171a22', '#2a2622', '#3a3f48', '#4a2a26'][i % 4])
    coat.rotation.x = (r() - .5) * .16
  }
  rod(g, [-1.86, 1.98, -1.75], [-1.86, 1.98, -.4], .01, '#2a2620', 5)
  const low = basket(.24, .4)
  place(g, low, -1.3, 0, -.32)

  // The far end of the bench run: pot shelves, hung washing and stacked dishes.
  for (const y of [.55, .92, 1.3]) {
    board(g, -1.9, -1.0, y, -2.04, .28)
    for (let i = 0; i < 6; i++) {
      const rad = .045 + r() * .03, h = .08 + r() * .12
      drum(g, -1.82 + i * .15, y, -2.04, rad, h, alloy, alloy)
      drum(g, -1.82 + i * .15, y + h, -2.04, rad * 1.05, .012, bright, bright)
    }
  }
  rod(g, [-1.9, 1.86, -1.75], [-.6, 1.86, -1.75], .006, '#2a2620', 4)
  for (let i = 0; i < 8; i++) {
    const cloth = box(g, [-1.82 + i * .16, 1.66 - r() * .08, -1.75], [.12, .3 + r() * .14, .012], ['#3b4356', '#5a4a42', '#8a8678', '#2c2c30'][i % 4])
    cloth.rotation.z = (r() - .5) * .2
  }
  // Washing and plastic bags strung across the far corner.
  for (let i = 0; i < 6; i++) {
    const hung = box(g, [-1.86 + i * .15, 1.98 - r() * .06, -1.2 - i * .02], [.11, .24 + r() * .18, .012], ['#1f2530', '#8d8678', '#3a2e2a', '#565c66'][i % 4])
    hung.rotation.z = (r() - .5) * .25
  }
  wire(g, [[-1.9, 2.14, -1.18], [-1.4, 2.08, -1.24], [-.92, 2.14, -1.32]], .004, '#2a2620')
  for (const [x, y, z, c] of [[-1.55, 1.7, -1.05, '#7d2a26'], [-1.3, 2.05, -.9, '#b9b6a8']] as const) bag(g, x, y, z, .1, .24, c, Math.round(x * -40))
  stack(g, -.98, 0, -.55, 9, .1)
  stack(g, -.86, 0, -.3, 4, .085)
  stack(g, -1.16, 0, -.75, 7, .09)

  // Doorway: two worn steps up into a dark room with one tube.
  box(g, [.76, .07, -.22], [1.28, .14, .44], plaster('#4a463c', 16, 2))
  box(g, [.76, .14, -.66], [1.28, .28, .44], plaster('#3f3b33', 17, 2))
  box(g, [.12 + .02, 1.3, -1.35], [.04, 2.6, .94], wall)
  box(g, [.7, 1.3, -.98], [1.1, 2.6, .08], plaster('#24211a', 18, 2))
  box(g, [1.36, 1.25, -.06], [.13, 2.5, .12], '#1c1a15')
  for (let i = 0; i < 6; i++) rod(g, [1.13 + i * .035, .14, -.05], [1.13 + i * .035, 2.2, -.05], .006, '#24221c', 5)
  box(g, [.76, 2.55, -.05], [1.34, .14, .12], '#1c1a15')
  box(g, [1.14, 1.3, -1.86], [1.3, 2.6, .08], plaster('#6a6b60', 19, 2.4))
  for (const [x, y, w, h] of [[1.3, 1.95, .07, 1.3], [1.77, 1.95, .07, 1.3]] as const) box(g, [x, y, -.95], [w, h, .06], '#1c1a15')
  for (let i = 0; i < 4; i++) bottle(g, 1.42 + i * .09, 1.12, -1.55, .24, '#140c06', wares.sauce, '#5a1a14')
  box(g, [1.54, 1.09, -1.55], [.46, .05, .22], wood)
  box(g, [1.84, 1.3, -1.1], [.12, 2.6, 2.2], wall)
  box(g, [1.38, .42, -1.62], [.6, .56, .32], '#2a241c')
  for (let i = 0; i < 4; i++) drum(g, 1.18 + i * .13, .7, -1.62, .05, .1 + (i % 2) * .08, alloy, alloy)
  box(g, [1.56, 2.02, -1.15], [.38, .045, .05], glow('#eef2e4', 2.4))
  light(g, [1.55, 1.9, -1.55], '#e8f0e0', 1.3, 2.2)
  place(g, new T.Mesh(new T.PlaneGeometry(.34, 1.5), new T.MeshStandardMaterial({ color: '#8d9088', emissive: '#3a3e38', roughness: 1 })), 1.6, 1.5, -.9)
  for (const x of [1.45, 1.75]) box(g, [x, 1.3, -.84], [.04, 2.3, .04], '#14130f')
  for (const y of [.75, 1.55]) box(g, [1.6, y, -.84], [.34, .03, .03], '#14130f')
  for (const [x, h] of [[1.52, .34], [1.62, .46], [1.69, .26]] as const) bottle(g, x, .76, -.88, h * .6, '#15100a', wares.sauce, '#2a1a12')
  // Damp, peeling plaster inside the second doorway and soot down the kitchen wall.
  const peel = grimy('#4a4940', 57, { dirt: 1.2, flour: .2, rust: true })
  place(g, new T.Mesh(new T.PlaneGeometry(1.26, 2.4), peel), 1.14, 1.32, -1.818)
  place(g, new T.Mesh(new T.PlaneGeometry(1.06, 2.4), grimy('#24211a', 58, { dirt: 1.4, flour: .15 })), .7, 1.32, -.938)
  // Wrapped containers hang in pairs from the carrier's hands.
  cast(g, (p, x, y, z) => {
    for (let i = 0; i < 2; i++) {
      const tier = place(p, new T.Mesh(new T.CylinderGeometry(.11, .118, .135, 28, 4), wrap), x, y - .335 + i * .14, z, i)
      const at = tier.geometry.attributes.position
      for (let k = 0; k < at.count; k++) {
        const belly = 1 + .09 * Math.cos(at.getY(k) / .135 * Math.PI) + .025 * Math.sin(Math.atan2(at.getZ(k), at.getX(k)) * 9 + at.getY(k) * 60)
        at.setXYZ(k, at.getX(k) * belly, at.getY(k), at.getZ(k) * belly)
      }
      tier.geometry.computeVertexNormals()
    }
    for (const h of [.34, .2]) place(p, new T.Mesh(new T.TorusGeometry(.112, .004, 4, 28), new T.MeshBasicMaterial({ color: '#6d6a5e' })), x, y - h, z).rotation.x = Math.PI / 2
    wire(p, [[x - .1, y - .13, z], [x, y, z], [x + .1, y - .13, z]], .004, '#8a8678')
    bag(p, x, y - .17, z, .085, .1, '#cfcdc2', x > .7 ? 6 : 7)
  })
  // Pans hung on the post and a red bag above.
  const iron = aged('#3b3830')
  for (let i = 0; i < 3; i++) {
    const y = 1.05 + i * .24
    place(g, new T.Mesh(new T.SphereGeometry(.085 - i * .008, 20, 10, 0, 6.3, 0, 1.1), iron), -.36, y, -.02).rotation.x = -Math.PI / 2
    rod(g, [-.36, y + .06, .02], [-.36, y + .14, .02], .008, iron, 6)
  }
  // A bundle of pipes and flex dropping beside the door.
  for (let i = 0; i < 5; i++) wire(g, [[.16 + i * .025, 2.6, -.05], [.2 + i * .03, 1.6 - i * .1, -.02 - i * .01], [.15 + i * .012, .14, .0]], .006 + (i % 2) * .005, '#1a1813')
  bag(g, -.3, 1.95, .06, .09, .26, '#7d2a26', 15)

  // Ladles, coils of flex and paper notices crowding the partition above the cookers.
  for (let i = 0; i < 24; i++) {
    const x = -.5 - r() * .9, y = 1.05 + r() * 1.3, z = -.45 - (-.5 - x) * 1.5 + .06
    if (i % 3) rod(g, [x, y, z], [x + (r() - .5) * .08, y - .12 - r() * .2, z + .02], .004 + r() * .006, ['#8d8a80', '#2a2620', '#6a4a30'][i % 3], 5)
    else box(g, [x, y, z], [.06 + r() * .1, .08 + r() * .12, .006], ['#c9c2a8', '#a89a70', '#7d2a26'][Math.floor(r() * 3)]).rotation.set(0, 1.0, (r() - .5) * .4)
  }
  tube(g, -.9, 2.3, -.7, .7, 1.1, '#f4ecd8')
  light(g, [.3, 2.0, .9], '#ffe6c4', 1.1, 4)
  light(g, [-.5, 1.9, -.2], '#f0ead8', 1.4, 3.5)
  return { group: g, footprint: { width: 4.1, depth: 2.3 }, solids: [[-1.9, -.1, -2.2, .25], [.1, 1.9, -2.2, -.05]] }
}
