import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { gloss, matte, metal, type Cell, type P3, type Parts } from './double-decker-bus-kit'
import { MAGAZINES, PACKS, advertCell, cells, magazineCell, packCell, paperCell } from './news-stand-print'
import { sheet, timber } from './news-stand-timber'

// What the stand sells and how it is shown: piles of folded newspapers under weights, single copies fanned on a
// sloping board, magazines and papers pegged to strings, and a small glass case of cigarettes and sweets.
export type Skins = { print: T.Material, covers: T.Material, rough: T.Material, glass: T.Material }
export const FOLD_W = .38, FOLD_D = .27

// A box whose top (or front) shows one cell of the print sheet and whose other faces show another.
export function printedBox(w: number, h: number, d: number, face: 'top' | 'front', shown: Cell, rest: Cell, restV = 1) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, pick = face === 'top' ? 2 : 4
  for (let i = 0; i < uv.count; i++) {
    const [u0, v0, u1, v1] = Math.floor(i / 4) === pick ? shown : rest, tall = Math.floor(i / 4) === pick ? 1 : restV
    uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i) * tall)
  }
  return g
}

// A sheet hung by its top edge, facing +z, origin at its middle. It bows a little across and its two foot corners
// curl toward the reader, each by its own amount, as covers do after days in the sun and the damp.
function hung(w: number, h: number, shown: Cell, back: Cell, r: () => number, curl: number) {
  const nu = 5, nv = 6, at: number[] = [], uv: number[] = [], index: number[] = []
  const bow = (r() - .3) * .012, corners = [curl * (.35 + r()), curl * (.35 + r())], wave = r() * 6
  for (const face of [1, -1]) {
    const base = at.length / 3, [u0, v0, u1, v1] = face > 0 ? shown : back
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, s = u * 2 - 1, down = 1 - v
      const corner = corners[s < 0 ? 0 : 1] * s * s * down ** 2.5
      const z = bow * (1 - s * s) * (.3 + down) + corner + Math.sin(wave + v * 5) * .0015 * down
      at.push(s * w / 2 * (1 - corner * 1.2), (v - .5) * h + corner * .35, z - (face < 0 ? .0025 : 0))
      uv.push(face > 0 ? u0 + (u1 - u0) * u : u1 - (u1 - u0) * u, v0 + (v1 - v0) * v)
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const n = base + j * (nu + 1) + i, o = n + nu + 1
      if (face > 0) index.push(n, n + 1, o + 1, n, o + 1, o); else index.push(n, o + 1, n + 1, n, o, o + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index); g.computeVertexNormals()
  return g
}

// A pile of one newspaper, folded, with a few top copies lying askew.
export function pile(k: Parts, sk: Skins, x: number, y: number, z: number, high: number, title: number, seed: number) {
  const r = random(seed * 311 + 7), yaw = (r() - .5) * .08
  k.add(printedBox(FOLD_W, high, FOLD_D, 'top', paperCell(title), cells.edges, Math.min(1, high / .3)), sk.print, { turn: [0, yaw, 0], at: [x, y + high / 2, z] })
  for (let i = 0; i < 3; i++)
    k.add(printedBox(FOLD_W, .004, FOLD_D, 'top', paperCell(title), cells.edges, .02), sk.print,
      { turn: [0, yaw + (r() - .5) * .14, 0], at: [x + (r() - .5) * .016, y + high + .002 + i * .0042, z + (r() - .5) * .016] })
  return y + high + .013
}

// Something heavy on a pile to keep it from the wind: a cobble, a half brick or an iron bar.
export function weight(k: Parts, sk: Skins, x: number, y: number, z: number, kind: number) {
  if (kind === 0) {
    // A water-worn cobble: a rounded lump, flattened, with broad swellings so that no two sides match.
    const g = new T.SphereGeometry(.055, 14, 9), at = g.attributes.position, r = random(91 + Math.round(x * 100)), a = r() * 6, b = r() * 6
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
      const f = 1 + Math.sin(a + px * 38 + pz * 21) * .1 + Math.sin(b + pz * 44 - py * 30) * .07
      at.setXYZ(i, px * f * 1.25, Math.max(py * .62 * f, -.028), pz * f)
    }
    g.computeVertexNormals()
    k.add(g, sk.rough, { at: [x, y + .028, z], turn: [0, r() * 6, 0], uv: p => [sheet.stone[0] + (.5 + (p.x - x) * 3) * .22, sheet.stone[1] + (.5 + (p.z - z) * 3) * .22] })
  } else if (kind === 1) k.box(sk.rough, x, y + .028, z, .11, .056, .1, { cell: sheet.tin, color: '#c98a6a', turn: [0, .4, 0] })
  else k.box(sk.rough, x, y + .012, z, .22, .024, .035, { cell: sheet.tin, turn: [0, -.5, 0] })
}

