// What makes a cooking corner a used one: a hollow wok, the hob's knobs and its hose from the gas bottle, grease up
// the wall, the chopping block and cleaver, a rice urn and greens on the floor. Set round the 'cookcorner' model
// (tools-project/blender/home-props.py), in that piece's frame: back to -Z, floor at y 0. Inferred from period flats.
import * as T from 'three'
import { canvasMap } from '../../materials/canvas-map'
import { fine } from '../../materials/fine'
import { random } from '../../../engine/objects'

type V = [number, number, number]

const made = new Map<string, T.MeshStandardMaterial>()
function skin(color: string, roughness = .6, metalness = 0, map?: T.Texture) {
  const key = [color, roughness, metalness, map?.uuid].join()
  let found = made.get(key)
  if (!found) made.set(key, found = new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide, map: map ?? null }))
  return found
}

function add(to: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: V = [0, 0, 0], turn: V = [0, 0, 0]) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  to.add(mesh)
  return mesh
}
const lathe = (profile: [number, number][], sides = 36) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
const tube = (points: V[], radius: number) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 14, radius, 8)

let grease: T.MeshBasicMaterial | undefined, endGrain: T.Texture | undefined

// Years of frying: a brown bloom rising from the hob, runs below the tile and freckles of spat oil.
function splashed() {
  return grease ??= // Multiplied over what is behind, so it darkens with the room's light and never shines.
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(512, 512, c => {
      const r = random(311)
      c.fillStyle = '#fff'
      c.fillRect(0, 0, 512, 512)
      const bloom = c.createRadialGradient(256, 370, 20, 256, 340, 250)
      bloom.addColorStop(0, 'rgba(70,40,10,.85)')
      bloom.addColorStop(.55, 'rgba(100,62,18,.55)')
      bloom.addColorStop(1, 'rgba(90,60,24,0)')
      c.fillStyle = bloom
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 2200; i++) {
        const a = r() * Math.PI * 2, far = r() ** 1.4 * 220
        c.fillStyle = `rgba(${52 + r() * 50},${30 + r() * 30},8,${.22 + r() * .4})`
        c.beginPath()
        c.arc(256 + Math.cos(a) * far, 370 + Math.sin(a) * far * .9 - r() * 40, .6 + r() ** 3 * 4, 0, 7)
        c.fill()
      }
      for (let i = 0; i < 14; i++) {
        const x = 110 + r() * 290, y = 190 + r() * 200
        const run = c.createLinearGradient(0, y, 0, y + 30 + r() * 90)
        run.addColorStop(0, 'rgba(74,42,8,.7)')
        run.addColorStop(1, 'rgba(74,44,12,0)')
        c.fillStyle = run
        c.fillRect(x, y, 1.5 + r() * 3, 120)
      }
    }) })
}

// The end grain of a chopping block: rings, the pale hollow where the cleaver falls, and its cuts.
function block() {
  return endGrain ??= canvasMap(256, 256, c => {
    const r = random(97)
    c.fillStyle = '#9a7248'
    c.fillRect(0, 0, 256, 256)
    for (let i = 4; i < 128; i += 5 + r() * 5) {
      c.strokeStyle = `rgba(72,44,20,${.25 + r() * .4})`
      c.lineWidth = 1 + r() * 2
      c.beginPath()
      c.ellipse(122, 132, i, i * .96, .3, 0, 7)
      c.stroke()
    }
    const worn = c.createRadialGradient(132, 126, 4, 132, 126, 74)
    worn.addColorStop(0, 'rgba(214,190,150,.6)')
    worn.addColorStop(1, 'rgba(214,190,150,0)')
    c.fillStyle = worn
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 170; i++) {
      const x = 58 + r() * 140, y = 60 + r() * 130, l = 8 + r() * 34
      c.strokeStyle = `rgba(52,30,14,${.2 + r() * .4})`
      c.lineWidth = .7
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + l, y + (r() - .5) * 7)
      c.stroke()
    }
  })
}

