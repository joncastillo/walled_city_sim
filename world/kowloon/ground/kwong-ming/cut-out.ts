import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A porcelain cut-out (rewireable fuse) on a timber block, with the lead that feeds it and two tails to the drop.
// Built facing +x with its back on the wall at x = 0 and its middle at the origin. Sizes and wear are inferred.
export type CutOut = {
  // Where the two tails finish, from the middle of the block.
  to: XYZ
  // How far the supply lead climbs above the middle of the block.
  rise: number
  // A pulled carrier leaves the brass contacts and a strand of fuse wire showing.
  pulled?: boolean
  seed: number
}

function finishes() {
  const r = random(1958)
  // Old glaze: crazed, chipped at the edges, with dust and soot settled in streaks.
  const glaze = canvasMap(128, 128, c => {
    c.fillStyle = '#d3cfbf'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${r() < .5 ? '112,92,58' : '58,52,42'},${.05 + r() * .16})`
      c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 2 + r() * r() * 34)
    }
    c.strokeStyle = 'rgba(80,66,44,.42)'; c.lineWidth = .7
    for (let i = 0; i < 26; i++) {
      let x = r() * 128, y = r() * 128
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) c.lineTo(x += (r() - .5) * 22, y += (r() - .5) * 22)
      c.stroke()
    }
  })
  const timber = canvasMap(128, 128, c => {
    c.fillStyle = '#4b2f1c'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = r() < .6 ? `rgba(22,12,6,${.15 + r() * .35})` : `rgba(150,108,66,${.08 + r() * .2})`
      c.fillRect(r() * 128, r() * 128, .6 + r() * 1.6, 10 + r() * 90)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(150,140,118,${r() * .2})`; c.fillRect(r() * 128, r() * 128, 2 + r() * 7, 1 + r() * 3) }
  })
  // Damp off the block: brown runs that fade down the wall, ringed with soot where the box sits.
  const runs = canvasMap(128, 256, c => {
    for (let i = 0; i < 26; i++) {
      const x = 28 + r() * 70, long = 50 + r() * 190, run = c.createLinearGradient(0, 40, 0, 40 + long)
      run.addColorStop(0, `rgba(74,45,22,${.18 + r() * .3})`); run.addColorStop(1, 'rgba(74,45,22,0)')
      c.fillStyle = run; c.fillRect(x, 40, 1 + r() * 5, long)
    }
    const soot = c.createRadialGradient(64, 56, 10, 64, 56, 62)
    soot.addColorStop(0, 'rgba(24,19,13,.55)'); soot.addColorStop(1, 'rgba(24,19,13,0)')
    c.fillStyle = soot; c.fillRect(0, 0, 128, 128)
  })
  // Extruded faces are mapped in metres.
  for (const map of [glaze, timber]) map.repeat.set(7, 6)
  return {
    porcelain: new T.MeshStandardMaterial({ map: glaze, roughness: .22 }),
    timber: new T.MeshStandardMaterial({ map: timber, roughness: .62 }),
    brass: new T.MeshStandardMaterial({ color: '#8c6f37', roughness: .42, metalness: .75 }),
    iron: new T.MeshStandardMaterial({ color: '#4a3326', roughness: .72, metalness: .4 }),
    hollow: new T.MeshStandardMaterial({ color: '#15120e', roughness: .9 }),
    stain: new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: 1 }),
  }
}
let made: ReturnType<typeof finishes> | undefined

// A rounded block standing out from the wall between x = back and x = back + deep, with eased edges.
function slab(g: T.Object3D, back: number, deep: number, wide: number, tall: number, corner: number, material: T.Material, y = 0) {
  const bevel = Math.min(.004, deep / 4), w = wide / 2 - bevel, h = tall / 2 - bevel, c = Math.min(corner, w, h)
  const s = new T.Shape()
  s.moveTo(-w + c, -h)
  s.lineTo(w - c, -h); s.quadraticCurveTo(w, -h, w, -h + c)
  s.lineTo(w, h - c); s.quadraticCurveTo(w, h, w - c, h)
  s.lineTo(-w + c, h); s.quadraticCurveTo(-w, h, -w, h - c)
  s.lineTo(-w, -h + c); s.quadraticCurveTo(-w, -h, -w + c, -h)
  const shape = new T.ExtrudeGeometry(s, { depth: deep - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 })
  shape.rotateY(Math.PI / 2)
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(back + bevel, y, 0)
  g.add(mesh)
}

