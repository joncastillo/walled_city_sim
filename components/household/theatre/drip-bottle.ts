// The glass drip bottle in its wire sling, with its air needle, drip chamber, roller clamp and line, hung on the
// +x hook of the stand in drip-stand.ts and in the stand's frame.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { dripFloor, dripStand, plaster } from './drip-stand'
import { dull, glass, label, porcelain, rubber, steel } from './finishes'

export function drip() {
  const p = new Parts()
  dripStand(p)
  dripBottle(p)
  const g = p.group()
  g.add(dripFloor())
  return g
}

export function dripBottle(p: Parts, words = '葡萄糖5%') {
  // A glass bottle hung neck down, the fluid half gone.
  const at: XYZ = [.12, 1.52, 0]
  p.turned(glass('#d6ece6', .34), [[0, .25], [.045, .248], [.055, .232], [.055, .07], [.022, .035], [.022, .008], [.026, 0]], at, 32)
  p.turned(glass('#e8f2e0', .42), [[0, .002], [.018, .01], [.018, .036], [.05, .07], [.051, .14], [0, .14]], at, 32)
  p.turned(rubber(), [[0, -.022], [.022, -.02], [.025, .004], [0, .004]], at, 20)
  // The crimped aluminium seal round the neck.
  p.turned(dull(), [[.026, -.004], [.0275, -.001], [.0275, .007], [.023, .012]], at, 24)
  p.add(label(words, '#1f3f6e'), new T.CylinderGeometry(.0562, .0562, .085, 32, 1, true, -1.3, 2.6), [at[0], at[1] + .16, at[2]])
  for (const h of [.09, .22]) p.add(steel(), new T.TorusGeometry(.0575, .0025, 6, 32).rotateX(Math.PI / 2), [at[0], at[1] + h, at[2]])
  p.cord(steel(), [[.063, 1.61, 0], [.07, 1.76, 0], [.12, 1.8, 0], [.17, 1.76, 0], [.177, 1.61, 0]], .0022)
  // The air needle through the stopper, its short tube standing up beside the bottle.
  const line = glass('#dfe2cc', .7)
  p.cord(line, [[.132, 1.502, .01], [.137, 1.487, .016], [.156, 1.5, .028], [.168, 1.57, .04], [.165, 1.7, .045]], .0025)
  p.add(porcelain(), new T.CylinderGeometry(.005, .0035, .018, 10), [.165, 1.708, .045])
  // The spike into the stopper, the drip chamber under it and the fluid standing in its foot.
  p.add(porcelain(), new T.CylinderGeometry(.004, .004, .02, 10), [.12, 1.49, 0])
  p.add(porcelain(), new T.CylinderGeometry(.0085, .0085, .004, 14), [.12, 1.483, 0])
  p.turned(glass('#e6f0e8', .4), [[.004, 0], [.012, .008], [.012, .052], [.006, .062]], [.12, 1.42, 0])
  p.turned(glass('#e8f2e0', .55), [[0, .003], [.0105, .01], [.0105, .024], [0, .024]], [.12, 1.42, 0], 16)
  dripLine(p, line)
}

// The line loops down towards the table and back up, its needle end taped to the stand's clamp.
function dripLine(p: Parts, line: T.Material) {
  const path: XYZ[] = [[.12, 1.421, 0], [.125, 1.3, .02], [.13, 1.1, .12], [.09, .93, .19], [.04, .98, .15], [.012, 1.14, .045],
    [.006, 1.188, .0255]]
  p.cord(line, path, .0032)
  // The roller clamp, set along the line itself.
  const curve = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v)))
  const on = curve.getPoint(.19), lie = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), curve.getTangent(.19))
  const fit = (shape: T.BufferGeometry, finish: T.Material) => p.add(finish, shape.applyQuaternion(lie), on.toArray())
  fit(new T.BoxGeometry(.016, .042, .012), porcelain())
  fit(new T.CylinderGeometry(.007, .007, .006, 14).rotateZ(Math.PI / 2).translate(0, .004, .008), flat('#d8d4c4'))
  // Needle hub and capped needle, held by plaster wound round the clamp.
  p.add(flat('#b4532c', .5), new T.CylinderGeometry(.0048, .0048, .014, 12), [.006, 1.193, .026])
  p.add(porcelain(), new T.CylinderGeometry(.0028, .0038, .03, 10), [.006, 1.215, .026])
  p.add(flat('#d6c9a2', .85), new T.CylinderGeometry(.0228, .0228, .018, 24, 1, true), [0, 1.188, 0])
  plaster(p, [.006, 1.199, .0315], .022, 0, .018)
}
