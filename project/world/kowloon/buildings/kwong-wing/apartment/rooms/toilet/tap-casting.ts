import * as T from 'three'
import { blend, oval, skin } from '../../../../../../../../engine/surface-nets'
import { tier } from '../../../../../../../../engine/quality'
import { soft, turned } from '../../../../../../../components/household/fittings'

let casting: T.BufferGeometry | undefined

// Millimetres from the valve centre. Sweep a quarter circle between
// the straight barrel and the vertical mouth, then blend in the bonnet.
function body(x: number, y: number, z: number) {
  const elbow = Math.hypot(x + 45, y + 30) - 30
  const offset = x > -45 ? y : y < -30 ? x + 75 : elbow
  const radius = 10.2 + 1.8 * T.MathUtils.smoothstep(x, -45, 32)
  const barrel = Math.hypot(offset, z) - radius
  const valve = oval(x, y, z, 23, 18, 19)
  const boss = Math.hypot(x, z) - 12.6
  const neck = Math.max(boss, -y)
  return Math.max(blend(blend(barrel, valve, 6), neck, 5), x - 49.6, y - 21.9, -47.9 - y)
}

function castBrass() {
  if (casting) return casting
  const geo = skin(body, [-94, -56, -27], [58, 30, 27], tier === 'low' ? 3.3 : 2.2)
  const p = geo.attributes.position
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Follow the bend with the grain. Reserve the dark ends of the
    // brass map for the union at the wall and the lip above the sleeve.
    const along = x > -45 ? 50 - x : y < -30 ? 142 - y - 30 : 95 + 30 * Math.atan2(-45 - x, y + 30)
    uv.setXY(i, (z + .6 * y + .13 * x) / 43, along / 160)
  }
  geo.setAttribute('uv', uv)
  casting = geo.scale(.001, .001, .001)
  return casting
}

// U17 water point and the original 1A tap notes inform the brass and
// T handle. The gland, joint clearances and grip profile are inferred.
export function castTap(g: T.Group, wall: number, y: number, z: number, brass: T.Material, polished: T.Material) {
  const x = wall - .065
  const plate = turned(g, 'Basin escutcheon', [wall - .0003, y, z], [
    [0, 0], [.031, 0], [.0325, .0007], [.033, .002], [.032, .0035], [.029, .004],
    [.028, .0048], [.027, .0048], [.026, .006], [.022, .008], [.017, .009],
    [.015, .011], [.015, .014], [.014, .015], [0, .015],
  ], brass, 36)
  plate.rotation.z = Math.PI / 2
  const tap = new T.Mesh(castBrass(), brass)
  tap.position.set(x, y, z)
  tap.name = 'Basin bib tap'
  g.add(tap)

  turned(g, 'Packing nut', [x, y, z], [
    [0, .022], [.013, .022], [.0155, .0234], [.0155, .029], [.013, .0305], [0, .0305],
  ], brass, 6)
  turned(g, 'Gland and spindle', [x, y, z], [
    [0, .0306], [.011, .0306], [.011, .032], [.01, .033], [.007, .0335],
    [.006, .0335], [.0055, .034], [.0055, .041], [.006, .0424], [0, .0424],
  ], brass, 24)
  const axis = y + .05
  soft(g, 'Handle boss', [x, axis, z], [.016, .015, .016], .0018, brass)
  for (const side of [-1, 1]) {
    const grip = turned(g, 'Cross handle', [x, axis, z + side * .0081], [
      [0, 0], [.0056, 0], [.0056, .001], [.0048, .002], [.0042, .006],
      [.0041, .011], [.0046, .016], [.006, .020], [.0065, .023],
      [.006, .025], [.0048, .0265], [.003, .0275], [0, .028],
    ], polished, 24)
    grip.rotation.x = side * Math.PI / 2
  }
  turned(g, 'Handle retaining nut', [x, axis, z], [
    [0, .0076], [.005, .0076], [.0055, .008], [.0055, .0104], [.0044, .011], [0, .011],
  ], polished, 6)
}
