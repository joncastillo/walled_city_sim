import * as T from 'three'
import type { Clothes, Person, PersonName } from '../people'
import { dressFor } from '../people/market-wear'
import { greyHair, wornMaterial } from './cloth'

// Tells apart figures that share a head: height, build, the size of the head, the tone of skin and hair, spectacles,
// and the wear on their clothes. Each comes from the figure's seed, so a street looks the same on every visit.
const chance = (seed: number, step: number) => { const v = Math.sin(seed * 91.7 + step * 47.3) * 24634.6345; return v - Math.floor(v) }
const pick = <V>(list: V[], seed: number, step: number) => list[Math.floor(chance(seed, step) * list.length)]

const tans: [number, number, number][] = [[1, 1, 1], [.9, .84, .8], [1.1, 1.08, 1.06], [.82, .74, .68], [.96, .88, .78]]
const black: [number, number, number][] = [[1, 1, 1], [.55, .55, .58], [1.5, 1.2, 1], [.8, .8, .8]]
// The cast's hair pictures are dark, so grey is a large multiple of them.
const grey: [number, number, number][] = [[3.2, 3.3, 3.5], [5, 5.1, 5.3], [2, 2, 2.1]]
const women = new Set<PersonName>(['mum', 'patient', 'nurse'])
const old = (who: PersonName, seed: number) => who !== 'boy' && (who === 'elder' || chance(seed, 4) < .22)

/** The colours to hand to person() with the figure's clothes. */
export function lookFor(who: PersonName, seed: number): Pick<Clothes, 'skin' | 'hair'> {
  return { skin: pick(tans, seed, 1), hair: pick(old(who, seed) ? grey : black, seed, 2) }
}

/** Height and breadth as a model scale. */
export function buildFor(who: PersonName, seed: number): [number, number, number] {
  const height = who === 'boy' ? .96 + chance(seed, 5) * .08 : women.has(who) ? .93 + chance(seed, 5) * .065 : .94 + chance(seed, 5) * .11
  const broad = .92 + chance(seed, 6) * chance(seed, 6) * .2
  return [height * broad, height, height * (.95 + (broad - .95) * 1.5)]
}

// Put these on while the figure still stands straight, before any pose.
export function accessorise(body: Person, who: PersonName, seed: number, hasWatch = false) {
  const { bones } = body
  bones.head.scale.set(.955 + chance(seed, 7) * .085, .97 + chance(seed, 8) * .06, 1)
  // The women's heads are built otherwise and the frames would not sit on their eyes.
  const man = who !== 'boy' && !women.has(who), eyes = man ? eyesOf(body) : null
  if (eyes && chance(seed, 9) < (who === 'elder' ? .6 : .24)) spectacles(body, seed, eyes)
  if (eyes && old(who, seed)) {
    body.model.traverse(part => {
      if (part instanceof T.Mesh && part.name.endsWith('Head')) greyHair(part.material as T.MeshStandardMaterial, (eyes.min.y + eyes.max.y) / 2, .45 + chance(seed, 13) * .5)
    })
  }
  if (who === 'porter' && chance(seed, 10) < .35) dressFor(body, ['towel'], seed)
  if (!hasWatch && who !== 'boy' && chance(seed, 11) < .4) dressFor(body, ['watch'], seed)
}

// Where the figure's own eyes are, in the model's space, while it stands straight.
function eyesOf(body: Person) {
  const { model } = body
  model.updateMatrixWorld(true)
  const eyes = new T.Box3(), p = new T.Vector3()
  model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Eyes')) return
    part.skeleton.update()
    for (let i = 0; i < part.geometry.attributes.position.count; i++) eyes.expandByPoint(model.worldToLocal(part.localToWorld(part.getVertexPosition(i, p))))
  })
  return eyes.isEmpty() ? null : eyes
}

// Heavy frames of the time.
function spectacles(body: Person, seed: number, eyes: T.Box3) {
  const { model, bones } = body
  const frames = new T.Group(), y = (eyes.min.y + eyes.max.y) / 2, z = eyes.min.z - .014
  const half = Math.max(.028, (eyes.max.x - eyes.min.x) / 2 - .012)
  const rim = new T.MeshStandardMaterial({ color: pick(['#1b1613', '#3a2618', '#6d6a63'], seed, 12), roughness: .3, metalness: .4 })
  const bar = (from: [number, number, number], to: [number, number, number]) => {
    const curve = new T.LineCurve3(new T.Vector3(...from), new T.Vector3(...to))
    frames.add(new T.Mesh(new T.TubeGeometry(curve, 1, .0016, 5), rim))
  }
  for (const s of [-1, 1]) {
    const ring = new T.Mesh(new T.TorusGeometry(.022, .0019, 5, 20).scale(1.12, .82, 1), rim)
    ring.position.set(s * half, y, z)
    frames.add(ring)
    bar([s * (half + .024), y + .004, z], [s * .074, y + .006, z + .035])
    bar([s * .074, y + .006, z + .035], [s * .077, y - .004, z + .095])
  }
  bar([-half + .022, y + .007, z], [half - .022, y + .007, z])
  model.add(frames)
  frames.updateMatrixWorld(true)
  bones.head.attach(frames)
}

// Creases, sweat and dirt on whatever the figure wears. Call once, after the last garment is put on.
export function weather(body: Person, seed: number) {
  body.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !/(Top|Bottom|jacket|skirt)$/.test(part.name)) return
    const material = part.material as T.MeshStandardMaterial
    if (Array.isArray(part.material) || material.userData.worn) return
    material.userData.worn = true
    // The garment's program says whether it paints skin (people/work-clothes.ts and sleeves.ts).
    const key = material.customProgramCacheKey()
    wornMaterial(material, seed, key.startsWith('rolled-sleeves') ? 'rolled' : key.startsWith('butcher-') ? 'skin' : 'none')
  })
}
