import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'

// Rubbish left in a passage. Metres, origin on the floor under each piece.

// A tied black refuse sack slumped on the floor, about 0.45 m across.
export function refuseSack(seed = 1) {
  const r = random(seed * 97), g = new T.Group()
  const profile = [[0, 0], [.17, .002], [.225, .045], [.235, .11], [.205, .185], [.14, .25], [.075, .29], [.03, .31], [.028, .325]]
  const body = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48)
  const at = body.attributes.position, phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x), rise = y / .325
    // Gathers run up into the tie; hard things inside push out corners below.
    const gather = .13 * Math.sin(a * 9 + Math.sin(a * 2) * 2) * rise * rise
    const lumps = .12 * Math.sin(a * 3 + phase + y * 17) * (1 - rise) + .06 * Math.sin(a * 7 - y * 41)
    const k = 1 + gather + lumps
    at.setXYZ(i, x * k, y + (y > .02 ? .018 * Math.sin(a * 5 + phase) * Math.sin(y * 29) : 0), z * k * 1.08)
  }
  body.computeVertexNormals()
  const ears = [-1, 1].map(side => {
    const ear = new T.ConeGeometry(.045, .13, 7, 3, true)
    ear.scale(1, 1, .35)
    ear.rotateZ(-side * .85)
    ear.translate(side * .05, .355, 0)
    return ear
  })
  const skin = glossy({ color: '#1d1e1f', side: T.DoubleSide, shininess: 45, specular: '#6d7174' }, .16)
  const knot = new T.TorusGeometry(.03, .014, 6, 14)
  knot.rotateX(Math.PI / 2)
  knot.translate(0, .318, 0)
  g.add(new T.Mesh(mergeGeometries([body, ...ears, knot])!, skin))
  return g
}

// An emptied cigarette carton, one end flap open, its printed face up. Brand is invented.
export function emptyCarton() {
  const g = new T.Group(), w = .21, h = .048, d = .12
  const face = () => new T.MeshLambertMaterial({ map: canvasMap(384, 224, c => {
    const r = random(9)
    c.fillStyle = '#9c2b1e'
    c.fillRect(0, 0, 384, 224)
    c.strokeStyle = '#d8b25a'
    c.lineWidth = 7
    c.strokeRect(14, 14, 356, 196)
    c.fillStyle = '#eadcae'
    c.textAlign = 'center'
    c.font = 'bold 84px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u{91d1}\u{9f8d}', 192, 112)
    c.font = 'bold 34px Georgia,serif'
    c.fillText('GOLDEN DRAGON', 192, 164)
    c.font = '20px Arial,sans-serif'
    c.fillText('200 CIGARETTES', 192, 195)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = r() < .5 ? '#e6d6bc44' : '#2a140c55'
      c.fillRect(r() * 384, r() * 224, 1 + r() * r() * 22, 1 + r() * 4)
    }
  }) })
  const board = new T.MeshLambertMaterial({ color: '#8e3022' }), inside = new T.MeshLambertMaterial({ color: '#8d7c5e', side: T.DoubleSide })
  const body = new T.BoxGeometry(w, h, d, 8, 2, 4), at = body.attributes.position
  // Trodden on: the middle of the lid has given way and one corner is crushed.
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    if (y > 0) at.setY(i, y - .014 * Math.max(0, 1 - ((x - .02) / .08) ** 2 - (z / .07) ** 2) - (x > .09 && z > .03 ? .018 : 0))
  }
  body.computeVertexNormals()
  const shell = new T.Mesh(body, board)
  shell.position.y = h / 2
  // The printed lid follows the crushed top, a hair above it.
  const lid = new T.PlaneGeometry(w * .985, d * .975, 8, 4)
  lid.rotateX(-Math.PI / 2)
  const top = lid.attributes.position
  for (let i = 0; i < top.count; i++) {
    const x = top.getX(i), z = top.getZ(i)
    top.setY(i, h - .014 * Math.max(0, 1 - ((x - .02) / .08) ** 2 - (z / .07) ** 2) - (x > .09 && z > .03 ? .018 : 0) + .0012)
  }
  lid.computeVertexNormals()
  g.add(new T.Mesh(lid, face()))
  const flap = new T.Mesh(new T.PlaneGeometry(.05, d * .96), inside)
  flap.position.set(w / 2 + .021, .02, 0)
  flap.rotation.set(-Math.PI / 2, 0, 0)
  flap.rotateY(.42)
  g.add(shell, flap)
  return g
}
