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
  const casting = new T.ExtrudeGeometry(arm, {
    depth: .046, bevelThickness: .018, bevelSize: .01, bevelSegments: 5, curveSegments: 16,
  })
  const { position, uv } = casting.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + .25) * 2, (position.getY(i) - .76) * 4)
  }
  p.add(japan(arm), casting, [0, 0, -.023])
  p.box(japan(), [.07, .135, .078], [-.19, .895, 0], .03)
  p.add(transfer(), new T.PlaneGeometry(.29, .046), [-.005, .953, .0422])

  // Needle end: chrome face plate, bars, presser foot and needle.
  p.box(steel, [.05, .085, .006], [-.19, .905, .041], .003)
  for (const y of [.875, .935]) p.ball(iron(), [.008, .008, .004], [-.19, y, .045], 8)
  p.bar(steel, [-.19, .84, .012], [-.19, .8085, .012], .004)
  p.bar(steel, [-.176, .84, -.004], [-.176, .7967, -.004], .0045)
  // Split foot with a clear slot for the needle. The heel joins the toes behind the slot.
  for (const x of [-.196, -.184]) p.box(steel, [.005, .004, .027], [x, .7941, .015], .001)
  p.box(steel, [.027, .004, .01], [-.185, .7941, -.004], .001)
  p.bar(steel, [-.19, .808, .012], [-.19, .7922, .012], .0009, .0004, 5)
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
  // Keep the bottom of the rim behind the arm and the support outside the rotating spokes.
  const x = .05, y = 1.122, z = -.136, r = .126
  const post = x + .041
  p.add(wood, new T.TorusGeometry(r, .014, 12, 64).rotateY(Math.PI / 2), [x, y, z])
  p.add(iron(), new T.TorusGeometry(r + .0195, .005, 8, 64).rotateY(Math.PI / 2), [x, y, z])
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + .7
    const at = (d: number): [number, number, number] => [x, y + Math.sin(angle) * d, z + Math.cos(angle) * d]
    p.bar(wood, at(.0325), at(.07), .0085, .012)
    p.bar(wood, at(.0703), at(r - .015), .012, .0075)
  }
  p.add(iron(), new T.CylinderGeometry(.032, .032, .046, 24).rotateZ(Math.PI / 2), [x, y, z])
  p.bar(steel, [x + .0235, y, z], [post - .0005, y, z], .009)
  p.bar(iron(), [post, y, z], [post + .024, y, z], .019)
  p.ball(brass, [.012, .024, .024], [post + .0305, y, z], 12)
  p.bar(iron(), [post + .012, .775, z], [post + .012, y - .0195, z], .016, .011)
  p.add(iron(), new T.CylinderGeometry(.028, .034, .014, 20), [post + .012, .7675, z])
  p.cord(flat('#6e4626', .6), [[x - .017, y + r, z], [.01, 1.14, -.06], [-.01, 1.049, -.014]], .0022)
}
