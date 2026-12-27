import * as T from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random, wire } from '../../../../../engine/objects'
import { docOf, tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { litterScrap } from './litter-scrap'
import { skySlot } from './lane-floor'

// The wet floor north of the No. 6 column, after the reference view moma96: cover slabs, a black puddle, a
// narrow channel, the muck along the east foot and loose litter. Everything is low enough to walk over.
type Rest = (x: number, z: number) => number

// Something soft and creased (paper, film, a full bag) standing on its own y = 0 at `at`.
export function crumpled(g: T.Object3D, at: [number, number, number], [w, d, h]: [number, number, number], color: string, seed: number) {
  const r = random(seed)
  const geo = mergeVertices(new T.IcosahedronGeometry(1, 6).deleteAttribute('normal').deleteAttribute('uv'))
  const p = geo.attributes.position, folds = Array.from({ length: 5 }, () => [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1, 3 + r() * 6, r() * 6])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const k = .72 + folds.reduce((sum, [a, b, c, f, o]) => sum + Math.abs(Math.sin((x * a + y * b + z * c) * f + o)), 0) / folds.length * .46
    p.setXYZ(i, x * k * w / 2, Math.max(-.12, y) * k * h * .86 + .12 * h, z * k * d / 2)
  }
  const flat = geo.toNonIndexed()
  flat.computeVertexNormals()
  const m = new T.Mesh(flat, new T.MeshStandardMaterial({ color, roughness: .55, envMap: skySlot(), envMapIntensity: .25 }))
  m.position.set(...at)
  g.add(m)
  return m
}