// A slotted screw head on a face at x.
function screw(g: T.Object3D, x: number, y: number, z: number, turn: number, head: T.Material, slot: T.Material) {
  rod(g, [x - .001, y, z], [x + .003, y, z], .0055, head, 10)
  const cut = new T.Mesh(new T.BoxGeometry(.0008, .0016, .0095), slot)
  cut.position.set(x + .0033, y, z)
  cut.rotation.x = turn
  g.add(cut)
}

export function cutOut({ to, rise, pulled = false, seed }: CutOut) {
  const m = made ??= finishes()
  const g = new T.Group(), r = random(seed)

  // The wall under it, stained, then the block it is screwed to.
  const stain = new T.Mesh(new T.PlaneGeometry(.15, .34), m.stain)
  stain.position.set(.002, -.1, 0)
  stain.rotation.y = Math.PI / 2
  g.add(stain)
  slab(g, .003, .02, .12, .19, .008, m.timber)
  for (const y of [-.082, .082]) for (const z of [-.046, .046]) screw(g, .023, y, z, r() * Math.PI, m.iron, m.hollow)

  // The porcelain base, waisted: two terminal ends stand proud of the middle.
  slab(g, .023, .022, .074, .142, .012, m.porcelain)
  for (const end of [-1, 1]) {
    slab(g, .045, .018, .07, .03, .008, m.porcelain, end * .054)
    for (const z of [-.018, .018]) {
      rod(g, [.0625, end * .054, z], [.0636, end * .054, z], .0085, m.hollow, 12)
      screw(g, .0636, end * .054, z, r() * Math.PI, m.brass, m.hollow)
    }
  }
  if (pulled) {
    for (const y of [-.026, .026]) {
      for (const z of [-.014, .014]) {
        const clip = new T.Mesh(new T.BoxGeometry(.018, .014, .004), m.brass)
        clip.position.set(.054, y, z)
        g.add(clip)
      }
      screw(g, .045, y, 0, r() * Math.PI, m.brass, m.hollow)
    }
    wire(g, [[.047, .026, 0], [.052, .008, .004], [.049, -.004, .007]], .0008, m.brass)
  } else {
    // The pull-out carrier with its finger grip.
    slab(g, .045, .022, .056, .072, .01, m.porcelain)
    slab(g, .065, .018, .018, .058, .006, m.porcelain)
  }

  // The supply lead: out of the top, over to the wall and up under two iron staples.
  const side = r() < .5 ? -1 : 1
  wire(g, [[.045, .066, 0], [.04, .092, 0], [.014, .13, side * .006], [.009, rise * .65, side * .016], [.009, rise, side * .012]], .006, '#24221e')
  for (const y of [.14, rise * .82]) {
    const staple = new T.Mesh(new T.TorusGeometry(.009, .0022, 5, 10, Math.PI), m.iron)
    staple.position.set(.006, y, side * (y > .2 ? .015 : .008))
    staple.rotation.set(Math.PI / 2, 0, -Math.PI / 2)
    g.add(staple)
  }
  // Two tails from the foot, each with its own slack, into the top of the drop.
  const [x, y, z] = to
  for (const [i, s] of [-1, 1].entries()) {
    const out = i ? '#6e352a' : '#1d1b18'
    const points: XYZ[] = [[.048, -.064, s * .018], [.05, -.1, s * .02]]
    // A long fall keeps to the wall; a short one loops freely.
    if (y < -.4) for (const t of [.25, .5, .75]) points.push([.012 + r() * .006, -.1 + (y + .1) * t, s * .016 + z * t + (r() - .5) * .02])
    else points.push([x * .45 + .03 + r() * .025, y * .72 - r() * .04, z + s * (.032 + r() * .018)])
    points.push([x, y, z + s * .008])
    wire(g, points, .0052, out)
    // The rubber bush where it leaves the porcelain.
    rod(g, [.048, -.06, s * .018], [.049, -.083, s * .019], .0085, m.hollow, 8)
  }
  // Black tape binds the pair before they join the bundle.
  const tape = new T.Mesh(new T.TorusGeometry(.009, .0055, 6, 12), m.hollow)
  tape.position.set(x, y, z)
  tape.rotation.x = Math.PI / 2
  g.add(tape)
  return g
}
