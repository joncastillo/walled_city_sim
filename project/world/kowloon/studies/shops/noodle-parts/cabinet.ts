import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carton } from '../../../../../components/props/carton'
import { T, canvasMap, place, random, rod } from '../kit'
import { storeTin } from './tin'

// Chipped edges scatter the light. Hands polish a smaller area around the turn catch.
function enamel(seed: number, catchU?: number) {
  const paint = (rough: boolean) => canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = rough ? '#838383' : '#a8904a'
    c.fillRect(0, 0, 256, 256)
    function stain(x: number, y: number, size: number, color: string) {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, color)
      fade.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 40; i++) {
      const shade = i % 2 ? '#6a4a1c30' : '#d8c88a28'
      stain(r() * 256, r() * 256, 20 + r() * 70, rough ? '#c0c0c018' : shade)
    }
    if (catchU !== undefined) {
      stain(catchU * 256 - 5, 132, 41, rough ? '#343434ed' : '#56371296')
      stain(catchU * 256, 128, 20, rough ? '#484848cc' : '#efdb984d')
    }
    for (let i = 0; i < 24; i++) {
      c.fillStyle = rough ? '#cccccc55' : '#45290932'
      c.fillRect(r() * 256, r() ** 3 * 190, 1 + r() * 2, 15 + r() * 80)
    }
    for (let i = 0; i < 800; i++) {
      const edge = i % 6
      const x = edge === 0 ? r() ** 4 * 30 : edge === 1 ? 256 - r() ** 4 * 30 : r() * 256
      const y = edge === 2 ? r() ** 4 * 24 : edge === 3 ? 256 - r() ** 3 * 45 : r() * 256
      const size = edge < 4 ? .5 + r() ** 3 * 4 : .3 + r()
      c.fillStyle = rough ? '#edededcc' : ['#3a1c08ae', '#6a3010a0', '#20140890', '#7a4a1470'][i % 4]
      c.beginPath()
      c.ellipse(x, y, size, size * (.3 + r() * .6), r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  const roughnessMap = paint(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: paint(false), roughnessMap, roughness: 1 })
}

// Workshop stock, in metres from the foot of the carton. The door faces +Z.
export function yellowCabinet(wood: T.Material, iron: T.Material, r: () => number) {
  const g = new T.Group()
  const base = carton(.66, .58, .38, 13)
  g.add(base)
  // The closed flaps still lift under the tape.
  const bottom = new T.Box3().setFromObject(base, true).max.y + .0006
  const body = place(g, new T.Group(), 0, bottom + .35, 0)
  function panel(x: number, y: number, z: number, w: number, h: number, d: number, radius: number, finish: T.Material) {
    const shape = new RoundedBoxGeometry(w, h, d, 2, radius)
    return place(body, new T.Mesh(shape, finish), x, y, z)
  }
  panel(0, 0, 0, .74, .7, .4, .012, enamel(82))
  panel(.23, 0, .207, .012, .66, .012, .003, iron)

  // A narrow dark reveal behind the door, with the raised rails ending inside the stiles.
  const doorX = -.13, width = .464, latch = .04
  panel(doorX, 0, .202, width + .006, .65, .003, .001, iron)
  panel(doorX, 0, .208, width, .644, .008, .003, enamel(83, .5 + (latch - doorX) / width))
  for (const x of [doorX - .22, doorX + .22]) panel(x, 0, .218, .024, .644, .011, .003, iron)
  for (const y of [-.31, .31]) panel(doorX, y, .218, .414, .024, .011, .003, iron)

  const rubbed = new T.MeshStandardMaterial({ color: '#948672', metalness: .76, roughness: .32 })
  for (const y of [-.2, .2]) {
    for (const offset of [-.025, 0, .025]) {
      const mid = y + offset
      rod(body, [-.35, mid - .012, .232], [-.35, mid + .012, .232], .008, offset ? iron : rubbed, 16)
    }
    for (const dy of [-.05, .05]) rod(body, [-.35, y + dy, .224], [-.35, y + dy, .227], .004, rubbed, 6)
  }
  rod(body, [latch, 0, .2125], [latch, 0, .217], .019, iron, 24)
  rod(body, [latch, 0, .2175], [latch, 0, .228], .008, rubbed, 16)
  panel(latch, 0, .234, .014, .058, .011, .004, rubbed).rotation.z = -.13

  const top = .351 + .024
  panel(0, top - .012, 0, .778, .024, .418, .004, wood)
  const colors = ['#5f6e58', '#8a3b28', '#3f5560']
  for (let i = 0; i < 4; i++) {
    const tin = storeTin(.048, .09 + r() * .06, colors[i % 3], i)
    place(body, tin, -.24 + i * .15, top + .0006, .04 + (i % 2) * .04)
  }
  return g
}
