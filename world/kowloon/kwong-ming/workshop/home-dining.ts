import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { box, paint, rod, wire } from '../../../../engine/objects'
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

const places = [-.43, .26]

function redLaminate(width: number, depth: number) {
  const noise = new ImprovedNoise()
  const w = 256, h = 384
  const color = new Uint8Array(w*h*4)
  const roughness = new Uint8Array(color.length)
  const smooth = T.MathUtils.smoothstep
  for (let j = 0; j < h; j++) {
    // BoxGeometry's top face runs from positive Z toward negative Z.
    const z = (.5 - (j+.5)/h)*depth
    for (let i = 0; i < w; i++) {
      const x = ((i+.5)/w - .5)*width
      const edge = Math.min(width/2-Math.abs(x), depth/2-Math.abs(z))
      const cloud = noise.noise(6*x, 9*z, 3)
      const curl = noise.noise(18*x+cloud, 32*z, 7)
      const fleck = noise.noise(95*x, 121*z, 4)
      const print = smooth(cloud + .65*curl + .45*fleck, -.22, .68)
      const rub = 1 - smooth(edge, 0, .045 + .032*curl)
      const fade = rub * smooth(curl + fleck, -.36, .52)
      let shade = 1
      let polish = 0
      for (const dz of places) {
        const r = Math.hypot(x + width/2 - .236, z-dz)
        shade *= .48 + .52*smooth(r, .025, .082)
        polish += 1 - smooth(r + .045*cloud, .07, .22)
      }
      const k = 4*(j*w+i)
      color[k] = (163 + 56*print + 31*fade)*shade
      color[k+1] = (39 + 56*print + 68*fade)*shade
      color[k+2] = (27 + 19*print + 56*fade)*shade
      color[k+3] = 255
      roughness[k+1] = 105 + 24*curl + 38*fade - 39*polish
    }
  }
  function texture(data: Uint8Array) {
    const map = new T.DataTexture(data, w, h)
    map.generateMipmaps = true
    map.minFilter = T.LinearMipmapLinearFilter
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return map
  }
  const map = texture(color)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({map, roughnessMap: texture(roughness), roughness: 1})
}

export function homeDining(g: T.Group) {
  wallFan(g)
  const [a,right,c,d] = furnishings[1]
  const b = right - .06
  const x = (a+b)/2, z = (c+d)/2
  const metal = new T.MeshStandardMaterial({color: '#c6b89a', roughness: .39, metalness: .48})
  const rim = new T.Mesh(new RoundedBoxGeometry(b-a,.036,d-c,2,.004),
    new T.MeshStandardMaterial({color: '#e2dace', roughness: .29, metalness: .42}))
  rim.position.set(x,.753,z)
  g.add(rim)
  const width = b-a-.008, depth = d-c-.008
  box(g, [x,.775,z], [width,.008,depth], redLaminate(width, depth))
  for (const u of [a+.09,b-.11]) {
    for (const s of [-1,1]) {
      const xx = u + s*.015
      rod(g, [xx,.02,z+s*.63], [xx,.735,z-s*.49], .014, metal)
    }
    rod(g, [u-.035,.424,z+.07], [u+.035,.424,z+.07], .013, '#624d34')
  }
  for (const dz of places) {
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
