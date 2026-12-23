import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'

// What stands proud of an added storey, in an edge's frame: x along the face, -z out, y from the first floor.
// close: the face stands over the lane, so it gets the fine parts as well.
export function upperStructure(edge: T.Group, length: number, height: number, bays: number, storey: number,
  close: boolean, seed: number) {
  const r = random(600 + seed)
  // The floor slabs poke through the render, never quite in line from one builder to the next.
  for (let y = storey; y < height - .5; y += storey) {
    tag(box(edge, [length / 2, y - .06, -.03], [length - .02, .12, .06], '#8f897a'), 'lane-upper-block')
    if (close) tag(box(edge, [length / 2, y - .132, -.012], [length - .02, .024, .024], '#4f493e'), 'lane-upper-block')
  }
  if (!close || !bays) return
  // Waste and rain pipes climb between the window bays, socketed at every storey.
  for (let k = 1; k < bays; k += 2) {
    const x = k * length / bays + (r() - .5) * .06, fat = r() < .5 ? .055 : .038
    const colour = r() < .5 ? '#6e4b34' : '#55594f'
    const top = height - r() * 4
    tag(rod(edge, [x, 0, -.115], [x, top, -.115], fat, colour, 10), 'lane-upper-block')
    for (let y = 1; y < top; y += storey) {
      tag(rod(edge, [x, y, -.115], [x, y + .11, -.115], fat + .014, colour, 10), 'lane-upper-block')
      tag(box(edge, [x, y + .055, -.05], [fat * 2 + .07, .035, .1], '#3d362c'), 'lane-upper-block')
    }
  }
}

// Dirt washed off each end of a sill runs down the render. One map shared by every window.
let wash: T.MeshStandardMaterial | undefined
function streaks() {
  return wash ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(640)
    for (let i = 0; i < 90; i++) {
      const end = i % 3 ? (r() < .5 ? r() * r() * 26 : 128 - r() * r() * 26) : r() * 128, long = 20 + r() * 108
      const g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, 'rgba(46,36,22,' + (.18 + r() * .3) + ')')
      g.addColorStop(1, 'rgba(46,36,22,0)')
      c.fillStyle = g
      c.fillRect(end, 0, 1 + r() * 5, long)
    }
  }) })
}

// A concrete sill on two corbels with its wash below, and a drip hood over the head.
export function sill(edge: T.Group, x: number, y: number, close: boolean) {
  tag(box(edge, [x, y - .615, -.078], [1.17, .08, .156], '#777667'), 'lane-upper-sill')
  if (!close) return
  for (const s of [-.46, .46]) tag(box(edge, [x + s, y - .69, -.045], [.09, .07, .09], '#5f5c50'), 'lane-upper-sill')
  tag(box(edge, [x, y + .64, -.09], [1.24, .07, .18], '#8a8677'), 'lane-upper-sill')
  const stain = new T.Mesh(new T.PlaneGeometry(1.14, .8), streaks())
  stain.position.set(x, y - 1.055, -.004)
  stain.rotation.y = Math.PI
  edge.add(tag(stain, 'lane-upper-sill'))
}

// The roof parapet: a proud coping, scuppers that stain the wall below, and a pipe rail on stubby posts.
export function parapet(edge: T.Group, length: number, height: number, close: boolean, seed: number) {
  tag(box(edge, [length / 2, height + .455, .055], [length + .02, .075, .21], '#9a9484'), 'lane-upper-wall')
  tag(box(edge, [length / 2, height + .01, -.012], [length, .05, .03], '#4b453a'), 'lane-upper-wall')
  if (!close) return
  const r = random(660 + seed)
  for (let x = .9; x < length - .3; x += 2.2 + r()) {
    tag(rod(edge, [x, height + .06, .02], [x, height + .02, -.19], .04, '#5d4a3a', 8), 'lane-upper-wall')
    const stain = new T.Mesh(new T.PlaneGeometry(.34, 1.5), streaks())
    stain.position.set(x, height - .76, -.068)
    stain.rotation.y = Math.PI
    edge.add(tag(stain, 'lane-upper-wall'))
  }
  const posts = Math.max(1, Math.round(length / 1.1))
  for (let k = 0; k <= posts; k++) {
    const x = .04 + (length - .08) * k / posts
    tag(rod(edge, [x, height + .48, .06], [x, height + 1.12, .06], .017, '#4a3a2c', 8), 'lane-upper-wall')
  }
  for (const y of [.82, 1.12]) tag(rod(edge, [.02, height + y, .06], [length - .02, height + y, .06], .014, '#574436', 8), 'lane-upper-wall')
}

const cloths = ['#8f6a55', '#6d7d70', '#a39a7c', '#596a80', '#8a4a40', '#b0a488']

