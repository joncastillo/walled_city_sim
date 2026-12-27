// The walls of the 8/F attic: pale blue distemper brushed straight on the block work, newspaper pasted up where the
// sleepers lie against it, and mould in the unaired corners. Inferred: no photograph shows the loft.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { painted } from '../../../../materials/scans'
import { canvasMap } from '../../../../materials/canvas-map'
import pageA from './art/newspaper-a-8f.webp'
import pageB from './art/newspaper-b-8f.webp'
import { atticBox } from './attic-finish'
import { floorPlan } from './layout'
import { picture, wallSheet, worn, type Picture } from './worn-paint'

const e = .004

// Pages of a Chinese daily pasted up as wallpaper, each a little askew over the last, gone brown and cockled.
// 'spots' are [along the wall from 'start' (its north end, or its east end on the south wall), up from the floor,
// which page, tilt].
function newspapers(g: T.Object3D, face: 'e' | 's', at: number, y: number, start: number, spots: [number, number, number, number][]) {
  const pages = [pageA, pageB].map(url => painted(url)), tones = ['#ffffff', '#e6dcc6', '#d8cbb0']
  const finishes = pages.flatMap(map => tones.map(color => new T.MeshStandardMaterial({ map, color, roughness: .92, side: T.DoubleSide,
    emissive: color, emissiveMap: map, emissiveIntensity: .06 })))
  const r = random(58)
  for (const [i, [along, up, page, tilt]] of spots.entries()) {
    const geo = new T.PlaneGeometry(.4, .552, 10, 12), p = geo.attributes.position
    const curl = r() < .5 ? -1 : 1
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / .2, v = p.getY(k) / .276
      p.setZ(k, Math.sin(u * 7 + v * 5 + i) * .0009 + Math.max(0, u * curl - .55) * Math.max(0, v - .6) * .09)
    }
    geo.computeVertexNormals()
    const sheet = new T.Mesh(geo, finishes[page * 3 + i % 3])
    const out = .006 + i * .0006
    if (face === 'e') sheet.position.set(at - out, y + up, start + along)
    else sheet.position.set(start - along, y + up, at - out)
    sheet.rotation.set(0, face === 'e' ? -Math.PI / 2 : Math.PI, tilt)
    g.add(sheet)
  }
}

type Wall = { wide: number, seed: number,
  // Windows as [from, to, low, high] along the picture.
  holes?: [number, number, number, number][] }

function wallPaint({ wide, seed, holes = [] }: Wall) {
  return picture(wide, 2.52, seed, b => {
    const { r } = b
    b.rect(0, 0, wide, 2.52, '#8fa4a0', .52, .93)
    for (let i = 0; i < wide * 80; i++) b.soft(r() * wide, r() * 2.52, .1 + r() * .55, .1 + r() * .45, r() < .55 ? '70,90,86' : '196,208,196', .09 + r() * .15)
    for (let i = 0; i < wide * 110; i++) b.rect(r() * wide, r() * 2.4, .008 + r() * .03, .07 + r() * .25, r() < .5 ? 'rgba(214,224,212,.09)' : 'rgba(56,70,64,.07)')
    // The mortar joints of the hollow blocks stand through the thin coat.
    for (let y = .19, row = 0; y < 2.5; y += .19, row++) {
      b.rect(0, y, wide, .007, 'rgba(70,74,66,.16)', .6, .95)
      for (let x = (row % 2) * .2 + .05; x < wide; x += .4) b.rect(x, y - .19, .007, .19, 'rgba(70,74,66,.13)', .59, .95)
    }
    // Where the coat has let go: cream lime under it, then raw grey render.
    for (let i = 0; i < wide * 2.2; i++) {
      const x = r() * wide, y = r() < .45 ? r() * .5 : .4 + r() * 2.05, size = .07 + r() * .19
      for (let k = 0; k < 34; k++) b.flake(x + (r() - .5) * size * 1.5, y + (r() - .5) * size, size * (.1 + r() * .26), k % 3 ? '#c4bda2' : '#b0a88e', .4, .95)
      for (let k = 0; k < 14; k++) b.flake(x + (r() - .5) * size * .8, y + (r() - .5) * size * .5, size * (.07 + r() * .2), ['#7c776b', '#8d877a', '#676258'][k % 3], .16, .97)
    }
    for (const [from, to, low] of holes) {
      for (let i = 0; i < 24; i++) b.run(from + r() * (to - from), low, .2 + r() * .7, .004 + r() * .02, '74,66,40', .25 + r() * .35)
      b.crack(from, low, .4, -2.2, 'rgba(36,32,24,.75)')
      b.crack(to, 2.1, .35, .8, 'rgba(36,32,24,.65)')
    }
    // Smoke and cooking steam from below gather under the lid of the loft.
    for (let i = 0; i < 20; i++) b.rect(0, 2.52 - (i + 1) * .025, wide, .027, `rgba(78,58,26,${.26 * (1 - i / 20) ** 1.5})`)
    // Mould in the corners and along the foot.
    for (const x of [0, wide]) {
      b.soft(x, 1.26, .4, 3.2, '18,18,10', .5)
      for (let i = 0; i < 420; i++) b.flake(x + (x ? -1 : 1) * r() * r() * .26, r() * r() * (r() < .7 ? .8 : 2.5), .003 + r() * r() * .02, `rgba(30,34,24,${.3 + r() * .5})`)
    }
    for (let i = 0; i < wide * 36; i++) b.soft(r() * wide, 0, .1 + r() * .3, .08 + r() * r() * .6, '30,26,14', .34)
    for (let i = 0; i < wide * 9; i++) b.soft(r() * wide, .3 + r() * .7, .08 + r() * .24, .06 + r() * .18, '56,42,26', .22)
    for (let i = 0; i < wide * 50; i++) b.rect(r() * wide, .05 + r() * 1.3, .015 + r() * .08, .0025, `rgba(${r() < .6 ? '26,22,16' : '204,206,190'},${.25 + r() * .4})`)
    for (let i = 0; i < wide * 2; i++) b.crack(r() * wide, 2.52, .3 + r() * 1, -Math.PI / 2 + (r() - .5), 'rgba(40,36,26,.6)')
    for (let i = 0; i < wide * 7; i++) {
      const x = r() * wide, y = .8 + r() * 1.4
      b.flake(x, y, .008, '#241c14', .1, .6)
      b.run(x - .002, y, .03 + r() * .1, .004, '96,52,26', .5)
    }
    b.grain(Math.round(wide * 9000), .2, .1)
  })
}