// One copy lying on the sloping board.
export function single(k: Parts, sk: Skins, x: number, y: number, z: number, slope: number, title: number, yaw = 0) {
  k.add(printedBox(FOLD_W, .006, FOLD_D, 'top', paperCell(title), cells.edges, .03), sk.print, { turn: [slope, yaw, 0], at: [x, y, z] })
}

// A string between two points with things pegged to it: magazines (kind 0) or folded newspapers (kind 1).
export function line(k: Parts, sk: Skins, x0: number, x1: number, y: number, z: number, kind: 0 | 1, seed: number, skip: (x: number) => boolean = () => false) {
  const r = random(seed * 53 + 11), sag = .025, w = kind ? FOLD_W : .21, h = kind ? FOLD_D : .28
  // Titles are taken in a fixed stride from a start that differs for each string, so none hangs beside itself.
  const first = seed * 7
  let hungSoFar = 0
  const dip = (x: number) => y - sag * (1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2)
  k.pipe(matte(), Array.from({ length: 9 }, (_, i): P3 => { const x = x0 + (x1 - x0) * i / 8; return [x, dip(x), z] }), .0025, { color: '#c9c2a8', sides: 4 })
  for (let x = x0 + w / 2 + .03; x < x1 - w / 2; x += w + .012 + r() * .03) {
    // Pegged at the top edge, each hangs nearly plumb, a little turned by the wind.
    const which = (first + 5 * hungSoFar++) % (kind ? 6 : MAGAZINES), turn: P3 = [(r() - .5) * .08, (r() - .5) * .14, (r() - .5) * .05]
    if (skip(x)) continue
    const top = dip(x), cz = z + .007
    if (kind) k.add(hung(w, h, paperCell(which), cells.blank, r, .012), sk.print, { turn, at: [x, top - h / 2 + .012, cz] })
    else k.add(hung(w, h, magazineCell(which), advertCell(which), r, .03), sk.covers, { turn, at: [x, top - h / 2 + .012, cz] })
    // Two sprung wooden pegs to each.
    for (const s of [-1, 1]) k.box(sk.rough, x + s * w * .3, top + .004, z + .004, .012, .05, .016, { cell: sheet.deal, color: '#e2cfa4' })
  }
}

