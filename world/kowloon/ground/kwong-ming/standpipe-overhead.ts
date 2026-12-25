import * as T from 'three'
import { bent, runField, soiled, strip, tornSheet, tube, wad, wrapping, type Run } from '../../../../components/plumbing/overhead-rack'
import { coupling, saddle, servicePaint } from '../../../../components/plumbing/pipe-fittings'
import { carrierBag } from '../../../../components/props/carrier-bag'
import { shadeLift } from '../../../../components/architecture/self-light'
import { box, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

// The services over the Tai Chang Street standpipe, after study-14: a rendered beam, a long conduit broken at one
// end, a flat rack of pipes and hose on two brackets, lines slanting in from one side and the rag, card and film
// caught on them. The photograph shows the arrangement; lengths, depths and what is behind the front runs are
// inferred. In the standpipe's own frame +x is the left of the photograph and the back wall's face is z = .89.

const sideWall = 1.96, slab = 3.02, face = .66
// The photograph's left end is drawn in, so that its turns up to the slab clear the hose curtain of standpipe.ts.
const drawIn = (x: number) => x < .5 ? .5 - (.5 - x) * .65 : x
const fitted = (points: XYZ[]) => points.map(([x, y, z]): XYZ => [drawIn(x), y, z])
// The beam stops short of the render and pipes of the right-hand wall (standpipe-wall.ts).
const beamEnd = -1.02, beamSide = 1.943

// Damp, patched render and a crack or two on the beam's face; the run off the broken conduit end is at `drip`.
function beamStains(width: number, height: number, drip: number) {
  const r = random(1414)
  return canvasMap(2048, 256, c => {
    const blot = (x: number, y: number, far: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, far)
      g.addColorStop(0, `rgba(${tone})`); g.addColorStop(1, `rgba(${tone.replace(/[^,]+$/, '0')})`)
      c.fillStyle = g; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 90; i++) blot(r() * 2048, r() * 256, 12 + r() * r() * 130, i % 4 ? '74,62,42,.3' : '214,208,190,.22')
    for (const [x, y, w, h, tone] of [[350, 40, 250, 130, '188,182,166,.55'], [1260, 120, 180, 100, '112,104,88,.45'], [1700, 30, 130, 90, '196,190,176,.5']] as const) {
      c.fillStyle = `rgba(${tone})`
      c.beginPath()
      for (let a = 0; a < 6.28; a += .4) c.lineTo(x + w / 2 + Math.cos(a) * w / 2 * (.75 + r() * .4), y + h / 2 + Math.sin(a) * h / 2 * (.7 + r() * .45))
      c.fill()
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * 2048, long = 30 + r() * 190, g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, `rgba(56,44,28,${.18 + r() * .3})`); g.addColorStop(1, 'rgba(56,44,28,0)')
      c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 8, long)
    }
    // The face is seen from the front, so +x of the frame is the left of this picture.
    const at = (.5 - drip / width) * 2048, down = (y: number) => (height - y) / height * 256
    blot(at, down(.19), 120, '48,36,20,.6')
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(52,38,20,${.2 + r() * .3})`
      c.fillRect(at + (r() - .5) * 150, down(.21), 3 + r() * 9, 40 + r() * 80)
    }
    c.strokeStyle = 'rgba(40,32,22,.55)'; c.lineWidth = 1.4
    for (let k = 0; k < 5; k++) {
      let x = r() * 2048, y = r() * 90
      c.beginPath(); c.moveTo(x, y)
      for (let i = 0; i < 9; i++) { x += (r() - .5) * 46; y += r() * 26; c.lineTo(x, y) }
      c.stroke()
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(40,32,20,.3)' : 'rgba(226,220,204,.2)'; c.fillRect(r() * 2048, r() * 256, 1 + r() * 3, 1 + r() * 2) }
  })
}

export function standpipeOverhead() {
  const g = new T.Group(), r = random(1989), field = runField()
  const about = (id: string, build: () => void) => {
    const from = g.children.length
    build()
    for (const part of g.children.slice(from)) tag(part, id)
  }
  const iron = aged('#6f685a'), rust = aged('#75462a'), zinc = aged('#8f9289'), black = aged('#322e28')
  const grey = servicePaint('#777a74'), pale = servicePaint('#9a998d'), dun = servicePaint('#6c6656')
  const cream = servicePaint('#b3a586'), tan = servicePaint('#a88c5e'), red = servicePaint('#8e3428', .12)
  const white = soiled('#b4ad9b'), offWhite = soiled('#9d947d'), creamCloth = soiled('#ad9b72')

  const beamRender = wallFinish('cement', 44, '#d9bd8c', 1.5)
  about('lane-standpipe-wall', () => {
    // The beam stands .23 proud of the wall, clear of the hose curtain in front of it.
    const low = 2.46, top = 2.996, width = beamSide - beamEnd, mid = (beamSide + beamEnd) / 2, high = top - low
    box(g, [mid, (low + top) / 2, (face + .888) / 2], [width, high, .888 - face], beamRender)
    const map = beamStains(width, high, drawIn(-.2) - mid)
    const skin = new T.Mesh(new T.PlaneGeometry(width, high), new T.MeshStandardMaterial({ map, bumpMap: map, transparent: true, depthWrite: false, roughness: .95 }))
    skin.rotation.y = Math.PI
    skin.position.set(mid, (low + top) / 2, face - .002)
    g.add(skin)
    const shade = new T.Mesh(new T.PlaneGeometry(width, .222), new T.MeshBasicMaterial({ color: '#0d0a07', transparent: true, opacity: .5, depthWrite: false }))
    shade.rotation.x = Math.PI / 2
    shade.position.set(mid, low - .002, (face + .888) / 2)
    g.add(shade)
  })

  // Everything with a known route goes in first; the rest of the rack is threaded round it.
  const laid: [Run, T.Material][] = []
  const lay = (radius: number, material: T.Material, points: XYZ[]) => {
    const run = field.fix(radius, fitted(points))
    laid.push([run, material])
    return run
  }
  const thread = (radius: number, material: T.Material, make: () => XYZ[]) => {
    const run = field.place(radius, () => fitted(make()))
    if (run) laid.push([run, material])
    return run
  }
  const conduit = lay(.017, zinc, [[sideWall, 2.905, .628], [1.2, 2.89, .628], [.45, 2.872, .628], [-.26, 2.852, .628]])
  const brackets = [1.24, drawIn(.02)]
  for (const x of brackets) {
    lay(.013, rust, [[x, 2.385, .9], [x, 2.385, .08]])
    lay(.006, iron, [[x, 2.385, .094], [x, slab, .094]])
  }
  // The thick grey pipe comes down beside the fittings and elbows off along the rack.
  const upright = lay(.034, pale, bent([[1.47, slab, .45], [1.47, 2.66, .45], [1.22, 2.555, .45], [-.16, 2.55, .45], [-.3, slab, .45]], .09))
  lay(.014, zinc, [[sideWall, 2.965, .34], [1.74, 2.85, .39], [1.47, 2.712, .45]])
  const low = lay(.018, grey, [[sideWall, 2.345, .24], [1.45, 2.338, .24], [.9, 2.3, .24], [.3, 2.21, .24], [-.27, 2.125, .24]])
  lay(.0065, red, [[sideWall, 2.52, .125], [1.62, 2.39, .125], [1.05, 2.3, .125], [.5, 2.292, .125], [.04, 2.4, .125], [-.24, 2.66, .13], [-.3, slab, .14]])
  lay(.0038, servicePaint('#a04a52', .14), [[sideWall, 2.76, .15], [1.86, 2.62, .15], [1.835, 2.38, .15], [1.875, 2.24, .15], [1.93, 2.3, .15], [sideWall, 2.5, .16]])
  lay(.006, red, [[1.17, slab, .6], [1.155, 2.82, .598], [1.2, 2.68, .585], [1.13, 2.6, .57], [.9, 2.62, .6], [.62, slab, .6]])

  // The long yellowed hose and the black one up from the doorway.
  thread(.017, tan, () => {
    const z = .12 + r() * .48
    return [[sideWall, 2.86 + r() * .1, z], [1.5, 2.66, z], [.95, 2.52 + r() * .04, z], [.35, 2.43 + r() * .06, z], [-.14, 2.5, z], [-.27, slab, z]]
  })
  thread(.022, black, () => {
    const z = .14 + r() * .46
    return [[sideWall, 2.1, z], [1.66, 2.2, z], [1.3, 2.44, z], [.92, 2.54 + r() * .04, z], [.25, 2.55, z], [-.2, 2.6, z], [-.3, slab, z]]
  })
  // Lines from the upper side wall slant down into the rack.
  const finishes = [grey, pale, cream, black, dun, grey, iron, cream, rust, pale]
  for (let i = 0; i < 10; i++) {
    const radius = .008 + r() * .012
    thread(radius, finishes[i], () => {
      const z = (.13 + r() * .49), y = 2.425 + r() * .17, meet = .35 + r() * .85, end = -.12 - r() * .2
      return [...bent([[sideWall, 2.64 + r() * .33, z], [meet, y, z]]), ...bent([[meet - .1, y - .006, z], [end, y + (r() - .5) * .04, z], [end - .06, slab, z]]).slice(1)]
    })
  }
  // Level runs across, rusted, painted and bare, two of them red cable half hidden among the rest.
  const level = [black, rust, grey, iron, dun, black, red, grey, rust, pale, iron, black, red, dun, grey, black]
  level.forEach((material, i) => {
    const radius = material === red ? .007 : .007 + r() ** 2 * .017
    thread(radius, material, () => {
      const z = (.13 + r() * .49), y = 2.398 + radius + r() * .17, end = -.1 - r() * .24, dip = -.004 + r() * .014
      return [[sideWall, y + (r() - .5) * .05, z], [1.24, y, z], [.65, y - (i % 3 ? 0 : dip), z], [.02, y, z], [end, y + .02, z], [end - .05, slab, z]]
    })
  })
  // Thin black drops tied in a group beside the grey pipe.
  for (let i = 0; i < 4; i++) thread(.008 + r() * .006, i % 2 ? rust : black, () => {
    const x = 1.26 + r() * .15, z = .12 + r() * .48
    return bent([[x, slab, z], [x - .02, 2.66, z], [x - .24, 2.43 + r() * .16, z], [x - .5, 2.45 + r() * .12, z], [x - .56, slab, z]])
  })
  // A red-brown cable slung under the rack.
  lay(.0055, red, [[1.5, 2.375, .37], [1.05, 2.345, .37], [.6, 2.3, .37], [.15, 2.33, .37], [-.28, 2.32, .37], [-.4, slab, .37]])

  about('wires', () => { for (const [run, material] of laid) if (material === red || run.radius < .006) tube(g, run, material) })
  about('lane-standpipe-overhead', () => {
    for (const [run, material] of laid) if (material !== red && run.radius >= .006) tube(g, run, material)
    // Collars and couplings on the heavy pipe, clips on the conduit, joints here and there along the rack.
    for (const y of [2.93, 2.74]) coupling(g, [1.47, y, .45], 'y', .034)
    for (const x of [1.62, .82, drawIn(.12)]) saddle(g, [x, x > 1 ? 2.898 : x > .5 ? 2.881 : 2.863, .628], 'x', .017, -Math.PI / 2)
    laid.slice(10).forEach(([run], i) => {
      if (run.radius < .011 || i % 3) return
      const t = .2 + r() * .5, sleeve = new T.Mesh(new T.CylinderGeometry(run.radius * 1.3, run.radius * 1.3, run.radius * 3, 14), i % 2 ? rust : iron)
      sleeve.position.copy(run.path.getPointAt(t))
      sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), run.path.getTangentAt(t))
      g.add(sleeve)
    })
    // A block of short ribbed tube ends high on the beam.
    box(g, [1.2, 2.755, face - .012], [.17, .11, .018], iron)
    for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) {
      const rib = new T.Mesh(new T.CylinderGeometry(.0145 - k * .001, .0145 - k * .001, .014, 12).rotateX(Math.PI / 2), pale)
      rib.position.set(1.14 + i * .03, 2.755, face - .03 - k * .018)
      g.add(rib)
    }
    // Black angle iron left on the beam towards the corner.
    for (const [x, y, w, h] of [[-.72, 2.93, .5, .034], [-.95, 2.79, .034, .25], [-.54, 2.82, .03, .19]] as const)
      box(g, [x, y - (w > h ? 0 : .004), face - (w > h ? .015 : .012)], [w, h, w > h ? .022 : .016], black)
    for (const [x, y] of [[-.93, 2.93], [-.54, 2.93], [-.95, 2.7], [-.54, 2.76]] as const) {
      const bolt = new T.Mesh(new T.CylinderGeometry(.011, .011, .012, 6).rotateX(Math.PI / 2), rust)
      bolt.position.set(x, y, face - .023)
      g.add(bolt)
    }
  })

  // The nearest run over a place along the rack, and how far along it that is.
  const front = (x: number) => {
    let best: { run: Run, t: number, at: T.Vector3 } | undefined
    for (const [run] of laid) {
      if (run.radius < .007 || run === low) continue
      for (let i = 0; i <= 120; i++) {
        const at = run.path.getPointAt(i / 120)
        if (Math.abs(at.x - x) < .05 && at.y > 2.36 && at.y < 2.62 && (!best || at.z < best.at.z)) best = { run, t: i / 120, at }
      }
    }
    return best!
  }
  const wound = (x: number, length: number, material: T.Material, seed: number, tail = 0, thick = .006) => {
    const { run, t } = front(drawIn(x)), half = length / run.path.getLength() / 2
    wrapping(g, run, Math.max(0, t - half), Math.min(1, t + half), material, seed, { thick, tail })
  }

  about('lane-standpipe-rags', () => {
    // Knotted rags and tape on the front runs, their ends hanging.
    wound(.1, .09, offWhite, 3, .17, .016)
    wound(.77, .04, white, 5, .2)
    wound(-.2, .07, soiled('#b0706a'), 7, .19, .012)
    wound(-.06, .09, white, 9)
    wound(.33, .03, white, 11, .11, .004)
    wound(-.15, .18, creamCloth, 13)
    wrapping(g, upright, .5, .57, creamCloth, 15)
    // The broken conduit's end, wound in peeling tape and rag.
    wrapping(g, conduit, .83, .995, white, 17, { thick: .012, tail: .13 })
    wrapping(g, conduit, .9, .96, offWhite, 19, { thick: .022, tail: .21 })
    const end = wad([.09, .06, .052], white, 21)
    end.position.set(drawIn(-.27), 2.848, .622)
    g.add(end)
    // A cream rag stuffed on the open end of the low pipe, and a scrap of film under it.
    const stuffed = wad([.12, .085, .085], creamCloth, 23)
    stuffed.position.set(drawIn(-.29), 2.125, .24)
    g.add(stuffed)
    strip(g, [drawIn(-.27), 2.098, .24], .045, .09, soiled('#d8dad2', .35), 25)
    // Plastic and rag wedged in beside the uprights.
    const wedge = wad([.17, .14, .09], offWhite, 27)
    wedge.position.set(1.33, 2.735, .59 - .02)
    g.add(wedge)
    const more = wad([.1, .08, .07], white, 29)
    more.position.set(1.37, 2.665, .575)
    g.add(more)
  })

  about('lane-standpipe-litter', () => {
    // A white bag and a pale sheet lie on the pipes; a torn sheet of card stands up out of them.
    carrierBag(g, [1.0, field.topAt(1.0, .3, .09) - .004, .3], { turn: 2.2, seed: 41 })
    const paper = tornSheet(.21, .15, soiled('#c9bd9c'), 31)
    paper.rotation.set(-Math.PI / 2, 0, .35)
    paper.position.set(.64, field.topAt(.64, .3, .1) + .006, .37)
    g.add(paper)
    const card = tornSheet(.23, .34, soiled('#6f6752', .75), 33)
    card.position.set(.45, field.topAt(.45, .27, .09) - .012, .27)
    card.rotation.set(.12, .25, -.07)
    g.add(card)
  })

  about('lane-standpipe-overhead', () => {
    // A small grey cover plate where the slanting lines meet, strapped to the front run.
    const meet = front(drawIn(-.04))
    box(g, [drawIn(-.04), meet.at.y, meet.at.z - meet.run.radius - .012], [.14, .13, .018], pale)
    for (const s of [-1, 1]) for (const k of [-1, 1]) box(g, [drawIn(-.04) + s * .052, meet.at.y + k * .048, meet.at.z - meet.run.radius - .024], [.012, .012, .006], rust)
    // A loose ring of tie wire on one run, and the thin line that drops from another.
    const coil = front(drawIn(.32)), tangent = coil.run.path.getTangentAt(coil.t)
    for (let i = 0; i < 4; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(coil.run.radius + .009 + i * .002, .0022, 6, 22), zinc)
      ring.position.copy(coil.at).addScaledVector(tangent, (i - 1.5) * .007)
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), tangent)
      ring.rotateX((i - 1.5) * .09)
      g.add(ring)
    }
    // A clamp where the runs turn for the corner, its two loose ends of wire left sticking out.
    const clamp = front(drawIn(-.13))
    saddle(g, clamp.at.toArray() as XYZ, 'x', clamp.run.radius, Math.PI / 2)
    for (const s of [-1, 1]) {
      const z = clamp.at.z - clamp.run.radius - .006, y = clamp.at.y + s * clamp.run.radius
      const x = drawIn(-.13)
      tube(g, field.fix(.0022, [[x, y, z], [x - s * .025, y + s * .035, z - .004], [x - .035 - s * .02, y + s * .05, z - .002]]), rust)
    }
    const drop = front(1.13), x = drop.at.x, y = drop.at.y - drop.run.radius, z = drop.at.z - drop.run.radius
    tube(g, field.fix(.0032, [[x, y + drop.run.radius, z], [x - .008, y - .1, z], [x + .006, y - .25, z - .004]]), soiled('#d5d0c0'))
  })
  about('wires', () => {
    // Thin pale and black wires loop off the beam and lie on the rack.
    for (const [i, x] of [.02, .1, .17].map(drawIn).entries()) {
      const top = field.topAt(x - .1, .55, .06)
      tube(g, field.fix(.0034, [[x + .04, 2.81 - i * .02, face], [x + .03, 2.68, .585], [x - .04, Math.max(2.5, top) + .02 - i * .03, .56], [x - .1, Math.max(2.5, top) + .004, .55]]), i === 1 ? black : soiled('#c8c2b0'))
    }
  })
  // The beam's face catches the light from the shop side: lifted more than the services under it.
  shadeLift(g.children[0], .2, true)
  shadeLift(g, .075)
  return g
}
