import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const wide = .15, high = .14, depth = .008
const fixing = .062
const shell = new RoundedBoxGeometry(wide, high, depth, 2, .0035)

// Project one coat across the rolled edge. The sides pick up only the outermost enamel.
const positions = shell.attributes.position
for (let i = 0; i < positions.count; i++) {
  shell.attributes.uv.setXY(i, .5 + positions.getX(i) / wide, .5 + positions.getY(i) / high)
}

export function enamelNumber(label: string | number, seed = 1) {
  const text = String(label), r = random(seed * 733 + text.length)
  const map = canvasMap(300, 280, c => {
    c.fillStyle = '#183b68'
    c.fillRect(0, 0, 300, 280)
    c.strokeStyle = '#eee9d9'
    c.lineWidth = 7
    c.beginPath()
    c.roundRect(15, 15, 270, 250, 13)
    c.stroke()
    c.fillStyle = '#faf5e5'
    c.font = 'bold 235px Arial'
    c.textAlign = 'center'
    const metrics = c.measureText(text)
    c.fillText(text, 150, 140 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2, 206)

    // Water carries oxide down from the screw seats. Keep the stroke of each figure clear.
    for (const x of [150 - fixing * 2000, 150 + fixing * 2000]) {
      const stain = c.createRadialGradient(x, 140, 8, x, 140, 21)
      stain.addColorStop(0, '#502910')
      stain.addColorStop(1, 'rgba(153,75,29,0)')
      c.fillStyle = stain
      c.fillRect(x - 21, 119, 42, 42)
      for (let i = 0; i < 5; i++) {
        c.fillStyle = 'rgba(151,73,31,.22)'
        c.fillRect(x - 6 + r() * 10, 148, 1 + r() * 4, 15 + r() * 117)
      }
    }
    for (let i = 0; i < 65; i++) {
      const horizontal = r() < .55, inset = 4 + r() ** 3 * 13
      const x = horizontal ? r() * 300 : r() < .5 ? inset : 300 - inset
      const y = horizontal ? (r() < .35 ? inset : 280 - inset) : r() * 280
      for (let j = 0; j < 6; j++) {
        c.fillStyle = j < 2 ? '#9e603b' : '#382e26'
        c.fillRect(x + r() * 5, y + r() * 4, 1 + r() * 3, 1 + r() * 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, roughness: .31, metalness: .08 })
}

// Two bevelled halves leave a real screwdriver slot above a dark steel disc.
const seat = new T.CylinderGeometry(.0056, .006, .0014, 16).rotateX(Math.PI / 2)
const cap = new T.Shape()
cap.absarc(0, 0, .005, .16, Math.PI - .16, false)
cap.closePath()
const half = new T.ExtrudeGeometry(cap, {
  depth: .0007, bevelSize: .00035, bevelThickness: .00035, bevelSegments: 1, curveSegments: 6,
})
const iron = new T.MeshStandardMaterial({ color: '#39291f', roughness: .76, metalness: .4 })
const steel = new T.MeshStandardMaterial({ color: '#99816a', roughness: .5, metalness: .65 })

// Metres, facing +Z with the wall at zero. Shorten runoff above other fittings.
export function unitNumberPlate(label: string, seed = 1, runoff = .24) {
  const g = new T.Group(), plate = new T.Group(), r = random(seed * 733 + 11)
  const body = new T.Mesh(shell, enamelNumber(label, seed))
  body.position.z = .001 + depth / 2
  plate.add(body)
  plate.rotation.z = (r() - .5) * .04
  g.add(plate)
  for (const side of [-1, 1]) {
    const screw = new T.Mesh(seat, iron)
    screw.position.set(side * fixing, 0, .0098)
    screw.rotation.z = r() * Math.PI
    for (const angle of [0, Math.PI]) {
      const head = new T.Mesh(half, steel)
      head.position.z = .00115
      head.rotation.z = angle
      screw.add(head)
    }
    plate.add(screw)
  }

  // Start behind the bottom lip so a tilted plate still sheds straight down the wall.
  const map = canvasMap(150, 256, c => {
    for (const x of [75 - fixing * 1000, 75 + fixing * 1000]) {
      for (let i = 0; i < 6; i++) {
        const length = 48 + r() * 208, fade = c.createLinearGradient(0, 0, 0, length)
        fade.addColorStop(0, 'rgba(96,52,24,.35)')
        fade.addColorStop(1, 'rgba(96,52,24,0)')
        c.fillStyle = fade
        c.fillRect(x - 4 + r() * 7, 0, 1 + r() * 3, length)
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  const stain = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map })
  const run = new T.Mesh(new T.PlaneGeometry(wide, runoff), stain)
  run.position.set(0, .003 - (high + runoff) / 2, .0005)
  g.add(run)
  return g
}