export function atticWalls(parent: T.Object3D) {
  const a = atticBox(), { y, tall } = a, wide = a.east - a.west, deep = a.south - a.north
  const g = new T.Group()
  const sheet = (p: Picture) => worn(p, .08)

  // East, the stair wall: newspaper pasted the length of the bed.
  const east = wallPaint({ wide: deep, seed: 8201 })
  wallSheet(g, 'e', a.east - e, a.north, a.south, y, tall, sheet(east), east)
  newspapers(g, 'e', a.east - e, y, a.north, [[.34, .42, 0, .03], [.73, .4, 1, -.02], [1.11, .44, 0, .015], [1.5, .39, 1, -.035],
    [.52, .92, 1, -.02], [.91, .95, 0, .04], [1.31, .9, 1, .01]])

  // North: the window on the light well, rain under it, and a line beside it with a face towel to dry.
  const win = floorPlan(8).find(p => p.name === 'Attic')!.room.windows[0]
  const north = wallPaint({ wide, seed: 8202, holes: [[win.from, win.to, win.sill, win.head]] })
  wallSheet(g, 'n', a.north + e, a.west, a.east, y, tall, sheet(north), north, [[a.west + win.from, a.west + win.to, win.sill, win.head]])
  {
    const z = a.north + .05, iron = new T.MeshStandardMaterial({ color: '#48423a', roughness: .6, metalness: .6 })
    for (const x of [a.west + 1.94, a.west + 2.24]) rod(g, [x, y + 2.3, a.north], [x, y + 2.3, z], .005, iron, 6)
    rod(g, [a.west + 1.94, y + 2.3, z], [a.west + 2.24, y + 2.3, z], .0025, iron, 5)
    const towel = canvasMap(128, 256, c => {
      const r = random(14)
      c.fillStyle = '#c9c6b6'; c.fillRect(0, 0, 128, 256)
      for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(90,82,64,.16)' : 'rgba(255,252,240,.3)'; c.fillRect(r() * 128, r() * 256, 2, 2) }
      for (const at of [22, 222]) { c.fillStyle = '#a8443a'; c.fillRect(0, at, 128, 7); c.fillRect(0, at + 12, 128, 3) }
    })
    const geo = new T.PlaneGeometry(.2, .42, 14, 16), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const down = .5 - p.getY(i) / .42
      p.setXYZ(i, p.getX(i) * (1 - .12 * Math.sin(down * 3)), p.getY(i) - .21, Math.sin(p.getX(i) * 68 + down * 2) * .012 * down)
    }
    geo.computeVertexNormals()
    const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map: towel, roughness: 1, side: T.DoubleSide }))
    cloth.position.set(a.west + 2.09, y + 2.3, z + .004)
    g.add(cloth)
  }

  // South: the blind wall the clothes hang on, with a few pages left from an older papering high up.
  const south = wallPaint({ wide, seed: 8203 })
  wallSheet(g, 's', a.south - e, a.west, a.east, y, tall, sheet(south), south)
  {
    // A travelling bag on its hook and a coil of spare cord beside the clothes rail.
    const z = a.south - .075, x = a.east - .95, iron = new T.MeshStandardMaterial({ color: '#48423a', roughness: .6, metalness: .6 })
    const canvas = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
      const r = random(77)
      c.fillStyle = '#5c6248'; c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(30,34,22,.3)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(${r() < .5 ? '28,22,14' : '150,146,116'},.2)`; c.beginPath(); c.arc(r() * 128, r() * 128, 3 + r() * 16, 0, 7); c.fill() }
    }) })
    const geo = new T.SphereGeometry(.15, 28, 20), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), w = p.getZ(i), slump = 1 + .25 * Math.max(0, -v / .15) - .4 * Math.max(0, v / .15)
      p.setXYZ(i, u * 1.15 * slump, v * .8, w * .42 * slump + Math.sin(u * 41 + v * 23) * .006)
    }
    geo.computeVertexNormals()
    const bag = new T.Mesh(geo, canvas)
    bag.position.set(x, y + 1.42, z)
    g.add(bag)
    wire(g, [[x - .08, y + 1.51, z], [x - .04, y + 1.62, z + .02], [x, y + 1.68, a.south - .03], [x + .04, y + 1.62, z + .02], [x + .08, y + 1.51, z]], .007, '#3a2c1c')
    rod(g, [x, y + 1.68, a.south], [x, y + 1.685, a.south - .045], .006, iron, 8)
    // The flap with its two straps and buckles, and the zip along the front pocket.
    const leather = new T.MeshStandardMaterial({ color: '#4a3220', roughness: .7 })
    box(g, [x, y + 1.475, z - .056], [.2, .06, .012], canvas)
    for (const s of [-.05, .05]) {
      box(g, [x + s, y + 1.45, z - .068], [.018, .095, .006], leather)
      box(g, [x + s, y + 1.415, z - .073], [.026, .02, .004], iron)
    }
    box(g, [x, y + 1.37, z - .07], [.17, .006, .006], iron)
    const cord = new T.MeshStandardMaterial({ color: '#9a8560', roughness: .95 }), cx = a.east - .34
    for (let i = 0; i < 6; i++) {
      const loop = new T.Mesh(new T.TorusGeometry(.085 + (i % 3) * .006, .0055, 6, 30), cord)
      loop.position.set(cx + Math.sin(i * 2.1) * .007, y + 1.36 - i * .003, a.south - .016 - i * .004)
      loop.scale.y = 1.25
      g.add(loop)
    }
    rod(g, [cx, y + 1.465, a.south], [cx, y + 1.47, a.south - .045], .006, iron, 8)
  }
  newspapers(g, 's', a.south - e, y, a.east, [[.3, 2.0, 1, .02], [.69, 2.03, 0, -.03]])

  // West: the outer wall beside the ladder, wettest of the four.
  const west = wallPaint({ wide: deep, seed: 8204 })
  wallSheet(g, 'w', a.west + e, a.north, a.south, y, tall, sheet(west), west)
  {
    // A rope rail to hold by when climbing out of the hole, on two iron eyes.
    const x = a.west + .045, iron = new T.MeshStandardMaterial({ color: '#48423a', roughness: .6, metalness: .6 })
    const hemp = new T.MeshStandardMaterial({ color: '#8d7750', roughness: 1 })
    const from = a.north + .48, to = a.north + 1.66, h = y + .86
    for (const z of [from, to]) {
      rod(g, [a.west, h, z], [x, h, z], .007, iron, 8)
      const eye = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 18), iron)
      eye.position.set(x, h, z); eye.rotation.y = Math.PI / 2
      g.add(eye)
    }
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(x, h, from), new T.Vector3(x + .01, h - .09, (from + to) / 2), new T.Vector3(x, h, to))
    g.add(new T.Mesh(new T.TubeGeometry(curve, 40, .012, 8), hemp))
    for (const z of [from, to]) rod(g, [x, h - .15, z], [x, h - .012, z], .009, hemp, 6)
  }
  // Green-black bloom where the rain soaks through the outer wall.
  {
    const bloom = canvasMap(512, 256, c => {
      const r = random(83)
      for (let i = 0; i < 1500; i++) {
        const x = 256 + (r() - .5) * 420 * r(), v = 256 - r() * r() * 230, size = 1 + r() * r() * 11
        c.fillStyle = `rgba(${28 + r() * 26},${36 + r() * 28},${24 + r() * 14},${.12 + r() * .45})`
        c.beginPath(); c.arc(x, v, size, 0, 7); c.fill()
      }
    })
    const damp = new T.Mesh(new T.PlaneGeometry(1.3, .65), new T.MeshStandardMaterial({ map: bloom, transparent: true, depthWrite: false, roughness: .75 }))
    damp.position.set(a.west + e + .002, y + .325, a.north + 1.1); damp.rotation.y = Math.PI / 2
    g.add(damp)
  }

  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
