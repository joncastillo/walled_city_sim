import type { CounterShop } from '../shared/counter-plan'
import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { rod, wire } from '../../../../engine/objects'
import { bikeRubber, bikeSteel } from '../../../../materials/shop-metal'
import { bicycle } from '../../../../components/street/bicycle'

export const counter: CounterShop = {
  id: 'cycles', seed: 117, tag: 'road-grocer', coolLight: false,
  fit(kit) {
    const { g, brass } = kit
    const cycle = bicycle('#416053',false)
    cycle.position.set(1.1,0,1.36)
    cycle.rotation.y = Math.PI/2
    g.add(tag(cycle, 'road-bicycle'))
    for (let i=0;i<5;i++) {
      const x = -1+i*.48, y = 1.59-i%2*.56
      const wheel = spare(i)
      wheel.position.set(x,y,3.63)
      g.add(tag(wheel, 'road-bicycle-wheels'))
      // A bent hook out of the wall carries the top of each one.
      wire(g,[[x,y+.37,3.73],[x,y+.355,3.64],[x,y+.33,3.585],[x,y+.355,3.575]],.009,brass)
      rod(g,[-1.33,.857,.82+i*.19],[-.95,.857,.82+i*.19],.006,'#8d8a80')
      for (const x of [-1.31,-.98]) rod(g,[x,.857,.82+i*.19],[x+.016,.857,.82+i*.19],.011,'#5b5a55',6)
    }
  },
}

// Stock on the wall: built wheels waiting for a bicycle, and new tyres still in their paper band.
function spare(i: number) {
  const w = new T.Group(), rubber = bikeRubber(), steel = bikeSteel(), built = i % 2 === 0
  const ring = (radius: number, thick: number, finish: T.Material, z = 0) => {
    const mesh = new T.Mesh(new T.TorusGeometry(radius,thick,8,40),finish)
    mesh.position.z = z
    w.add(mesh)
    return mesh
  }
  ring(.31,.022,rubber)
  if (!built) {
    // A folded pair: the second tyre hangs a little askew behind the first.
    ring(.305,.02,rubber,.045).position.x = .018
    for (const a of [-2.3, .5]) {
      const band = new T.Mesh(new T.BoxGeometry(.075,.052,.085),new T.MeshLambertMaterial({color: a < 0 ? '#b99b66' : '#a8a18c'}))
      band.position.set(.31*Math.cos(a),.31*Math.sin(a),.022)
      band.rotation.z = a
      w.add(band)
    }
    return w
  }
  ring(.289,.009,steel).scale.z = 1.8
  for (let k=0;k<28;k++) {
    const a = k*Math.PI/14, side = k%2 ? .026 : -.026, lead = a + (k%4<2 ? .9 : -.9)
    rod(w,[.022*Math.cos(lead),.022*Math.sin(lead),side],[.283*Math.cos(a),.283*Math.sin(a),0],.0017,steel,3)
  }
  rod(w,[0,0,-.06],[0,0,.06],.012,steel,8)
  for (const z of [-.028,.028]) rod(w,[0,0,z-.004],[0,0,z+.004],.03,steel,14)
  rod(w,[0,-.283,0],[0,-.245,0],.004,steel,5)
  return w
}
