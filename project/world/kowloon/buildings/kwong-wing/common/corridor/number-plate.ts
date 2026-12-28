import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Work in millimetres until the finished fitting is mounted. Keep the original
// footprint, colours and screw centres. The edge profile and wear are inferred.
const width = 143, height = 76, fixing = 58
const front = 5, bevel = 1.2, clearance = .3

function finish(rough: boolean) {
  const map = canvasMap(width * 4, height * 4, c => {
    const r = random(19891)
    c.scale(4, 4)
    c.translate(width / 2, height / 2)
    c.fillStyle = rough ? '#535353' : '#294441'
    c.fillRect(-width / 2, -height / 2, width, height)
    c.strokeStyle = c.fillStyle = rough ? '#626262' : '#f4edd7'
    c.lineWidth = 1.6
    c.beginPath()
    c.roundRect(-66.5, -33, 133, 66, 3)
    c.stroke()
    c.font = 'bold 56px Arial, sans-serif'
    const bounds = c.measureText('1A')
    c.fillText('1A', -bounds.width / 2, (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2)

    // Dull deposits collect under the screw heads and along the upper lip.
    for (const x of [-fixing, fixing]) {
      const stain = c.createRadialGradient(x, 0, 3.8, x, .9, 7.5)
      stain.addColorStop(0, rough ? '#dddddd' : '#26180eda')
      stain.addColorStop(1, '#59341400')
      c.fillStyle = stain
      c.fillRect(x - 8, -8, 16, 17)
    }
    for (let i = 0; i < 2400; i++) {
      const x = (r() - .5) * width, y = height * (i % 3 ? r() : r() ** 5) - height / 2
      c.fillStyle = rough ? '#ffffff44' : i % 4 ? '#120d0726' : '#ecddbd30'
      c.fillRect(x, y, .15 + r() * .5, .25)
    }
    // Break the glaze in small clusters where the metal bends.
    for (let i = 0; i < 13; i++) {
      const x = (r() - .5) * (width - 8), y = (i % 3 ? 1 : -1) * (height / 2 - r() * 1.5)
      for (let j = 0; j < 10; j++) {
        c.fillStyle = rough ? '#dbdbdb' : j < 4 ? '#98603b' : '#37271c'
        c.beginPath()
        c.ellipse(x + r() * 3 - 1.5, y + r() - .5, .2 + r() * .7, .1 + r() * .5, r(), 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  if (rough) map.colorSpace = T.NoColorSpace
  return map
}

function shell() {
  const x = width / 2 - bevel, y = height / 2 - bevel, radius = 4
  const outline = new T.Shape()
  outline.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false)
  outline.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false)
  outline.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false)
  outline.absarc(x - radius, -y + radius, radius, Math.PI * 1.5, Math.PI * 2, false)
  outline.closePath()
  const body = new T.ExtrudeGeometry(outline, {
    depth: front - clearance - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 4,
  })
  body.translate(0, 0, clearance + bevel)
  const { position, uv } = body.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / width, .5 + position.getY(i) / height)
  }
  return new T.Mesh(body, new T.MeshStandardMaterial({ map: finish(false), roughnessMap: finish(true) }))
}

// Two rounded halves leave the darker metal at the bottom of the driver slot visible.
function screwHead() {
  const head = new T.Group()
  const base = new T.Mesh(new T.CylinderGeometry(4.5, 4.3, 1, 32),
    new T.MeshStandardMaterial({ color: '#59402a', metalness: .55, roughness: .6 }))
  base.rotation.x = Math.PI / 2
  base.position.z = .5
  head.add(base)
  const arc = new T.Shape(), angle = Math.asin(.85 / 4.1)
  arc.absarc(0, 0, 4.1, angle, Math.PI - angle, false)
  arc.closePath()
  const cap = new T.ExtrudeGeometry(arc, {
    depth: .55, bevelThickness: .35, bevelSize: .35, bevelSegments: 3, curveSegments: 8,
  })
  const brass = new T.MeshStandardMaterial({ color: '#a47e50', metalness: .72, roughness: .43 })
  for (const turn of [0, Math.PI]) {
    const half = new T.Mesh(cap, brass)
    half.rotation.z = turn
    half.position.z = 1.4
    head.add(half)
  }
  return head
}

// Centre on the wall, facing +Z. Preview from wingHall1 above the north door.
export function numberPlate1A() {
  const plate = new T.Group()
  plate.name = '1A / Number plate'
  plate.scale.setScalar(.001)
  plate.add(shell())
  const head = screwHead()
  for (const side of [-1, 1]) {
    const screw = side < 0 ? head : head.clone()
    screw.position.set(side * fixing, 0, front + .1)
    screw.rotation.z = side < 0 ? -.38 : 1.16
    plate.add(screw)
  }
  return plate
}
