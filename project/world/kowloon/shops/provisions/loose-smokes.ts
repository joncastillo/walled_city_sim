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
    // Short curled strands in the cut end, darker under the edge of the paper.
    c.globalAlpha = 1
    for (let i = 0; i < 260; i++) {
      const x = 32 + r() * 64, y = r() * 64
      c.strokeStyle = ['#351b0e', '#a1602b', '#d49752', '#592711'][i % 4]
      c.lineWidth = .6 + r() * 1.5
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + r() * 10 - 5, y - 5, x + r() * 14 - 7, y + r() * 10 - 5)
      c.stroke()
    }
    const edge = c.createRadialGradient(64, 32, 19, 64, 32, 30)
    edge.addColorStop(0, '#23140500')
    edge.addColorStop(1, '#231405cc')
    c.fillStyle = edge
    c.fillRect(0, 0, 128, 64)
    c.fillStyle = '#fff7e6'
    for (let y = 70; y < 327; y += 4) c.fillRect(0, y, 128, .48)
    c.globalAlpha = .28
    c.fillStyle = '#795937'
    c.fillRect(6, 66, 2, 262)
    c.fillRect(0, 327, 128, 2)
  })
  const segments = 16
  const geometry = new T.CylinderGeometry(.004, .004, .084, segments, 3)
  const { position, normal, uv } = geometry.attributes
  // Fold the upper two bands back inside the wrapper to meet the recessed tobacco.
  for (let i = 0; i < uv.count; i++) {
    const end = normal.getY(i)
    const x = position.getX(i), z = position.getZ(i)
    if (end === 0) {
      const row = Math.floor(i / (segments + 1))
      const inset = row < 2 ? .96 : 1
      const rise = .0001 * Math.sin(5 * Math.atan2(x, z))
      position.setXYZ(i, x * inset, [.04155, .042 + rise, .042 + rise, -.042][row], z * inset)
      if (row === 0) normal.setXYZ(i, -x / .004, 0, -z / .004)
      if (row === 1) normal.setXYZ(i, 0, 1, 0)
      uv.setY(i, [420, 440, 444, 64][row] / 512)
    } else {
      if (end > 0) position.setXYZ(i, x * .96, .04155, z * .96)
      const centre = end > 0 ? 32 : 484
      const scale = end > 0 ? 30 : 25
      uv.setXY(i, .5 + x * scale / .512, 1 - (centre + z * scale / .004) / 512)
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
      // Leave two gaps where singles have been taken.
      if (count === 13 && (i === 1 || i === 6)) continue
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
  cup.add(tumbler())
}

function tumbler() {
  // Radius, height, pressed relief and opacity. The ribs stop below the smooth lip.
  const profile = [
    [0, 0, 0, .36], [.032, 0, 0, .68], [.0345, .001, 0, .64],
    [.036, .004, .0003, .46], [.0363, .008, .0008, .19],
    [.0373, .046, .0008, .1], [.0375, .052, 0, .12],
    [.0375, .054, 0, .42], [.0373, .0555, 0, .62], [.0365, .0562, 0, .72],
    [.0356, .0559, 0, .55], [.0352, .055, 0, .36], [.0351, .052, 0, .1],
    [.0338, .009, 0, .12], [.033, .007, 0, .42], [.03, .0062, 0, .32], [0, .0062, 0, .24],
  ]
  const glass = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 72)
  const { position } = glass.attributes
  const colour = []
  for (let i = 0; i < position.count; i++) {
    const [radius, height, relief, opacity] = profile[i % profile.length]
    const rib = Math.floor(i / profile.length) % 4
    if (relief) {
      const scale = 1 + relief * [0, .8, 1, .8][rib] / radius
      position.setX(i, position.getX(i) * scale)
      position.setZ(i, position.getZ(i) * scale)
    }
    const shade = height < .008 ? .32 : height === .054 ? .45 : 1
    colour.push(.69 * shade, .9 * shade, .85 * shade, opacity)
  }
  glass.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
  glass.computeVertexNormals()
  return new T.Mesh(glass, new T.MeshPhongMaterial({
    vertexColors: true, transparent: true, depthWrite: false, shininess: 75, specular: '#ebfffb',
  }))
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