// Under some windows a rusted air conditioner drips; from others a bamboo pole pushes washing out over the lane.
export function outshoots(edge: T.Group, x: number, y: number, seed: number) {
  const r = random(Math.floor(Math.abs(Math.sin(seed * 78.233 + 1.7)) * 1e6))
  r(); r()
  const pick = r()
  if (pick < .2) {
    const at = x + (r() - .5) * .4, iron = '#4a4038'
    tag(box(edge, [at, y - .92, -.17], [.58, .34, .34], ['#8f8c80', '#77756c', '#9a9484'][seed % 3]), 'lane-upper-block')
    for (let k = 0; k < 6; k++) tag(box(edge, [at, y - 1.04 + k * .048, -.343], [.5, .016, .008], '#2f2e2a'), 'lane-upper-block')
    for (const s of [-.25, .25]) {
      tag(rod(edge, [at + s, y - 1.1, -.33], [at + s, y - 1.1, 0], .012, iron, 5), 'lane-upper-block')
      tag(rod(edge, [at + s, y - 1.1, -.3], [at + s, y - 1.34, 0], .01, iron, 5), 'lane-upper-block')
    }
  } else if (pick < .36) {
    for (const s of [-.3, .3]) tag(rod(edge, [x + s, y - .5, 0], [x + s * 1.1, y - .42, -.95], .014, '#9a8450', 6), 'lane-upper-block')
    tag(rod(edge, [x - .42, y - .43, -.86], [x + .42, y - .43, -.86], .012, '#8a7440', 6), 'lane-upper-block')
    for (let i = 0; i < 3; i++) {
      const wide = .16 + r() * .08, drop = .28 + r() * .34, colour = cloths[Math.floor(r() * cloths.length)], at = x - .26 + i * .26
      for (let k = 0; k < 4; k++)
        tag(box(edge, [at + (k - 1.5) * wide / 4, y - .435 - (drop - (k % 2) * .03) / 2, -.86 + (k % 2 ? .012 : -.012)],
          [wide / 4 + .004, drop - (k % 2) * .03, .006], colour), 'lane-upper-block')
    }
  }
}

// Bedding thrown over the roof rail to air.
export function airing(edge: T.Group, length: number, height: number, seed: number) {
  const r = random(690 + seed)
  for (let x = .5 + r(); x < length - .7; x += 1.2 + r() * 2) {
    const wide = .3 + r() * .5, drop = .35 + r() * .5, colour = cloths[Math.floor(r() * cloths.length)]
    for (const [z, long] of [[.1, drop], [.018, drop * .7]] as const)
      for (let k = 0; k < 5; k++)
        tag(box(edge, [x + (k + .5) * wide / 5, height + 1.13 - (long - (k % 3) * .04) / 2, z + (k % 2) * .014],
          [wide / 5 + .004, long - (k % 3) * .04, .007], colour), 'lane-upper-wall')
    tag(box(edge, [x + wide / 2, height + 1.135, .06], [wide, .02, .1], colour), 'lane-upper-wall')
  }
}

// Timber sashes over the glass, each household its own: curtains, a top light, one casement swung out.
export function sashes(edge: T.Group, x: number, y: number, seed: number) {
  const r = random(Math.floor(Math.abs(Math.sin(seed * 12.9898 + 4.1)) * 1e6))
  r(); r()
  const paint = ['#5b6b58', '#6d4a38', '#8b8778', '#46545c'][Math.floor(r() * 4)]
  const bar = (u: number, v: number, w: number, h: number, out = -.044, colour = paint) =>
    tag(box(edge, [x + u, y + v, out], [w, h, .016], colour), 'lane-upper-window')
  for (const u of [-.49, 0, .49]) bar(u, 0, .05, 1.15)
  for (const v of [-.55, .22, .55]) bar(0, v, 1.03, .045)
  if (r() < .65) {
    const colour = cloths[Math.floor(r() * cloths.length)], side = r() < .5 ? -1 : 1
    const wide = .24 + r() * .22, drop = .5 + r() * .5
    for (let k = 0; k < 5; k++)
      tag(box(edge, [x + side * (.47 - (k + .5) * wide / 5), y + .2 - drop / 2, -.043 - (k % 2) * .006],
        [wide / 5, drop - (k % 3) * .03, .004], colour), 'lane-upper-window')
  }
  if (r() < .28) {
    // One leaf stands open into the lane, hinged on the outer jamb.
    const leaf = new T.Group(), side = r() < .5 ? -1 : 1
    leaf.position.set(x + side * .49, y - .17, -.07)
    leaf.rotation.y = side * (.45 + r() * .7)
    edge.add(leaf)
    for (const u of [.012, .23, .45]) tag(box(leaf, [-side * u, 0, 0], [.032, .74, .024], paint), 'lane-upper-window')
    for (const v of [-.36, 0, .36]) tag(box(leaf, [-side * .23, v, 0], [.46, .032, .024], paint), 'lane-upper-window')
  }
}
