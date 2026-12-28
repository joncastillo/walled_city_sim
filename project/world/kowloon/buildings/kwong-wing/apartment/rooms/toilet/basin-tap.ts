import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { castTap } from './tap-casting'

const finishes = new Map<string, T.MeshPhongMaterial>()

// Darken the two joints of a casting. On the handle the high ends
// instead show the brighter alloy exposed by hands.
function alloy(bay: number, grip = false) {
  const key = bay + (grip ? '-grip' : '-body')
  const prior = finishes.get(key)
  if (prior) return prior
  const map = canvasMap(256, 256, c => {
    const r = random(171 + bay)
    const base = ['#95703a', '#886938', '#796746'][bay]
    const shade = c.createLinearGradient(0, 0, 0, 256)
    for (const [stop, color] of [
      [0, grip ? '#c8974d' : '#433922'], [.1, grip ? '#be8e42' : '#645333'],
      [.33, base], [.5, grip ? '#755027' : base], [.76, base],
      [.91, grip ? '#bd8a40' : '#625037'], [1, grip ? '#cc9f55' : '#413822'],
    ] as const) shade.addColorStop(stop, color)
    c.fillStyle = shade
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 220; i++) {
      const x = r() * 256, y = r() ** 1.8 * 128
      c.fillStyle = i % 3 ? '#3c342511' : '#ffe89a12'
      for (let j = 0; j < 28; j++)
        c.fillRect(x + r() * 10, (i % 2 ? y : 256 - y) + r() * 7, r() * 2, r() * 2)
    }
    if (bay !== 0) return
    // Fine hand scuffs on the ends, patchy oxidation at damp joints.
    for (let i = 0; i < 640; i++) {
      const x = r() * 256, y = r() ** 2 * 60
      if (grip) {
        c.fillStyle = i % 2 ? '#ffe7a329' : '#603b1a21'
        c.fillRect(x, y, 1 + r() * 12, .6)
      } else {
        c.fillStyle = i % 4 ? '#46685449' : '#d1c48b4d'
        c.fillRect(x, i % 3 ? y : 256 - y, 1 + r() * 3, 1 + r() * 2)
      }
    }
  })
  const finish = new T.MeshPhongMaterial({
    map, shininess: grip ? 72 : 38, specular: grip ? '#dcb56b' : '#a68b58',
  })
  if (bay === 0) {
    finish.specularMap = map
    finish.bumpMap = map
    finish.bumpScale = grip ? .00004 : .00009
  }
  finishes.set(key, finish)
  return finish
}

// U17 shows a T handle on a rounded brass valve. The dimensions and
// wall connection are inferred for the small basin on Kwong Wing 1/F.
export function basinTap(g: T.Group, wall: number, y: number, z: number, bay: number) {
  const brass = alloy(bay)
  if (bay === 0) {
    castTap(g, wall, y, z, brass, alloy(bay, true))
    outlet(g, wall - .14, y - .05, z, bay)
    return
  }
  const neck = wall - .065
  const flange = turned(g, 'Basin escutcheon', [wall, y, z], [
    [0, 0], [.032, 0], [.033, .002], [.032, .004], [.029, .005],
    [.027, .008], [.023, .01], [.016, .011], [.015, .015], [0, .015],
  ], brass, 36)
  flange.rotation.z = Math.PI / 2
  rod(g, [wall - .012, y, z], [neck, y, z], .012, brass, 24)
  turned(g, 'Valve body', [neck, y, z], [
    [0, -.018], [.01, -.017], [.016, -.013], [.019, -.007], [.02, 0],
    [.019, .007], [.016, .014], [.013, .018], [.013, .022], [0, .022],
  ], brass, 32)
  rod(g, [neck, y + .022, z], [neck, y + .031, z], .015, brass, 6)
  rod(g, [neck, y + .031, z], [neck, y + .05, z], .006, brass, 18)
  const handle = turned(g, 'Cross handle', [neck, y + .05, z - .036], [
    [0, 0], [.004, .001], [.006, .004], [.006, .008], [.005, .016],
    [.005, .027], [.008, .033], [.008, .039], [.005, .045],
    [.005, .056], [.006, .064], [.006, .068], [.004, .071], [0, .072],
  ], alloy(bay, true), 18)
  handle.rotation.x = Math.PI / 2
  const path = new T.CubicBezierCurve3(
    new T.Vector3(neck, y, z), new T.Vector3(wall - .13, y, z),
    new T.Vector3(wall - .14, y - .004, z), new T.Vector3(wall - .14, y - .05, z),
  )
  const spout = new T.Mesh(new T.TubeGeometry(path, 24, .012, 20), brass)
  const uv = spout.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i))
  spout.name = 'Basin bib tap'
  g.add(spout)
  outlet(g, wall - .14, y - .05, z, bay)
}

function outlet(g: T.Group, x: number, y: number, z: number, bay: number) {
  const key = bay + '-outlet'
  if (!finishes.has(key)) {
    const map = canvasMap(256, 96, c => {
      const r = random(51 + bay)
      c.fillStyle = '#958874'
      c.fillRect(0, 0, 256, 96)
      c.fillStyle = '#484737'
      c.fillRect(0, 7, 256, 10)
      c.fillRect(0, 52, 256, 6)
      for (let i = 0; i < 95; i++) {
        const u = 4 + r() * 248
        const seam = i % 4 ? 56 : 18
        const v = seam + 2 * Math.sin(u * Math.PI / 32)
        for (let j = 0; j < 26; j++) {
          c.fillStyle = j % 3 ? '#e5d8a952' : '#59644954'
          c.fillRect(u + r() * 6 - 3, v + r() ** 2 * 10, r() * 1.5, r() * 1.6)
        }
      }
    })
    finishes.set(key, new T.MeshPhongMaterial({ map, shininess: 52, specular: '#999184' }))
  }
  if (bay === 0) {
    // The return lip and the recessed bore share one rim, even on low.
    turned(g, 'Tap outlet sleeve', [x, y, z], [
      [.009, -.0085], [.0095, -.009], [.0128, -.009], [.0138, -.0085],
      [.014, -.007], [.013, -.006], [.013, -.005], [.0143, -.0045],
      [.0145, -.003], [.0145, .0005], [.0135, .0018], [.012, .002], [0, .002],
    ], finishes.get(key)!, 32)
    turned(g, 'Outlet bore', [x, y, z], [
      [0, .001], [.008, .001], [.009, -.0085],
    ], '#211e17', 32)
    return
  }
  turned(g, 'Tap outlet sleeve', [x, y, z], [
    [.01, -.009], [.013, -.009], [.014, -.008], [.014, -.007],
    [.013, -.006], [.013, -.005], [.0145, -.004], [.0145, .001],
    [.013, .002], [.012, .002],
  ], finishes.get(key)!, 32)
  turned(g, 'Outlet bore', [x, y, z], [[0, -.006], [.011, -.006], [.01, -.009]], '#2a261f', 24)
}
