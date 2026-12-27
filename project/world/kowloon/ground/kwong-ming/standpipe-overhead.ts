import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { coupling } from '../../../../components/plumbing/pipe-fittings'
import { shadeLift } from '../../../../components/architecture/self-light'
import { crumpled, torn as creased } from './standpipe-scraps'

// study-14, overhead: a flat rack of conduits and hoses from the left wall to the corner, where each run turns down
// at its own place into the hose fall; pipes slanting onto it from the upper left; loose flex under it; and the bag,
// paper, card and rags caught on it. Screen right is -x. Depths and hidden joints are inferred.

// The rack's six ranks, front to back, and the height of each run in a rank. Ranks never share a depth.
const depth = [-.2, -.146, -.092, -.038, .016, .07]
type Run = [rank: number, left: number, right: number, radius: number, tone: string, end: number]
const runs: Run[] = [
  [0, 2.035, 2.035, .019, '#6c706a', -.34], [0, 2.14, 2.09, .012, '#2b2a28', -.52], [0, 2.215, 2.19, .016, '#8d8b80', -.27],
  [1, 2.035, 2.035, .013, '#4a3a2c', -.46], [1, 2.11, 2.15, .021, '#9a988c', -.6], [1, 2.265, 2.235, .011, '#7a2d24', -.31],
  [2, 2.035, 2.035, .022, '#55584f', -.56], [2, 2.17, 2.1, .014, '#b3ab93', -.38], [2, 2.28, 2.29, .018, '#33322f', -.5],
  [3, 2.035, 2.035, .015, '#8a8f87', -.29], [3, 2.13, 2.19, .017, '#24221f', -.57], [3, 2.3, 2.26, .013, '#6b4c36', -.42],
  [4, 2.035, 2.035, .012, '#2e3b36', -.5], [4, 2.2, 2.15, .022, '#74756d', -.33], [4, 2.31, 2.33, .014, '#a19c8c', -.6],
  [5, 2.035, 2.035, .018, '#5d5a52', -.4], [5, 2.12, 2.16, .011, '#8c2b24', -.54], [5, 2.28, 2.31, .021, '#46463f', -.36],
]
const wall = 1.955
// Small scraps lie flatter than the big torn plastic, or their folds read as black teeth.
function torn(width: number, height: number, seed: number, material: T.Material) {
  const sheet = creased(width, height, seed, material)
  sheet.geometry.scale(1, 1, .35)
  sheet.geometry.computeVertexNormals()
  shadeLift(sheet, .1)
  return sheet
}