// Old cast concrete, wet: soft mottling, fine sand, a few pits and hairline cracks.
function concrete(seed: number, base: string, gloss: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 150; i++) {
      const x = r() * 512, y = r() * 512, R = 14 + r() * r() * 110, tone = i % 3 ? '8,9,8' : '128,122,104'
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, `rgba(${tone},${.07 + r() * .17})`); g.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = `rgba(${i % 4 ? '6,6,5' : '150,146,130'},${.1 + r() * .24})`
      c.fillRect(r() * 512, r() * 512, 1 + r() * 1.6, 1 + r() * 1.6)
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(5,5,4,${.35 + r() * .4})`
      c.beginPath(); c.ellipse(r() * 512, r() * 512, .8 + r() * r() * 4, .8 + r() * r() * 3, r() * 3, 0, 7); c.fill()
    }
    c.strokeStyle = 'rgba(4,4,3,.6)'
    for (let i = 0; i < 5; i++) {
      let x = r() * 512, y = r() * 512, turn = r() * 6.3
      c.lineWidth = .7 + r() * 1.3; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 14; k++) { turn += (r() - .5) * 1.1; x += Math.cos(turn) * 13; y += Math.sin(turn) * 13; c.lineTo(x, y) }
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.1, roughness: gloss, metalness: .06, envMap: skySlot(), envMapIntensity: .2 })
}

// Clear the loose litter already lying where a slab is laid, so that none of it comes up through the slab.
function clearUnder(shell: T.Group, footprints: T.Box3[]) {
  shell.updateMatrixWorld(true)
  const buried: T.Object3D[] = [], box = new T.Box3(), size = new T.Vector3()
  const visit = (o: T.Object3D) => {
    box.setFromObject(o).getSize(size)
    if (!footprints.some(f => f.intersectsBox(box))) return
    // A drift is many pieces: look at each. A single dropped thing is small.
    if (Math.max(size.x, size.z) < .4) buried.push(o)
    else for (const child of o.children) visit(child)
  }
  for (const part of shell.children) if (docOf(part) === 'lane-litter') visit(part)
  for (const piece of buried) piece.removeFromParent()
}

// A cast slab with chipped edges, level at height `top`, its skirt running 3 cm down into the paving.
function slab(g: T.Group, x: number, z: number, w: number, d: number, top: number, material: T.Material, seed: number) {
  const r = random(seed), shape = new T.Shape(), n = 9
  const sides: [number, number, number, number][] = [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]
  sides.forEach(([ax, az, bx, bz], s) => {
    for (let i = 0; i < n; i++) {
      const t = i / n, bite = i === 0 ? .012 + r() * .014 : r() < .12 ? .022 : r() * .006
      const px = (ax + (bx - ax) * t) * (w / 2) - Math.sign(ax + bx) * bite - (i ? 0 : ax * bite)
      const pz = (az + (bz - az) * t) * (d / 2) - Math.sign(az + bz) * bite - (i ? 0 : az * bite)
      if (s || i) shape.lineTo(px, -pz)
      else shape.moveTo(px, -pz)
    }
  })
  const geo = new T.ExtrudeGeometry(shape, { depth: .03, bevelEnabled: true, bevelSize: .006, bevelThickness: .005, bevelSegments: 2 })
  geo.rotateX(-Math.PI / 2).translate(x, top - .035, z)
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6)
  g.add(new T.Mesh(geo, material))
}

// A ragged sheet lying on the paving as built, `lift` above it.
function film(g: T.Object3D, rest: Rest, [x, z]: [number, number], [across, along]: [number, number], lift: number, material: T.Material, seed: number) {
  const r = random(seed), around = 36, rings = 4
  const edge = Array.from({ length: around }, (_, i) => .66 + .34 * r() + .2 * Math.sin(i * .7 + seed))
  const points: number[] = [x, rest(x, z) + lift, z], uv: number[] = [x * 2, z * 2], index: number[] = []
  for (let ring = 1; ring <= rings; ring++)
    for (let i = 0; i < around; i++) {
      const a = i / around * Math.PI * 2, far = ring / rings * edge[i]
      const px = x + Math.cos(a) * across * far, pz = z + Math.sin(a) * along * far
      points.push(px, rest(px, pz) + lift, pz); uv.push(px * 2, pz * 2)
    }
  for (let i = 0; i < around; i++) {
    const next = (i + 1) % around
    index.push(0, 1 + next, 1 + i)
    for (let ring = 0; ring < rings - 1; ring++) {
      const a = 1 + ring * around, b = a + around
      index.push(a + i, a + next, b + next, a + i, b + next, b + i)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, material))
}

export function alleySixFloor(g: T.Group, rest: Rest) {
  const group = (id: string) => { const part = new T.Group(); g.add(tag(part, id)); return part }
  const top = (x: number, z: number, w: number, d: number) => {
    let high = 0
    for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) high = Math.max(high, rest(x + u * w, z + v * d))
    return high
  }
  const slabs = group('lane-broken-slab')
  // The square cover nearest the walker, its raised front lip, and the next slab toward the edge of the view.
  // They lie on the upper tread, clear of the west pier and short of the step below.
  const cover = concrete(5, '#262a29', .34), coverTop = top(-.44, -8.55, .8, .6) + .014
  clearUnder(g, [
    new T.Box3(new T.Vector3(-.86, 0, -8.87), new T.Vector3(-.02, coverTop + .03, -8.18)),
    new T.Box3(new T.Vector3(-.84, 0, -8.17), new T.Vector3(.1, coverTop + .03, -7.9)),
  ])
  slab(slabs, -.44, -8.55, .8, .6, coverTop, cover, 11)
  slab(slabs, -.44, -8.219, .8, .05, coverTop + .007, concrete(7, '#1f2221', .46), 13)
  slab(slabs, -.2, -8.035, .56, .24, top(-.2, -8.035, .56, .24) + .008, concrete(9, '#3a3c38', .4), 17)
  // A flat broken board of concrete further on, one end resting on a chip.
  const broken = new T.Group()
  broken.position.set(-.6, rest(-.6, -12.62) + .032, -12.62)
  broken.rotation.set(.04, .5, .045)
  slab(broken, 0, 0, .56, .34, 0, concrete(15, '#484a44', .55), 19)
  slabs.add(broken)

  const water = new T.MeshStandardMaterial({ color: '#050606', roughness: .08, metalness: .2, envMap: skySlot(), envMapIntensity: .28 })
  const stain = new T.MeshStandardMaterial({ color: '#1a1b18', roughness: .3, metalness: .1, envMap: skySlot(), envMapIntensity: .12 })
  const muck = concrete(21, '#1d1b16', .42)
  const wet = group('lane-pavement')
  film(wet, rest, [.2, -9.18], [.34, .38], .004, stain, 3)
  film(wet, rest, [.22, -9.2], [.22, .27], .006, water, 4)
  for (const [x, z, across, along, seed] of [[1.27, -11.2, .2, .55, 31], [1.3, -12.4, .17, .7, 32], [1.26, -13.7, .2, .75, 33], [1.33, -15.0, .13, .6, 34]])
    film(wet, rest, [x, z], [across, along], .005 + (seed % 2) * .0025, muck, seed)

  // The channel: a black groove with a low ridge of cement beside it, wandering a little.
  const channel = group('lane-gutter')
  const lip = concrete(41, '#2e302c', .44)
  const line = (z: number) => .56 + .022 * Math.sin(z * 2.7) + .012 * Math.sin(z * 7.1)
  const run = Array.from({ length: 34 }, (_, i) => -8.15 - i * .13)
  for (const [offset, half, lift, material] of [[0, .024, .0035, water], [.052, .022, .008, lip]] as const) {
    const points: number[] = [], uv: number[] = [], index: number[] = []
    run.forEach((z, i) => {
      for (const s of [-1, 0, 1]) {
        const x = line(z) + offset + s * half
        points.push(x, rest(x, z) + (s ? .002 : lift), z); uv.push((s + 1) * .1, z * 2)
      }
      if (i) for (const k of [0, 1]) { const a = i * 3 + k - 3, b = i * 3 + k; index.push(a, a + 1, b, a + 1, b + 1, b) }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    channel.add(new T.Mesh(geo, material))
  }

  const litter = group('lane-litter'), r = random(96)
  // White-pink paper and a tissue wad at the near left, a torn scrap in the puddle.
  crumpled(litter, [-.69, rest(-.69, -8.03) + .003, -8.03], [.25, .2, .07], '#c9b9b6', 51)
  crumpled(litter, [-.78, coverTop + .001, -8.72], [.1, .09, .048], '#c6c4bc', 52)
  const paper = new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .6, side: T.DoubleSide })
  litterScrap(litter, 0, [.3, rest(.3, -9.05) + .009, -9.05], [.11, .08], paper).rotation.y = .8
  // Grit, broken bits and small scraps banked along the east wall.
  const grit = new T.IcosahedronGeometry(1, 0)
  const tones = ['#33302a', '#4b463b', '#1d1c19', '#6a665a'].map(color => new T.MeshStandardMaterial({ color, roughness: .5, flatShading: true }))
  for (let i = 0; i < 340; i++) {
    const z = -10.75 - r() * 5.2, x = 1.47 - r() ** 1.7 * .5, size = .005 + r() ** 3 * .026
    const bit = new T.Mesh(grit, tones[i % 4])
    bit.position.set(x, rest(x, z) + size * .25, z)
    bit.scale.set(size * (1 + r()), size * .55, size * (1 + r()))
    bit.rotation.set(r() * .5, r() * 6, r() * .5)
    litter.add(bit)
  }
  for (let i = 0; i < 26; i++) {
    const z = i < 14 ? -12.7 - r() * .7 : -10.8 - r() * 4.6, x = 1.14 + r() * .28
    // Every fifth piece a stub end, the rest torn paper.
    litterScrap(litter, i % 3 ? 3 + i * 5 : i * 2, [x, rest(x, z) + .008 + (i % 4) * .0007, z], [.03 + r() * .05, .02 + r() * .04], i % 3 ? '' : paper).rotation.y = r() * 6
  }
  // A black cable end lying across the drain.
  const cable = group('wires')
  wire(cable, ([[.34, -10.95], [.6, -10.82], [.9, -10.92], [1.18, -11.2], [1.46, -11.28]] as const).map(([x, z]) => [x, rest(x, z) + .013, z] as [number, number, number]), .009, '#0e0d0c')
}
