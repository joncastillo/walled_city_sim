import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { repaint } from '../../../../materials/painted'

// Local to the cigarette case. Its 26 mm top rail is centred 12 mm below nominal height.
export function looseSmokes(cigarettes: T.Group, top = .921) {
  const display = new T.Group()
  display.position.y = top + .00015
  cigarettes.add(display)
  sticks(display)
  matches(display)
  priceCard(display)
}

// One sheet for the wrapper, cork paper and cut ends. Keep the ends capped on phones too.
function cigarette() {
  const map = canvasMap(128, 512, c => {
    const r = random(1907)
    c.fillStyle = '#eee9dc'
    c.fillRect(0, 0, 128, 512)
    c.fillStyle = '#c58d51'
    c.fillRect(0, 328, 128, 128)
    c.fillStyle = '#754322'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 3400; i++) {
      const y = r() * 456
      c.fillStyle = r() < .5 ? '#ffefc6' : '#452916'
      c.globalAlpha = y < 64 ? .42 : y > 328 ? .32 : .055
      c.fillRect(r() * 128, y, 1 + r() * 3, 1 + r())
    }
    c.globalAlpha = .28
    c.fillStyle = '#795937'
    c.fillRect(6, 66, 2, 262)
    c.fillRect(0, 327, 128, 2)
  })
  const geometry = new T.CylinderGeometry(.004, .004, .084, 12)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const end = normal.getY(i)
    if (end === 0) uv.setY(i, (64 + 380 * uv.getY(i)) / 512)
    else {
      const centre = end > 0 ? 32 : 484
      const scale = end > 0 ? 30 : 25
      uv.setXY(i, .5 + position.getX(i) * scale / .512, 1 - (centre + position.getZ(i) * scale / .004) / 512)
    }
  }
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: .89 }))
}

function sticks(parent: T.Group) {
  const cup = new T.Group()
  cup.position.set(-.19, 0, .11)
  parent.add(cup)
  const stick = cigarette(), r = random(88)
  // Stagger the feet on three rings. Each ring fans out less than the one around it.
  for (const [count, radius, spread] of [[3, .0055, .001], [8, .015, .004], [13, .025, .008]]) {
    for (let i = 0; i < count; i++) {
      const angle = (i + .18 * count + .09 * r()) * 2 * Math.PI / count
      const lean = spread * (.7 + .3 * r()) / .084
      const radial = new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
      const axis = radial.clone().multiplyScalar(lean)
      axis.y = Math.sqrt(1 - lean * lean)
      const roll = stick.clone()
      roll.position.copy(radial).multiplyScalar(radius)
      roll.position.y = .0063 + .004 * lean
      roll.position.addScaledVector(axis, .042)
      roll.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
      roll.rotateY(r() * 2 * Math.PI)
      cup.add(roll)
    }
  }
  // A heavy heel and rolled lip. The outer row clears the inner rim even at full lean.
  const profile = [[0, 0], [.032, 0], [.0345, .001], [.036, .004], [.0363, .008], [.0375, .054],
    [.0373, .0555], [.0365, .0562], [.0356, .0559], [.0352, .055], [.0338, .009], [.033, .007],
    [.03, .0062], [0, .0062]]
  const glass = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36)
  cup.add(new T.Mesh(glass, new T.MeshPhongMaterial({
    color: '#c7dfd6', transparent: true, opacity: .29, depthWrite: false, shininess: 100, specular: '#b6c6c2',
  })))
}

function matches(parent: T.Group) {
  const sleeve = new RoundedBoxGeometry(.058, .021, .038, 1, .0008)
  const ochre = new T.MeshStandardMaterial({ color: '#b8952e', roughness: .78 })
  const striker = new T.MeshStandardMaterial({ roughness: .96, map: canvasMap(192, 48, c => {
    const r = random(407)
    c.fillStyle = '#693f31'
    c.fillRect(0, 0, 192, 48)
    for (let i = 0; i < 1900; i++) {
      c.fillStyle = r() < .5 ? '#c1896055' : '#30181188'
      c.fillRect(r() * 192, r() * 48, 2, 2)
    }
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = '#31191277'
      c.beginPath()
      c.moveTo(r() * 70, 15 + r() * 29)
      c.lineTo(104 + r() * 88, r() * 26)
      c.stroke()
    }
  }) })
  const pack = new T.Group()
  pack.add(new T.Mesh(sleeve, ochre))
  box(pack, [0, .0107, 0], [.048, .0002, .03], '#a5352a')
  box(pack, [0, .01095, 0], [.028, .0001, .014], '#ddd2ae')
  for (const s of [-1, 1]) {
    box(pack, [0, 0, s * .0192], [.052, .015, .0002], striker)
    box(pack, [s * .0293, 0, 0], [.0004, .017, .034], '#cbbd98')
  }
  for (const [x, y, turn] of [[-.083, .0105, .2], [-.085, .0321, -.15], [.001, .0105, -.5]]) {
    const piece = pack.clone()
    piece.position.set(x, y, .12)
    piece.rotation.y = turn
    parent.add(piece)
  }
}

function priceCard(parent: T.Group) {
  const card = new T.Group()
  const tilt = .18
  card.position.set(.14, .0425 * Math.cos(tilt) + .0009 * Math.sin(tilt), .13)
  card.rotation.x = -tilt
  const face = new T.Mesh(new T.PlaneGeometry(.17, .085), new T.MeshLambertMaterial({ emissive: '#1c1a12' }))
  repaint(face, 'cardsmokes')
  face.position.z = .0011
  card.add(face)
  box(card, [0, 0, 0], [.17, .085, .0018], '#9a875f')
  parent.add(card)
  // Folded carton prop. The upper front corner stops just behind the card back.
  const hinge = new T.Vector3(0, .013, -.0011).applyEuler(card.rotation).add(card.position)
  const slope = .48
  const height = (hinge.y - .001 * Math.sin(slope)) / Math.cos(slope)
  const support = box(parent, [hinge.x, hinge.y / 2, hinge.z - (height * Math.sin(slope) + .001 * Math.cos(slope)) / 2],
    [.037, height, .001], '#89744f')
  support.rotation.x = slope
}
