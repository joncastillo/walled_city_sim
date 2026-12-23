import { about } from '../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { shopEntry, type CounterShop } from './counter-plan'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'

let stone: T.Material | undefined
// Worn terrazzo: stone chips in cement, ground smooth and stained where hands rest.
function terrazzo() {
  if (stone) return stone
  const r = random(83)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = '#bdb9a2'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = ['#e2dcc6', '#6f776a', '#8d8570', '#53524a', '#a9785a'][Math.floor(r() * r() * 5)]
      const x = r() * 512, y = r() * 512, s = 1.5 + r() * r() * 9
      c.beginPath()
      for (let k = 0; k < 5; k++) c.lineTo(x + Math.cos(k * 1.26) * s * (.5 + r()), y + Math.sin(k * 1.26) * s * (.5 + r()))
      c.fill()
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 512, y = r() * 512, s = 10 + r() * 60
      const stain = c.createRadialGradient(x, y, 0, x, y, s)
      stain.addColorStop(0, '#5c4a2a2c')
      stain.addColorStop(1, '#5c4a2a00')
      c.fillStyle = stain
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
  })
  stone = new T.MeshStandardMaterial({ map, roughness: .34 })
  stone.userData.grain = .8
  return stone
}

function raisedShutter(g: T.Group, face: number, clinic: boolean) {
  const track = aged(clinic ? '#53645e' : '#625546')
  const w = shopEntry.halfWidth
  const z = face + .071
  box(g,[0,2.371,z+.064],[2*w+.18,.212,.251],track)
  for (const s of [-1,1]) {
    const x = s*(w+.047)
    box(g,[x,1.129,z],[.094,2.258,.108],track)
    box(g,[x,1.126,z-.056],[.027,2.235,.007],'#272923')
  }
  for (let i=0;i<3;i++)
    box(g,[0,2.238-i*.051,z],[2*w,.05,.025],track)
  box(g,[0,2.099,z],[2*w,.036,.064],track)
  for (const depth of [-.033,.033])
    box(g,[0,.004,z+depth],[2*w,.008,.022],track)
}

export function openShop(parent: T.Group, x: number, shop: CounterShop, face: number) {
  const g = new T.Group()
  parent.add(g)
  g.position.x = x
  const wood = reclaimed(2)
  const brass = '#bd9858'
  const clinic = shop.coolLight
  g.name = shop.id
  about(g, 'road-raised-shutter', () => { raisedShutter(g,face,clinic) })
  about(g, shop.tag + '-walls', () => { box(g,[0,-.042,1.9],[2.89,.084,3.8],wallFinish('cement',23,'#868078'))
  box(g,[0,1.21,3.76],[2.88,2.43,.07],wallFinish('paint',shop.seed,clinic ? '#adbda6' : '#94856e')) })
  about(g, 'road-shop-tube', () => { box(g,[0,2.39,1.6],[1.34,.081,.17],'#746b55')
  rod(g,[-.61,2.32,1.6],[.61,2.32,1.6],.028,glow('#ffedcf',1.1))
  for (const x of [-.45,.45]) rod(g,[x,2.43,1.6],[x,3.39,1.6],.006,'#2b2c29') })
  light(parent,[x,1.95,1.52],clinic ? '#edfff6' : '#ffe3b5',clinic ? 2.2 : 5,4)
  const r = random(shop.seed)
  about(g, shop.tag + '-counter', () => { box(g,[-1.11,.435,1.83],[.59,.69,2.49],wood)
  // A recessed plinth, a top moulding, and framed doors with round brass pulls.
  box(g,[-1.14,.045,1.83],[.53,.09,2.45],'#2c251d')
  box(g,[-1.095,.765,1.83],[.64,.03,2.52],wood)
  const top = clinic ? terrazzo() : wood
  box(g,[-1.11,.808,shopEntry.counterStart+1.27],[.676,.056,2.54],top)
  rod(g,[-.772,.808,shopEntry.counterStart],[-.772,.808,shopEntry.counterStart+2.54],.028,top,12)
  // The provision counters wear a tacked brass strip on the nose and a tin kick rail at the foot.
  if (!clinic) {
    box(g,[-.742,.808,shopEntry.counterStart+1.27],[.006,.02,2.52],brass)
    for (let z=shopEntry.counterStart+.08;z<shopEntry.counterStart+2.5;z+=.19) rod(g,[-.739,.808,z],[-.734,.808,z],.006,'#6d5530',8)
    box(g,[-.8,.11,1.83],[.012,.085,2.47],aged('#7d776a'))
  }
  for (const z of [.95,1.56,2.17,2.78]) {
    box(g,[-.809,.43,z],[.012,.642,.565],wood)
    for (const s of [-1,1]) {
      box(g,[-.79,.43,z+s*.252],[.024,.63,.05],wood)
      box(g,[-.79,.43+s*.29,z],[.024,.05,.452],wood)
    }
    box(g,[-.797,.43,z],[.016,.43,.34],wood)
    rod(g,[-.79,.6,z+.17],[-.758,.6,z+.17],.011,brass,10)
    rod(g,[-.762,.6,z+.17],[-.748,.6,z+.17],.021,brass,14)
    for (const y of [.2,.66]) rod(g,[-.772,y-.035,z-.258],[-.772,y+.035,z-.258],.007,brass,6)
  } })
  shop.fit({ g, wood, brass, r })
}
