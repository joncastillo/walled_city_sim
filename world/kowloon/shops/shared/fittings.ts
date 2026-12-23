import * as T from 'three'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { about } from '../../../../engine/tag'
import { box, random, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'
import { glassJar, herbs, type Fill } from '../../../../components/retail/herb-jar'
import { shopEntry, type CounterKit } from './counter-plan'

export function medicineCabinet({ g, wood, brass }: CounterKit) {
  about(g, 'road-medicine-cabinet', () => { box(g,[0,1.04,3.545],[2.7,2.08,.34],wood)
  for(let i=0;i<8;i++) for(let j=0;j<7;j++){
    const u=(i-3.5)*.33, v=.32+j*.26
    box(g,[u,v,3.351],[.319,.248,.06],reclaimed((i+3*j)%4))
    box(g,[u,v+.052,3.316],[.148,.057,.012],'#d6c59f')
    rod(g,[u,v-.04,3.324],[u,v-.04,3.281],.026,brass)
  } })
}

// Three boards on two posts along the right hand wall. Returns the top of each board.
export function wallShelves({ g, wood }: CounterKit, tag: string) {
  const tiers = [.88, 1.29, 1.70]
  about(g, tag, () => {
    for (const y of tiers) box(g,[1.16,y,shopEntry.counterStart+1.445],[.54,.045,2.89],wood)
    for (const z of [.61,3.42]) box(g,[1.36,.91,z],[.066,1.82,.073],wood)
  })
  return tiers.map(y => y + .0225)
}

export function stockShelves(kit: CounterKit, stock: string, jars: string) {
  const { g, brass, r } = kit
  about(g, stock, () => { for(const y of [.88,1.29,1.70]) {
    for(let i=0;i<10;i++){
      const z=.78+i*.27, h=.16+r()*.15
      const finish=['#97854a','#935235','#a69267','#737952'][Math.floor(r()*4)]
      rod(g,[1.09,y+.023,z],[1.09,y+h,z],.094,finish)
      rod(g,[1.09,y+h,z],[1.09,y+h+.025,z],.099,brass)
      rod(g,[1.09,y+.077,z],[1.09,y+.14,z],.095,'#dfd3ad')
    }
  } })
  wallShelves(kit, stock)
  counterJars(kit, jars, herbs)
}

// With fills the shared glass jar stands on the counter; without, the grocer's sweet jars.
export function counterJars({ g }: CounterKit, jars: string, fills?: Fill[]) {
  about(g, jars, () => { for(let i=0;i<7;i++){
    const z=.83+i*.32
    if(!fills){ sweetJar(g,-1.1,.836,z,i); continue }
    const jar = glassJar(.118, i%3 ? .33 : .29, fills[i % fills.length], .6 + (i*37%23)/90)
    jar.position.set(-1.12,.836,z)
    // Labels turn to the aisle, each set down a little differently.
    jar.rotation.y = Math.PI/2 + ((i*53%11)-5)*.05
    g.add(jar)
  } })
}

// A counter jar of thick glass with a shoulder, a red tin screw lid and a paper label, a third to near full.
let glass: T.Material | undefined
function sweetJar(g: T.Object3D, x: number, y: number, z: number, i: number) {
  const r = random(907 + i * 31)
  glass ??= new T.MeshPhongMaterial({ color: '#cfe4dc', transparent: true, opacity: .24, shininess: 140, specular: '#ffffff', depthWrite: false })
  const profile = [[0, .004], [.11, .002], [.127, .016], [.131, .05], [.131, .23], [.124, .26], [.098, .285], [.094, .315]]
  const shell = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 28), glass)
  shell.position.set(x, y, z)
  shell.renderOrder = 2
  g.add(shell)
  // Thick glass at the foot and the lip shows as a brighter ring.
  for (const [radius, at] of [[.125, .014], [.095, .312]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, .0045, 6, 28), new T.MeshPhongMaterial({ color: '#9fbcb2', shininess: 120 }))
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, y + at, z)
    g.add(ring)
  }
  const full = .09 + r() * .14
  const kinds = [['#b5422e', '#d99a3a'], ['#6b3a22', '#8a5530'], ['#d9c27a', '#c8a65a'], ['#e3ddc8', '#c9574a'], ['#5a6b32', '#8d9a4a'], ['#3c2218', '#60381f'], ['#d8772c', '#e8b04a']]
  const piece = i % 3 === 2 ? new T.CapsuleGeometry(.011, .03, 2, 6) : new T.SphereGeometry(.02, 7, 5)
  const finishes = kinds[i % 7].map(color => new T.MeshPhongMaterial({ color, shininess: 60, specular: '#665544' }))
  for (let level = .024, row = 0; level < full; level += .027, row++) {
    for (const [ring, count] of [[.102, 17], [.064, 11], [.026, 5]]) {
      // Only the outside shows below the heap's top layer.
      if (ring < .1 && level < full - .03) continue
      for (let k = 0; k < count; k++) {
        const a = (k + r() * .6 + row * .5) / count * Math.PI * 2
        const sweet = new T.Mesh(piece, finishes[r() < .7 ? 0 : 1])
        sweet.position.set(x + Math.cos(a) * ring, y + level + (r() - .5) * .012, z + Math.sin(a) * ring)
        sweet.rotation.set(r() * 3, r() * 3, r() * 3)
        g.add(sweet)
      }
    }
  }
  const lid = aged('#8c2a20')
  rod(g, [x, y + .312, z], [x, y + .352, z], .103, lid, 28)
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * Math.PI * 2
    rod(g, [x + Math.cos(a) * .103, y + .317, z + Math.sin(a) * .103], [x + Math.cos(a) * .103, y + .347, z + Math.sin(a) * .103], .0035, lid, 5)
  }
  rod(g, [x, y + .352, z], [x, y + .36, z], .08, lid, 28)
  const names = ['\u8a71\u6885', '\u9673\u76ae', '\u82b1\u751f\u7cd6', '\u767d\u5154\u7cd6', '\u6a44\u6b16', '\u5c71\u6942\u9905', '\u5152\u7cd6']
  const card = new T.Mesh(new T.CylinderGeometry(.1325, .1325, .055, 16, 1, true, Math.PI / 2 - .42, .84), new T.MeshLambertMaterial({ map: canvasMap(224, 112, c => {
    c.fillStyle = '#ead9a8'
    c.fillRect(0, 0, 224, 112)
    c.strokeStyle = '#9c2a1c'
    c.lineWidth = 8
    c.strokeRect(6, 6, 212, 100)
    c.fillStyle = '#7a1c12'
    c.font = 'bold 56px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(names[i % 7], 112, 60)
  }) }))
  card.position.set(x, y + .2, z)
  g.add(card)
}
