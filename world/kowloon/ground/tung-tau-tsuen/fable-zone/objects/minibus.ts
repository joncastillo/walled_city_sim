import * as T from 'three'
import { Bag } from './lot-9-kit'
import { groundShade } from './canvas-lorry-skins'
import { coachwork } from './minibus-body'
import { chassis } from './minibus-chassis'
import { driver, passengers, saloon } from './minibus-inside'
import { busPaints } from './minibus-paint'

// A Hong Kong public light bus of the 1980s: a 14-seat Toyota Coaster in the red minibus livery (cream body, red
// roof, red band at the waist), running west along Tung Tau Tsuen Road. Brief: ../plan.ts.
// Origin: the middle of the bus on the ground, nose toward -x. Hong Kong drives on the left, so the driver sits on
// the right (-z) and the folding door is on the kerb side (+z). 6.2 m long, 2 m wide, 2.6 m high over the hatches.
// The shape and the livery follow the real bus; the plate, the route, the fare, the wear and the people are invented.
// Parts: minibus-kit (form and panel tools), -paint (the drawing every panel is cut from), -body (coachwork),
// -chassis (wheels and underside), -inside (seats, passengers, driver). The passengers are the baked seated figures
// of the double-decker bus, so both buses share one model and one picture.
export function build(): T.Object3D {
  const b = new Bag(), p = busPaints()
  coachwork(b, p); chassis(b, p); saloon(b, p)
  const g = b.finish()
  g.name = 'minibus'
  // The soft shade the bus keeps under itself.
  const shade = new T.Mesh(new T.PlaneGeometry(7.4, 2.9).rotateX(-Math.PI / 2), groundShade())
  shade.position.y = .012
  g.add(shade, passengers())
  driver(g)
  return g
}