export function standpipeOverhead(g: T.Group) {
  const galv = aged('#696c66'), iron = aged('#3f342a'), r = random(1401)
  const tagged = (id: string, build: () => void) => {
    const from = g.children.length
    build()
    for (const part of g.children.slice(from)) tag(part, id)
  }
  const flex = (points: XYZ[], radius: number, tone: string, joint = 0) => { hose(g, points, radius, tone, { joint }) }
  // A rigid run through its corners, with a knuckle at each bend.
  const conduit = (points: XYZ[], radius: number, material: T.Material) => {
    for (let i = 1; i < points.length; i++) {
      rod(g, points[i - 1], points[i], radius, material, 14)
      if (i === points.length - 1) break
      const knuckle = new T.Mesh(new T.SphereGeometry(radius * 1.25, 12, 9), material)
      knuckle.position.set(...points[i])
      g.add(knuckle)
    }
  }
  // Where a run lies at x: straight from the wall to the corner with a little sag.
  const heightAt = ([, left, right]: Run, x: number) => right + (left - right) * (x + .6) / (wall + .6)
    - (left === 2.035 && right === 2.035 ? 0 : .024 * Math.sin(Math.max(0, x) / wall * Math.PI * 2) ** 2)
  // The top surface of the highest run in a rank at x, where rubbish comes to rest.
  const top = (rank: number, x: number) => Math.max(...runs.filter(run => run[0] === rank).map(run => heightAt(run, x) + run[3]))

  tagged('pipe', () => {
    for (const [i, run] of runs.entries()) {
      const [rank, , , radius, tone, end] = run, z = depth[rank], stiff = i % 5 === 0 || i % 7 === 3
      const along = [wall, 1.4, .95, .5, .05, end + .17].map((x): XYZ => [x, heightAt(run, x), z])
      const y = heightAt(run, end)
      // The spill: down over the last hanger and into the fall, no two at the same angle or length.
      const spill: XYZ[] = [[end, y - .035 - r() * .03, z], [end - .07 - r() * .07, y - .2 - r() * .14, z + (-.06 - z) * .35],
        [end - .1 - r() * .12, 1.22 + r() * .42, z + (-.06 - z) * .7]]
      if (stiff) {
        conduit([along[0], along[2], along[5], ...spill], radius, i % 2 ? galv : aged(tone))
        // Sockets where lengths were screwed together.
        for (const x of [1.18 - i * .037, .12 + (i % 4) * .09]) coupling(g, [x, heightAt(run, x) - (x > .95 ? 0 : .001), z], 'x', radius * .93, galv)
      } else flex([...along, ...spill], radius, tone, i === 7 ? .3 : i === 13 ? .47 : 0)
    }
    // Three irons slung from the slab carry it. The nearest rank hides most of each.
    for (const x of [1.62, .62, -.14]) {
      rod(g, [x, 2.006, -.236], [x, 2.006, .108], .008, iron, 8)
      for (const z of [-.232, .104]) rod(g, [x, 2.006, z], [x, 3.0, z], .0055, iron, 6)
    }

    // The upper left: hoses and tubes slanting down to lie along the top of the rack.
    for (const [rank, x, head, rise, radius, tone] of [[0, 1.02, 1.955, 2.62, .017, '#b9b6a8'], [1, .8, 1.955, 2.9, .0235, '#8f8d84'],
      [2, 1.18, 1.955, 2.5, .013, '#c3bca4'], [3, .92, 1.82, 3.02, .02, '#77786f'], [4, 1.25, 1.955, 2.78, .016, '#a7a498'],
      [5, .62, 1.72, 3.02, .019, '#605f58']] as const) {
      const z = depth[rank], rest = top(rank, x) + radius
      flex([[head, rise, z], [head - (head - x) * .45, rest + (rise - rest) * .42, z], [x + .1, rest + .045, z], [x - .08, top(rank, x - .08) + radius, z],
        [x - .32, top(rank, x - .32) + radius, z]], radius, tone, rank === 1 ? .34 : 0)
    }
    // The thick grey upright with its collars, turning along over the rack.
    const grey = aged('#8b8d86')
    conduit([[1.41, 3.0, -.325], [1.41, 2.3, -.325], [1.34, 2.245, -.325], [1.06, 2.24, -.325]], .035, grey)
    coupling(g, [1.085, 2.24, -.325], 'x', .033, galv)
    for (const y of [2.88, 2.52, 2.34]) coupling(g, [1.41, y, -.325], 'y', .033, galv)
    box(g, [1.41, 2.66, -.284], [.11, .028, .014], iron)
    // A thin tube from the wall to the upright, and the dark uprights beside it.
    conduit([[1.96, 2.96, -.325], [1.43, 2.73, -.325]], .014, galv)
    for (const [i, tone] of ['#24221f', '#4e3021', '#1d1c1b', '#6a4a34'].entries()) {
      const x = 1.31 - i * .05 - (i > 1 ? .02 : 0)
      flex([[x, 3.0, -.236], [x - .008 * i, 2.66, -.238], [x + .012, 2.44, -.236], [x - .03, 2.2, -.232]], .0085 + (i % 2) * .003, tone)
    }
    // Ribbed tube ends in the angle under the slab.
    for (let i = 0; i < 5; i++) rod(g, [1.07, 2.925 - i * .026, -.19], [.94, 2.925 - i * .026, -.19], .0115, i % 2 ? galv : grey, 12)
    box(g, [1.085, 2.873, -.19], [.03, .15, .045], iron)

    // What climbs out of the corner to the slab: odd lengths, bent where they had to be.
    conduit([[-.28, 2.19, -.146], [-.55, 2.47, -.17], [-.58, 3.0, -.17]], .018, galv)
    conduit([[-.44, 2.29, -.092], [-.83, 2.52, -.1], [-.9, 2.74, -.1], [-.9, 3.0, -.1]], .0155, aged('#8a877c'))
    flex([[-.2, 2.3, -.038], [-.37, 2.52, -.06], [-.4, 2.78, -.04], [-.36, 3.0, -.05]], .021, '#8d8a7e', .55)
    flex([[-.5, 2.26, .016], [-.7, 2.56, .03], [-.99, 2.8, .0], [-1.02, 3.0, .0]], .0125, '#2c2b28')
  })

  // Loose flex and one long grey conduit in front of the rack.
  tagged('wires', () => {
    flex([[1.96, 2.37, -.246], [1.5, 2.12, -.246], [1.05, 2.0, -.246], [.55, 1.975, -.246], [.02, 2.12, -.246], [-.32, 2.27, -.244], [-.55, 2.2, -.16]], .0068, '#a8342a')
    flex([[1.96, 2.8, -.272], [1.66, 2.46, -.272], [1.22, 2.17, -.272], [.78, 2.055, -.27], [.56, 2.075, -.262], [.4, 2.1, -.236]], .016, '#b39c6c', .42)
    flex([[1.96, 1.64, -.25], [1.7, 1.73, -.31], [1.32, 1.93, -.312], [.95, 2.13, -.31], [.78, 2.17, -.23]], .02, '#1c1b1a')
    // Thin wires looped down from the upper right.
    for (const [x, sag, z, tone] of [[-.02, 2.2, -.228, '#6f6a5e'], [-.13, 2.38, -.236, '#242220'], [-.08, 2.29, -.218, '#4c483f']] as const)
      flex([[x, 3.0, z], [x - .035, (3 + sag) / 2, z], [x - .01, sag + .09, z], [x + .06, sag, z], [x + .13, sag + .07, z], [x + .15, sag + .24, z]], .0034, tone)
    flex([[1.04, 3.0, -.214], [1.02, 2.66, -.228], [.97, 2.4, -.22], [.9, 2.24, -.21]], .0055, '#a8342a')
    flex([[1.96, 2.54, -.19], [1.82, 2.4, -.228], [1.7, 2.43, -.232], [1.62, 2.66, -.22], [1.66, 3.0, -.2]], .0038, '#b4626a')
  })
  const pink = new T.MeshStandardMaterial({ color: '#c4687a', roughness: .9, side: T.DoubleSide })
  const white = new T.MeshStandardMaterial({ color: '#aaa593', roughness: .95, side: T.DoubleSide })
  const cream = new T.MeshStandardMaterial({ color: '#9c8f6e', roughness: .85, side: T.DoubleSide })
  const plastic = new T.MeshStandardMaterial({ color: '#9e9a8c', roughness: .55, side: T.DoubleSide })
  const card = new T.MeshStandardMaterial({ color: '#6b624c', roughness: .9, side: T.DoubleSide })
  const put = <O extends T.Object3D>(part: O, x: number, y: number, z: number, turn: [number, number, number] = [0, 0, 0]) => {
    part.position.set(x, y, z)
    part.rotation.set(...turn)
    g.add(part)
    return part
  }
  // A strip knotted round a run of the given radius: two turns, a lumpy knot and a tail hanging in front.
  const rag = (at: XYZ, radius: number, long: number, material: T.Material, seed: number) => {
    const [x, y, z] = at
    for (const dx of [-.008, .009]) put(new T.Mesh(new T.TorusGeometry(radius + .004, .0065, 6, 18), material), x + dx, y, z, [0, Math.PI / 2 + dx * 22, 0])
    put(new T.Mesh(new T.TorusKnotGeometry(.012, .0065, 36, 6, 2, 3), material), x, y - .006, z - radius - .011, [0, 0, seed])
    put(torn(.04, long, seed, material), x + .004, y - .012, z - radius - .018, [0, 0, (seed % 3 - 1) * .16])
  }
  const lump = (radius: number, seed: number, material: T.Material, x: number, rank: number, squash = .62) => {
    const part = put(crumpled(radius, seed, material, squash, true), x, top(rank, x) + radius * squash * .75, depth[rank] - .012, [.1, seed, .12])
    shadeLift(part, .1)
    return part
  }

  tagged('lane-litter', () => {
    const film = new T.MeshStandardMaterial({ color: '#aaa89e', roughness: .34 })
    // A white bag slumped on the front runs, its neck and a flap of film hanging over.
    // It rests on the slanting hose that lies along the front rank there.
    lump(.078, 81, film, .8, 0, .48).position.y += .034
    put(torn(.1, .15, 82, plastic), .83, top(0, .83) + .01, depth[0] - .05, [-.12, 0, .2])
    // Board and paper scraps lying over the runs, their front edges drooping into view.
    put(torn(.2, .12, 83, cream), .46, top(0, .46) + .05, depth[0] - .012, [.75, .1, -.12])
    put(torn(.15, .09, 84, white), .37, top(0, .37) + .024, depth[0] - .042, [.35, -.2, .2])
    // The torn sheet of card standing up out of the rack, folded down the middle.
    const foot = top(0, .25) - .012
    for (const [dx, turn, w, h, seed] of [[.052, -.5, .12, .35, 85], [-.05, .42, .11, .29, 86]] as const)
      put(torn(w, h, seed, card), .25 + dx, foot, depth[0] - .03, [0, turn, Math.PI - .14])
    lump(.052, 87, white, -.12, 1)
    // A small flat grey plate where the slanting pipes meet.
    put(new T.Mesh(new T.BoxGeometry(.15, .14, .012), aged('#9a9c94')), -.45, 2.33, -.262, [0, 0, .09])
  })
  tagged('lane-standpipe-ties', () => {
    const front = (x: number, run: Run): XYZ => [x, heightAt(run, x), depth[run[0]]]
    rag(front(-.18, runs[0]), runs[0][3], .15, white, 4)
    rag(front(.52, runs[2]), runs[2][3], .21, white, 7)
    rag(front(-.21, runs[2]), runs[2][3], .19, pink, 5)
    // Tape wound round single runs.
    for (const [x, run, long, material] of [[-.07, runs[1], .07, white], [-.22, runs[1], .16, cream]] as const)
      rod(g, front(x - long / 2, run), front(x + long / 2, run), run[3] + .0045, material, 14)
    // A small coil of pale wire hung on the front run and a string dangling.
    const loop = new T.MeshStandardMaterial({ color: '#77736a', roughness: .5, metalness: .5 })
    for (let i = 0; i < 3; i++) put(new T.Mesh(new T.TorusGeometry(.036 - i * .004, .0032, 6, 28), loop), .02 + i * .006, heightAt(runs[0], .02) - .04, depth[0] - .026 - i * .005, [.1, i * .2, 0])
    rod(g, [.9, heightAt(runs[0], .9), depth[0] - .023], [.885, 1.83, depth[0] - .03], .0028, white, 5)
    // The white bundle wedged beside the upright.
    put(crumpled(.056, 89, plastic, 1.3, true), 1.31, 2.56, -.335, [0, .4, .3])
    put(torn(.07, .16, 90, plastic), 1.31, 2.53, -.368, [0, 0, -.12])
  })

  // The long grey conduit slanting down to the right under the rack, ragged at its end.
  tagged('pipe', () => {
    conduit([[.9, 1.99, -.256], [-.3, 1.735, -.256], [-.46, 1.62, -.13]], .018, galv)
    rod(g, [.6, 1.926, -.256], [.6, 2.006, -.236], .004, iron, 6)
  })
  tagged('lane-standpipe-ties', () => {
    rag([-.2, 1.756, -.256], .018, .09, cream, 8)
    put(crumpled(.022, 91, plastic, .8), -.11, 1.718, -.285)
    rod(g, [-.11, 1.772, -.274], [-.11, 1.735, -.285], .0016, white, 4)
    // A faded pink tie on the same pipe, two tails.
    rag([.16, 1.833, -.256], .018, .1, pink, 9)
  })

  // Torn white plastic caught in the corner, hanging in creased flaps.
  for (const [x, y, z, w, h, turn] of [[-.6, 2.69, -.215, .17, .28, .1], [-.66, 2.76, -.24, .13, .34, -.22],
    [-.51, 2.6, -.205, .09, .17, .5], [-.73, 2.83, -.2, .11, .19, -.45]] as const)
    put(torn(w, h, Math.round(r() * 900), plastic), x, y, z, [0, turn * .5, turn])

  // A spare length coiled twice and slung in the corner.
  tagged('lane-hoses', () => {
    const coil: XYZ[] = []
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI / 2 + i / 13 * Math.PI * 2, radius = .155 - i * .0012
      coil.push([-.47 + Math.cos(a) * radius * .82, 2.37 + Math.sin(a) * radius, -.29 - i * .0016 + Math.sin(a * 2) * .006])
    }
    flex(coil, .015, '#1c1b1a')
    rod(g, [-.47, 2.525, -.315], [-.47, 2.54, -.19], .006, iron, 6)
    flex([[.3, 3.17, -.07], [.19, 2.45, -.255], [-.02, 2.06, -.275], [-.27, 1.93, -.2], [-.5, 1.73, -.01], [-.6, 1.3, .1]], .0175, '#1d1c1b')
    flex([[.43, 3.17, -.02], [.36, 2.5, -.255], [.24, 2.05, -.285], [.02, 1.86, -.25], [-.45, 1.62, -.035], [-.7, 1.1, .08]], .016, '#3b3c3a')
  })
}