// The glass case: a deal frame glazed on the front, the top and the ends, two shelves of cigarettes over a floor of
// sweets, chewing gum and matches, and two jars on top.
export function glassCase(k: Parts, sk: Skins, x: number, y: number, z: number) {
  const w = .42, h = .38, d = .3, post = .022, r = random(404)
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2
  for (const px of [x0, x1]) for (const pz of [z0, z1]) timber(k, sk.rough, [px, y, pz], [px, y + h, pz], post, post, sheet.green)
  for (const py of [y + post / 2, y + h - post / 2]) {
    for (const pz of [z0, z1]) timber(k, sk.rough, [x0, py, pz], [x1, py, pz], post, post, sheet.green)
    for (const px of [x0, x1]) timber(k, sk.rough, [px, py, z0], [px, py, z1], post, post, sheet.green)
  }
  k.box(sk.rough, x, y + h / 2, z0 + .004, w - .02, h - .02, .008, { cell: sheet.deal, color: '#b9b09a' })
  k.box(sk.rough, x, y + .012, z, w - .02, .012, d - .02, { cell: sheet.deal })
  // Panes: front, top and the two ends.
  k.quad(sk.glass, [x0, y, z1 - .006], [x1, y, z1 - .006], [x1, y + h, z1 - .006], [x0, y + h, z1 - .006], { cell: [.1, .5, .7, 1] })
  k.quad(sk.glass, [x0, y + h - .006, z1], [x1, y + h - .006, z1], [x1, y + h - .006, z0], [x0, y + h - .006, z0], { cell: [.3, .55, .9, 1] })
  for (const px of [x0 + .006, x1 - .006]) k.quad(sk.glass, [px, y, z0], [px, y, z1], [px, y + h, z1], [px, y + h, z0], { cell: [.5, .5, .95, 1] })
  // Two glass shelves of cigarette packs, standing in rows with one or two fallen flat.
  for (const [row, sy] of [[0, y + .25], [1, y + .135]] as const) {
    k.box(sk.glass, x, sy - .004, z, w - .03, .005, d - .04, { cell: [.2, .6, .6, .9] })
    for (let i = 0; i < 6; i++) {
      const brand = (i + row * 3) % PACKS, px = x0 + .05 + i * .064
      for (let j = 0; j < 3; j++) k.add(printedBox(.054, .086, .021, 'front', packCell(brand), packCell(brand)), sk.print, { at: [px, sy + .043, z1 - .06 - j * .026], turn: [-.06, (r() - .5) * .1, 0] })
    }
  }
  // The floor of the case: sweets in their boxes, chewing gum and matches.
  const [u0, v0, u1, v1] = cells.sweets
  for (let i = 0; i < 8; i++) {
    const cu = u0 + (i % 4) * (u1 - u0) / 4, cv = v0 + (1 - Math.floor(i / 4)) * (v1 - v0) / 2, cell: Cell = [cu, cv, cu + (u1 - u0) / 4, cv + (v1 - v0) / 2]
    if (i < 5) k.add(printedBox(.07, .05, .06, 'front', cell, cell), sk.print, { at: [x0 + .06 + i * .076, y + .045, z1 - .07], turn: [-.2, (r() - .5) * .2, 0] })
    else k.add(printedBox(.07, .035, .06, 'top', cell, cell), sk.print, { at: [x0 + .07 + (i - 5) * .09, y + .036, z1 - .17], turn: [0, (r() - .5) * .4, 0] })
  }
  k.add(printedBox(.09, .03, .09, 'top', cells.gum, cells.gum), sk.print, { at: [x1 - .07, y + .034, z1 - .19], turn: [0, .2, 0] })
  for (let i = 0; i < 3; i++) k.add(printedBox(.05, .016, .036, 'top', cells.matches, cells.matches), sk.print, { at: [x1 - .08, y + .058 + i * .0165, z1 - .19 + i * .004], turn: [0, .2 + i * .25, 0] })
  // On top: two screw-top jars of loose sweets and a tin for the coins.
  for (const [jx, hue] of [[x0 + .09, ['#c2342c', '#e9c04a', '#2f7a4a']], [x0 + .22, ['#f1ecdc', '#d9578a', '#e07a2a']]] as const) {
    k.add(new T.CylinderGeometry(.052, .052, .13, 16, 1, true), sk.glass, { at: [jx, y + h + .065, z - .03], cell: [.2, .5, .8, 1] })
    k.add(new T.CylinderGeometry(.054, .054, .022, 16), gloss(), { at: [jx, y + h + .141, z - .03], color: '#b3221a' })
    for (let i = 0; i < 46; i++) {
      const a = r() * 7, rad = Math.sqrt(r()) * .04
      k.add(new T.OctahedronGeometry(.011, 1), gloss(), { at: [jx + Math.cos(a) * rad, y + h + .012 + r() * .085, z - .03 + Math.sin(a) * rad], color: hue[i % 3], scale: [1.3, .8, 1] })
    }
  }
  k.add(new T.CylinderGeometry(.045, .045, .05, 14), metal(), { at: [x1 - .08, y + h + .025, z + .03], color: '#9a8f6a' })
  k.add(new T.CylinderGeometry(.04, .04, .004, 14), matte(), { at: [x1 - .08, y + h + .046, z + .03], color: '#2a2622' })
}
