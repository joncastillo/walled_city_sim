// The black head: bed, pillar, curved arm and needle end with their bright fittings, and the large spoked wheel
// standing across the far end of the bench, seen side on in the panorama drawing.
import * as T from 'three'
import { flat, type Parts } from '../../props/parts'
import { iron, japan, transfer } from './finishes'

export function head(p: Parts) {
  const steel = flat('#c4c6be', .22, .8), brass = flat('#a88c4a', .3, .75), thread = flat('#8d2f28', .6), wood = flat('#8a6238', .5)
  p.box(japan(), [.47, .028, .18], [-.02, .774, 0], .012)
  for (const x of [-.11, .05]) p.box(steel, [.075, .003, .12], [x - .09, .789, 0], .001)
  // Pillar and arm as one casting with a rounded throat.
  const arm = new T.Shape()
  arm.moveTo(.12, .785)
  arm.lineTo(.205, .785)
  arm.bezierCurveTo(.19, .84, .185, .9, .2, .935)
  arm.bezierCurveTo(.2, .985, .16, .992, .1, .988)
  arm.bezierCurveTo(.0, .982, -.08, .99, -.165, .984)
  arm.bezierCurveTo(-.22, .98, -.224, .94, -.222, .91)
  arm.lineTo(-.156, .91)
  arm.bezierCurveTo(-.14, .935, -.08, .925, .05, .918)
  arm.bezierCurveTo(.11, .912, .12, .88, .12, .785)
  p.add(japan(), new T.ExtrudeGeometry(arm, { depth: .046, bevelThickness: .018, bevelSize: .01, bevelSegments: 3, curveSegments: 16 }), [0, 0, -.023])
  p.box(japan(), [.07, .135, .078], [-.19, .895, 0], .03)
  p.add(transfer(), new T.PlaneGeometry(.29, .046), [-.005, .953, .0422])

  // Needle end: chrome face plate, bars, presser foot and needle.
  p.box(steel, [.05, .085, .006], [-.19, .905, .041], .003)
  for (const y of [.875, .935]) p.ball(iron(), [.008, .008, .004], [-.19, y, .045], 8)
  p.bar(steel, [-.19, .84, .012], [-.19, .8, .012], .004)
  p.bar(steel, [-.176, .84, -.004], [-.176, .798, -.004], .0045)
  for (const x of [-.008, .008]) p.box(steel, [.006, .004, .036], [-.182 + x, .8, .006], .001)
  p.bar(steel, [-.19, .808, .012], [-.19, .79, .012], .0009, .0004, 5)
  p.bar(steel, [-.19, .96, 0], [-.19, 1.03, 0], .0045)
  p.cord(steel, [[-.214, .945, .03], [-.235, .97, .04], [-.222, .99, .045]], .0032)
  // Tension dial with its spring.
  p.add(steel, new T.CylinderGeometry(.018, .018, .008, 20).rotateX(Math.PI / 2), [-.13, .945, .046])
  p.add(steel, new T.TorusGeometry(.01, .002, 6, 16), [-.13, .945, .052])
  p.ball(brass, [.01, .01, .01], [-.13, .945, .054], 8)
  p.cord(thread, [[-.01, 1.028, .012], [-.13, .962, .05], [-.2, .99, .046], [-.19, .9, .047], [-.19, .81, .013]], .0009)
  // Wooden spool on its pin.
  p.bar(steel, [-.01, .985, 0], [-.01, 1.06, 0], .0028)
  p.add(wood, new T.CylinderGeometry(.022, .022, .007, 20), [-.01, .99, 0])
  p.add(thread, new T.CylinderGeometry(.018, .018, .046, 20), [-.01, 1.016, 0])
  p.add(wood, new T.CylinderGeometry(.022, .022, .007, 20), [-.01, 1.042, 0])
  // Hand wheel and belt pulley at the pillar end.
  p.add(japan(), new T.TorusGeometry(.046, .011, 10, 36).rotateY(Math.PI / 2), [.255, .93, 0])
  p.bar(steel, [.2, .93, 0], [.272, .93, 0], .014)
  for (let i = 0; i < 4; i++) p.bar(japan(), [.255, .93, 0], [.255, .93 + Math.sin(i * 1.571) * .045, Math.cos(i * 1.571) * .045], .0055)
  // Stitch length lever and screw.
  p.box(steel, [.012, .055, .004], [.165, .85, .045], .001)
  p.ball(brass, [.014, .014, .01], [.165, .878, .048], 10)

  // The large wheel on its post, with turned spokes and a wooden rim bound in iron.
  const x = .05, y = 1.08, z = -.11, r = .17
  p.add(wood, new T.TorusGeometry(r, .014, 10, 56).rotateY(Math.PI / 2), [x, y, z])
  p.add(iron(), new T.TorusGeometry(r + .012, .005, 8, 56).rotateY(Math.PI / 2), [x, y, z])
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .7, end = (t: number): [number, number, number] => [x, y + Math.sin(a) * r * t, z + Math.cos(a) * r * t]
    p.bar(wood, end(.16), end(.55), .0085, .012)
    p.bar(wood, end(.55), end(.95), .012, .0075)
    p.ball(brass, [.02, .011, .011], end(.99), 8)
  }
  p.add(iron(), new T.CylinderGeometry(.032, .032, .05, 24).rotateZ(Math.PI / 2), [x + .005, y, z])
  p.ball(brass, [.018, .024, .024], [x + .034, y, z], 12)
  p.bar(iron(), [x, .762, z], [x, y - .02, z], .016, .011)
  p.add(iron(), new T.CylinderGeometry(.028, .034, .014, 20), [x, .767, z])
  p.cord(flat('#6e4626', .6), [[x - .01, y + .175, z], [.01, 1.14, -.06], [-.01, 1.045, 0]], .0022)
}
