import { T, box, rod, wire, plaster, canvasMap, random, place } from './kit'

// What hangs round the dark pier of the P28 corner, after public/references/study-1.jpg: the post at the stair
// corner, the slats and the lashed roll under the overhang. The pipe, board and plinth are in redsign-fittings.ts.
// The placed shop is at half width, so round things hang in holders twice as wide.

const round = (g: T.Object3D, x: number, y = 0, z = 0) => {
  const holder = place(g, new T.Group(), x, y, z)
  holder.scale.x = 2
  return holder
}

// A flat ragged piece of anything, a little thick, lying in the x-y plane with its front towards +z.
function ragged(points: [number, number][], depth: number, material: T.Material) {
  const geometry = new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(...p))), { depth, bevelEnabled: false })
  return new T.Mesh(geometry, material)
}

// What the pole carries near its top and what it has knocked off the step at its foot.
function poleEnds(g: T.Object3D) {
  const p = round(g, .16, 0, .005), steel = new T.MeshStandardMaterial({ color: '#1d2124', roughness: .38, metalness: .7 })
  const r = random(2871)
  for (let i = 0; i < 14; i++) box(p, [(r() - .5) * .2, .004, .1 + r() * .06], [.008 + r() * .02, .006, .006 + r() * .014], '#8a8272').rotation.y = r() * 3
  // A porcelain insulator on a bracket, catching what light there is.
  const porcelain = new T.MeshStandardMaterial({ color: '#d8d8cc', roughness: .2, emissive: '#6a747a', emissiveIntensity: .35 })
  box(p, [-.04, 2.46, .05], [.05, .008, .012], steel)
  rod(p, [-.06, 2.462, .05], [-.06, 2.5, .05], .017, porcelain, 12)
  rod(p, [-.06, 2.475, .05], [-.06, 2.483, .05], .023, porcelain, 12)
}

// The pier's lane side: a broken edge of render, the post at the stair corner and what hangs on it.
function corner(g: T.Object3D) {
  const pale = plaster('#4c4740', 2862, 1.6)
  // Old black paint on the post, split along the grain and rubbed through to the wood.
  const grain = canvasMap(128, 512, c => {
    const q = random(2864)
    c.fillStyle = '#15110e'
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? '#020101a0' : '#5a463060'
      c.fillRect(q() * 128, q() * 512, 1 + q() * 3, 8 + q() ** 2 * 120)
    }
  })
  // The extruded face takes its UVs from its own metres.
  grain.repeat.set(6, .75)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  const timber = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 2.5, roughness: .8 })
  const iron = new T.MeshStandardMaterial({ color: '#7a7a70', roughness: .4, metalness: .7 })
  // The lip where the render has come away: a thin wavy line of its pale backing.
  const r = random(2863), left: [number, number][] = [], right: [number, number][] = []
  for (let i = 0; i <= 14; i++) {
    const y = .95 + i * .045, x = -.73 + Math.sin(i * .9) * .025 + (r() - .5) * .03
    left.push([x, y])
    right.unshift([x + .008 + r() * .022 * Math.sin(i / 14 * 3.14), y])
  }
  place(g, ragged([...left, ...right], .006, pale), 0, 0, -.013)
  // The black post at the corner, its foot split away.
  place(g, ragged([[-.08, 2.68], [-.08, 1.56], [-.055, 1.42], [-.02, 1.52], [.01, 1.38], [.045, 1.5], [.08, 1.45], [.08, 2.68]], .05, timber), -.87, 0, -.012)
  wire(g, [[-.89, 1.47, .012], [-.9, 1.3, .012], [-.88, 1.14, -.004]], .012, '#0c0b0a')
  box(g, [-.85, 2.02, .042], [.012, .07, .006], '#d8d6ca')
  // A wire loop on a nail.
  const loop = new T.Mesh(new T.TorusGeometry(.026, .0035, 6, 18), iron)
  place(round(g, -.7), loop, 0, 2.28, .008)
  rod(g, [-.7, 2.305, -.03], [-.7, 2.305, .012], .005, iron, 6)
}

// Cold light off the slats lodged under the black overhang.
function overhead(g: T.Object3D) {
  const slat = new T.MeshStandardMaterial({ color: '#8796a2', roughness: .4, metalness: .55, emissive: '#2c4054', emissiveIntensity: .5 })
  const dark = new T.MeshStandardMaterial({ color: '#14110e', roughness: .7 })
  for (const [x, y, long, tilt] of [[-.2, 2.31, .6, -.09], [-.22, 2.215, .56, -.12], [-.31, 2.13, .4, -.08], [-.44, 2.06, .2, -.04]]) {
    const bar = place(g, new T.Group(), x, y, .012)
    bar.rotation.z = tilt
    box(bar, [0, 0, 0], [long, .03, .02], slat)
    box(bar, [0, -.026, -.006], [long * .94, .016, .012], dark)
    for (const end of [-long * .42, long * .42]) box(bar, [end, 0, .013], [.012, .042, .006], dark)
  }
  // A roll of sacking and old tarpaulin lashed along the head of the shop front, lit from below.
  const cloth = canvasMap(512, 128, c => {
    const r = random(2865)
    c.fillStyle = '#5a5044'
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#2a241c90', '#8a7c6448', '#17130e70'][i % 3]
      c.fillRect(r() * 512, r() * 128, 4 + r() * 50, 1 + r() * 7)
    }
    c.fillStyle = '#c0b49c22'
    for (let x = 0; x < 512; x += 5) c.fillRect(x, 0, 1, 128)
  })
  const wrap = new T.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 2, roughness: .85 })
  const path = new T.CatmullRomCurve3([[.95, 2.33, .42], [1.6, 2.21, .43], [2.3, 2.14, .42], [3.0, 2.02, .4]].map(p => new T.Vector3(...p as [number, number, number])))
  const geometry = new T.TubeGeometry(path, 80, .068, 14), at = geometry.attributes.position, centre = new T.Vector3()
  for (let i = 0; i <= 80; i++) {
    path.getPointAt(i / 80, centre)
    for (let k = 0; k <= 14; k++) {
      const n = i * 15 + k, swell = 1 + .13 * Math.sin(i * .7) + .08 * Math.sin(i * 1.9 + k % 14 * 1.3)
      at.setXYZ(n, centre.x + (at.getX(n) - centre.x) * swell, centre.y + (at.getY(n) - centre.y) * swell, centre.z + (at.getZ(n) - centre.z) * swell)
    }
  }
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, wrap))
  for (const t of [.02, .24, .49, .74, .98]) {
    const tie = new T.Mesh(new T.TorusGeometry(.078, .005, 5, 20), dark)
    path.getPointAt(t, tie.position)
    tie.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(t))
    g.add(tie)
    // Up to the black pipe that runs over it.
    const { x, y, z } = tie.position
    wire(g, [[x, y + .075, z], [x, 2.62 - (x + .9) * .0935, .42 + (x + .9) * .0078]], .004, '#14120f')
  }
}

export function pierFittings(g: T.Object3D) {
  poleEnds(g)
  corner(g)
  overhead(g)
}
