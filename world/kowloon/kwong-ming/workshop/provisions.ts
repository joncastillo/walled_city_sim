import { shopWashroom } from './shop-washroom'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box,rod,glow,random } from '../../../../engine/objects'
import { stockLabels } from './stock'
import { aged } from '../../../../materials/oxidation'
import { windowMesh } from './mesh'

export function provisions(g:T.Group,tile:T.Material,wall:T.Material) {
  const wood = reclaimed(2)
  const printed = stockLabels()
  const frame = aged('#526758')
  box(g,[3.31,-.06,1.22],[3.62,.12,2.44],tile)
  box(g,[3.41,2.7,1.22],[3.42,.14,2.44],wall)
  for(const z of [-.05,2.49]) box(g,[3.41,1.313,z],[3.42,2.626,.1],wall)
  shopWashroom(g,tile,wall)
  box(g,[1.6,2.87,1.215],[.2,1.06,2.43],tile)
  box(g,[1.6,.405,1.78],[.2,.81,1.3],tile)
  box(g,[1.6,1.17,.045],[.2,2.34,.09],frame)
  for(const z of [.103,1.144,2.394]) box(g,[1.49,1.16,z],[.14,2.32,.062],frame)
  for(const y of [.828,2.319]) box(g,[1.456,y,1.765],[.21,.04,1.24],frame)
  for(let j=0;j<7;j++) rod(g,[1.391,.837,1.194+j*.19],[1.391,2.316,1.194+j*.19],.011,frame)
  windowMesh(g)
  box(g,[1.51,1.574,1.765],[.009,1.445,1.158],
    new T.MeshPhongMaterial({color:'#c5ddd2',transparent:true,opacity:.13,depthWrite:false}))
  const hingeX = 1.59
  const width = .961
  box(g,[1.537,2.251,.623],[.186,.176,.978],frame)
  box(g,[1.571,1.081,.092],[.063,2.157,.066],frame)
  box(g,[hingeX+width/2,1.083,.091],[width,2.146,.043],wood)
  for (const y of [.21,1.05,1.95])
    rod(g,[hingeX,y-.056,.119],[hingeX,y+.056,.119],.016,frame)
  for (const y of [.48,1.48])
    box(g,[hingeX+width/2,y,.119],[width-.158,.742,.018],reclaimed(3))
  rod(g,[2.44,1,.112],[2.44,1,.193],.029,frame)
  rod(g,[2.44,1,.193],[2.31,1,.193],.016,frame)
  rod(g,[3.22,2.45,.61],[3.22,2.45,1.99],.023,glow('#ffdda1',2))
  box(g,[3.62,.421,2.073],[1.23,.842,.563],wood)
  box(g,[3.62,.865,2.073],[1.314,.046,.623],reclaimed(3))
  const rng=random(63)
  const labels=['#973525','#caa058','#51706a','#c2ae94']
  for(const z of [1.4,2.26]) box(g,[4.81,1.09,z],[.53,2.18,.056],wood)
  for(let row=0;row<5;row++) {
    const y=.253+.419*row
    box(g,[4.81,y,1.83],[.49,.039,.80],wood)
    for(let i=0;i<4;i++) {
      const z=1.55+i*.177
      const h=.11+.16*rng()
      const kind=Math.floor(rng()*4)
      const label=labels[kind]
      if(row%2) {
        rod(g,[4.71,y+.021,z],[4.71,y+h,z],.066,label,12)
        const wrap=new T.Mesh(new T.CylinderGeometry(.067,.067,h-.04,12,1,true,-2.71,2.28),printed[kind])
        wrap.position.set(4.71,y+(h+.021)/2,z)
        g.add(wrap)
        rod(g,[4.71,y+h,z],[4.71,y+h+.011,z],.067,frame,12)
      } else {
        box(g,[4.72,y+.021+h/2,z],[.183,h,.146],label)
        const face=new T.Mesh(new T.PlaneGeometry(.14,h-.009),printed[kind])
        face.rotation.y=-Math.PI/2
        face.position.set(4.626,y+.021+h/2,z)
        g.add(face)
      }
    }
  }
}
