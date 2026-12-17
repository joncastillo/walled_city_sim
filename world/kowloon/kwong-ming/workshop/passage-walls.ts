import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { paintedMap } from '../../../../materials/painted'
import { aged } from '../../../../materials/oxidation'
import { halfWidth, laneStart } from './map'

type Kind = 'hollowblock' | 'iron' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'
let count = 0

// A ragged area where the wall surface differs. No two share an outline.
function scar(kind: Kind, width: number, height: number, seed: number, tint: string) {
  const r = random(seed)
  const mask = canvasMap(256, 256, c => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#fff'
    for (let k = 0; k < 4; k++) {
      const x = 80 + r() * 96, y = 80 + r() * 96, size = 30 + r() * 46
      c.beginPath()
      for (let i = 0; i <= 26; i++) {
        const a = i / 26 * 6.283, far = size * (.55 + r() * .75)
        const px = x + Math.cos(a) * far, py = y + Math.sin(a) * far
        if (i) c.lineTo(px, py)
        else c.moveTo(px, py)
      }
      c.fill()
    }
  })
  mask.colorSpace = T.NoColorSpace
  mask.channel = 1
  const shape = new T.PlaneGeometry(width, height)
  const uv = shape.attributes.uv, dx = r(), dy = r()
  shape.setAttribute('uv1', uv.clone())
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 1.1 + dx, uv.getY(i) * height / 1.1 + dy)
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map: paintedMap(kind, 'color'), normalMap: paintedMap(kind, 'normal'),
    color: tint, roughness: .85, alphaMap: mask, alphaTest: .5 }))
}

// Torn handbills: drain clearing, rooms to let, bonesetting and the like.
function bill(text: string, seed: number) {
  const r = random(seed)
  const paper = ['#d8cfae', '#c96a4a', '#d2b45a', '#cfd0c4'][Math.floor(r() * 4)]
  const map = canvasMap(128, 192, c => {
    c.fillStyle = paper
    c.beginPath()
    c.moveTo(4 + r() * 10, 4)
    for (let x = 20; x < 128; x += 18) c.lineTo(x, r() * 12)
    c.lineTo(124, 188 - r() * 60)
    for (let x = 108; x > 0; x -= 18) c.lineTo(x, 188 - r() * 30)
    c.fill()
    c.fillStyle = paper === '#c96a4a' ? '#2a1a10' : '#8a2018'
    c.textAlign = 'center'
    c.font = 'bold 44px KaiTi,"Microsoft JhengHei",serif'
    ;[...text].forEach((letter, i) => c.fillText(letter, 64, 52 + i * 46))
    for (let i = 0; i < 700; i++) {
      c.fillStyle = 'rgba(40,30,18,' + r() * .25 + ')'
      c.fillRect(r() * 128, r() * 192, 2, 2)
    }
  })
  return new T.Mesh(new T.PlaneGeometry(.17, .255), new T.MeshLambertMaterial({ map, transparent: true, alphaTest: .4 }))
}

// Stains, repairs, paper and pipes along the arrival passage. Placements are inferred.
export function passageWalls(g: T.Group) {
  const r = random(907), iron = aged('#56554a'), rust = aged('#6e4730')
  const north = laneStart - halfWidth, south = laneStart + halfWidth
  function hang(mesh: T.Mesh, side: number, x: number, y: number, turn = 0) {
    // side -1 is the north wall, facing +Z.
    const out = .003 + (count++ % 40) * .00035
    mesh.position.set(x, y, side < 0 ? north + out : south - out)
    mesh.rotation.set(0, side < 0 ? 0 : Math.PI, turn)
    g.add(mesh)
  }
  const scars: [number, number, number, Kind, number, number, string][] = [
    [-1, 2.1, 1.7, 'hollowblock', .9, 1.3, '#cfc6b8'], [-1, 3.3, .45, 'iron', 1.1, .85, '#8d857a'],
    [-1, 4.3, 2.35, 'oldhall', 1.0, .9, '#b9ae98'], [-1, 5.5, 1.15, 'stairplaster', 1.2, 1.5, '#a9a294'],
    [-1, 6.7, 2.55, 'hollowblock', .75, .7, '#b7a793'], [-1, 7.7, .6, 'lanefloor', 1.0, 1.0, '#b9b0a2'],
    [-1, 8.4, 1.9, 'plaster', .8, 1.2, '#8f8676'], [1, 1.95, .8, 'gate', .6, 1.2, '#9c9288'],
    [1, 3.9, 2.0, 'stairplaster', .9, 1.0, '#97907e'], [1, 4.55, .5, 'hollowblock', .8, .85, '#c4bbae'],
    [1, 5.7, 1.45, 'oldhall', 1.1, 1.7, '#c2b7a0'], [1, 8.15, 2.3, 'iron', .9, .8, '#b0a595'],
    [1, 8.4, .55, 'plaster', .7, .9, '#7e776a'],
  ]
  scars.forEach(([side, x, y, kind, width, height, tint], i) => hang(scar(kind, width, height, 31 + i * 17, tint), side, x, y))
  const bills: [number, number, number, string][] = [
    [-1, 2.75, 1.55, '\u{901a}\u{6e20}'], [-1, 4.75, 1.42, '\u{62db}\u{79df}'], [-1, 4.96, 1.5, '\u{901a}\u{6e20}'], [-1, 6.2, 1.7, '\u{8dcc}\u{6253}'],
    [-1, 7.25, 1.38, '\u{6536}\u{8cb7}'], [1, 4.3, 1.55, '\u{88c1}\u{8863}'], [1, 5.45, 1.62, '\u{62db}\u{79df}'], [1, 8.0, 1.45, '\u{901a}\u{6e20}'],
  ]
  bills.forEach(([side, x, y, text], i) => hang(bill(text, 211 + i * 29), side, x, y, (r() - .5) * .22))
  // Pipes of different gauges with their clamps, and a junction box feeding loose flex.
  for (const [x, radius, finish] of [[2.45, .036, iron], [3.85, .055, rust], [3.98, .022, iron], [6.15, .03, rust]] as const) {
    rod(g, [x, 0, north + .08], [x, 3.18, north + .08], radius, finish, 12)
    for (const y of [.5 + r() * .4, 1.8 + r() * .5]) box(g, [x, y, north + .045], [radius * 2 + .06, .03, .09], '#3c3a32')
  }
  rod(g, [3.85, 1.2 + r() * .2, north + .08], [6.15, 1.95, north + .08], .018, rust, 8)
  box(g, [7.55, 2.3, north + .045], [.24, .3, .09], '#5a5e52')
  box(g, [2.3, 2.45, south - .04], [.18, .22, .08], '#6b5b45')
  for (let i = 0; i < 6; i++) {
    const y = 2.42 - i * .012, from = 7.5 + i * .02
    wire(g, [[from, y - .1, north + .08], [from - .7 - r() * .5, y - .25 - r() * .45, north + .06 + r() * .03],
      [from - 1.9 - r() * .9, 2.6 + r() * .3, north + .05], [1.7 + r() * .5, 2.9 + r() * .2, north + .06]], .006 + r() * .006, ['#242320', '#5a2a1e', '#77705c'][i % 3])
  }
}
