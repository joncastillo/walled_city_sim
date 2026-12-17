import * as T from 'three'
import { box, paint, rod, wire } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { furnishings, partition } from './home-plan'
import { bowl } from './upper/dining'

function wallFan(g: T.Group) {
  const metal = new T.MeshStandardMaterial({color: '#796c53', roughness: .43, metalness: .55})
  const fan = new T.Group()
  fan.position.set(-.09, 2.03, partition - .31)
  fan.rotation.x = -.28
  fan.rotation.y = -.31
  g.add(fan)
  box(g, [-.09, 1.94, partition - .098], [.13, .28, .055], '#e1ce9a')
  rod(g, [-.09, 1.88, partition - .12], [-.09, 2.03, partition - .24], .024, metal)
  rod(fan, [0,0,-.06], [0,0,.115], .057, '#45443b', 20)
  for (let i = 0; i < 3; i++) {
    const blade = new T.Mesh(new T.SphereGeometry(1, 12, 8), paint('#51687a'))
    const a = i * Math.PI * 2 / 3
    blade.scale.set(.092, .05, .009)
    blade.rotation.set(0, .2, a, 'ZXY')
    blade.position.set(.114 * Math.cos(a), .114 * Math.sin(a), 0)
    fan.add(blade)
  }
  for (const r of [.066,.12,.176,.215]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .003, 5, 40), metal)
    ring.position.z = r === .215 ? 0 : -.062
    fan.add(ring)
  }
  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16
    const x = Math.cos(angle), y = Math.sin(angle)
    rod(fan, [0,0,-.063], [.176*x,.176*y,-.063], .0016, metal, 5)
    rod(fan, [.176*x,.176*y,-.063], [.215*x,.215*y,0], .0016, metal, 5)
  }
  rod(fan, [0,0,-.07], [0,0,-.058], .05, metal, 20)
  wire(g, [[-.09,1.84,partition-.13],[.08,1.46,partition-.12],[.18,1.79,partition-.09],
    [.18,2.84,partition-.09]], .006, '#423729')
  box(g, [.18,2.86,partition-.097], [.08,.09,.05], '#a39b85')
}

export function homeDining(g: T.Group) {
  wallFan(g)
  const [a,right,c,d] = furnishings[1]
  const b = right - .06
  const x = (a+b)/2, z = (c+d)/2
  const metal = new T.MeshStandardMaterial({color: '#c6b89a', roughness: .39, metalness: .48})
  const top = wallFinish('paint', 25, '#ba4425', .24)
  top.roughness = .38
  box(g, [x,.753,z], [b-a,.036,d-c], metal)
  box(g, [x,.775,z], [b-a-.008,.008,d-c-.008], top)
  for (const u of [a+.09,b-.11]) {
    for (const s of [-1,1]) {
      const xx = u + s*.015
      rod(g, [xx,.02,z+s*.63], [xx,.735,z-s*.49], .014, metal)
    }
    rod(g, [u-.035,.424,z+.07], [u+.035,.424,z+.07], .013, '#624d34')
  }
  for (const dz of [-.43,.26]) {
    bowl(g, a+.24,.779,z+dz)
    for (const dx of [.14,.16])
      rod(g,[a+.24+dx,.783,z+dz-.12],[a+.21+dx,.783,z+dz+.11],.004,'#debd7a',6)
  }
  for (let i=0;i<4;i++) bowl(g,b-.26,.779+.024*i,d-.23)
  rod(g,[x,.779,z],[x,.796,z],.153,'#ded4ad',32)
  for (let i=0;i<8;i++) {
    const angle = i * 2.4
    rod(g,[x+.08*Math.cos(angle),.796,z+.08*Math.sin(angle)],
      [x+.068*Math.cos(angle),.828,z+.068*Math.sin(angle)],.031,i%2?'#72522b':'#757235')
  }
}