export function cookThings(g: T.Object3D) {
  // The wall behind the model, and the face of its tiles.
  const back = -.25, tiles = -.2255, rand = random(53)
  const iron = skin('#38342f', .34, .6, fine('china')), rust = skin('#5a3018', .8, .2), steel = skin('#b9bab4', .3, .8, fine('china'))
  const black = skin('#141310', .5), rubber = skin('#b06a2c', .7, 0, fine('rubber')), enamel = skin('#d9d5c4', .3, 0, fine('china'))
  const bamboo = skin('#b7945a', .6, 0, fine('tape')), wood = skin('#6e4828', .65, 0, fine('tape'))

  // The wok's bowl and its two ears over the model's flat pan, with a rusted rim.
  add(g, lathe([[0, .958], [.07, .961], [.125, .972], [.158, .988], [.176, 1.001]]), iron, [-.12, 0, .03])
  add(g, new T.TorusGeometry(.176, .0042, 8, 44), rust, [-.12, 1.001, .03], [Math.PI / 2, 0, 0])
  for (const s of [-1, 1]) add(g, new T.TorusGeometry(.027, .0065, 8, 16, Math.PI), iron, [-.12, .996, .03 + s * .178], [s * 1.3, 0, 0])

  // Burner knobs on the hob's front, each with its grip.
  for (const x of [-.15, .09]) {
    add(g, new T.CylinderGeometry(.02, .023, .022, 16), black, [x, .85, .201], [Math.PI / 2, 0, 0])
    add(g, new T.BoxGeometry(.008, .036, .012), steel, [x, .85, .214], [0, 0, x * 4])
  }
  // Regulator on the bottle's neck, and the orange hose looping up behind the shelf to the hob.
  add(g, new T.CylinderGeometry(.043, .043, .04, 20), steel, [-.14, .775, -.02])
  add(g, new T.CylinderGeometry(.012, .012, .012, 10), skin('#8d2a1e', .4), [-.14, .8, -.02])
  add(g, tube([[-.1, .775, -.02], [.01, .72, -.11], [.03, .57, -.16], [.14, .67, -.17], [.2, .79, -.14], [.2, .845, -.1]], .0085), rubber)
  for (const at of [[-.095, .775, -.02], [.2, .835, -.11]] as V[]) add(g, new T.CylinderGeometry(.012, .012, .014, 12), steel, at, [0, 0, at[0] < 0 ? Math.PI / 2 : 0])

  // Grease on the tile and the wall round it.
  add(g, new T.PlaneGeometry(.98, .98), splashed(), [-.03, 1.13, tiles])

  // A chopping block hung by its rope loop, and the cleaver in a wire holder.
  const hung = -.56
  add(g, new T.CylinderGeometry(.165, .165, .052, 36), skin('#c9b08a', .75, 0, block()), [hung, 1.08, back + .032], [Math.PI / 2, 0, 0])
  add(g, new T.TorusGeometry(.166, .008, 8, 44), wood, [hung, 1.08, back + .046])
  add(g, tube([[hung - .05, 1.23, back + .045], [hung, 1.31, back + .015], [hung + .05, 1.23, back + .045]], .0045), bamboo)
  add(g, new T.CylinderGeometry(.006, .006, .04, 8), rust, [hung, 1.31, back + .016], [Math.PI / 2, 0, 0])
  const blade = new T.Shape([[-.1, 0], [.09, 0], [.1, .09], [-.1, .098]].map(([x, y]) => new T.Vector2(x, y)))
  const hole = new T.Path()
  hole.absarc(.072, .07, .007, 0, Math.PI * 2, false)
  blade.holes.push(hole)
  add(g, new T.ExtrudeGeometry(blade, { depth: .004, bevelEnabled: true, bevelSize: .001, bevelThickness: .001 }), steel, [hung - .3, 1.05, back + .024])
  add(g, new T.CylinderGeometry(.014, .017, .11, 12), wood, [hung - .455, 1.085, back + .027], [0, 0, Math.PI / 2])
  add(g, new T.TorusGeometry(.019, .003, 6, 16), steel, [hung - .4, 1.085, back + .027], [0, Math.PI / 2, 0])
  add(g, new T.BoxGeometry(.24, .02, .02), wood, [hung - .3, 1.045, back + .02])

  // The rice urn: a brown glazed jar under a plank lid, its scoop on top.
  const urn = -.6, deep = .02
  add(g, lathe([[0, .001], [.1, .002], [.118, .03], [.15, .13], [.156, .23], [.14, .32], [.108, .365], [.116, .385], [.102, .392]]),
    skin('#4a2a14', .22, .1, fine('china')), [urn, 0, deep])
  for (const y of [.1, .29]) add(g, new T.TorusGeometry(y < .2 ? .143 : .15, .004, 6, 40), skin('#2a170b', .3), [urn, y, deep], [Math.PI / 2, 0, 0])
  add(g, new T.CylinderGeometry(.126, .126, .022, 30), wood, [urn, .401, deep])
  add(g, new T.BoxGeometry(.17, .024, .034), wood, [urn, .424, deep], [0, .5, 0])
  add(g, new T.SphereGeometry(.043, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), enamel, [urn + .05, .455, deep - .05])

  // Greens in a shallow bamboo basket on the floor.
  const x = -.93, z = .04
  add(g, lathe([[0, .012], [.13, .014], [.17, .075]], 28), bamboo, [x, 0, z])
  for (let k = 0; k < 3; k++) add(g, new T.TorusGeometry(.14 + k * .015, .0045, 6, 32), bamboo, [x, .03 + k * .022, z], [Math.PI / 2, 0, 0])
  const leaf = new T.SphereGeometry(1, 10, 6)
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI, cx = x + (rand() - .5) * .14, cz = z + (rand() - .5) * .14, y = .035 + i * .004
    const dx = Math.cos(a), dz = Math.sin(a)
    add(g, tube([[cx - dx * .08, y, cz - dz * .08], [cx, y + .006, cz], [cx + dx * .04, y + .01, cz + dz * .04]], .006), skin('#c5cc9a', .7), [0, 0, 0])
    const blade = add(g, leaf, skin(i % 3 ? '#4f6b2c' : '#6b8438', .75, 0, fine('leaf')), [cx + dx * .075, y + .014, cz + dz * .075], [(rand() - .5) * .5, -a, (rand() - .5) * .4])
    blade.scale.set(.052, .005, .03)
  }

  // Peanut oil in its tin and a bottle of soy sauce, between the urn and the stove's leg.
  add(g, new T.BoxGeometry(.11, .2, .09), skin('#b08a2a', .35, .6, fine('china')), [-.41, .1, -.13], [0, .12, 0])
  add(g, new T.BoxGeometry(.112, .07, .092), skin('#8d2a1e', .45, .4), [-.41, .11, -.13], [0, .12, 0])
  add(g, new T.CylinderGeometry(.014, .014, .022, 12), steel, [-.435, .21, -.13])
  add(g, lathe([[0, .001], [.033, .002], [.035, .15], [.014, .2], [.012, .25], [.015, .256]], 20), skin('#1d0f08', .14, .2), [-.4, 0, .02])
  add(g, new T.CylinderGeometry(.0355, .0355, .07, 20, 1, true), skin('#c4b48c', .8, 0, fine('paper')), [-.4, .09, .02])
  add(g, new T.CylinderGeometry(.015, .015, .018, 12), skin('#8d2a1e', .4), [-.4, .262, .02])
}
