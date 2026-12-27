import { about, tag } from '../../../../../../engine/tag'
import { reclaimed } from '../../../../../materials/reclaimed'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, paint } from '../../../../../../engine/objects'
import { bed, secondBed, loftY } from './plan'
import { bedding } from './flat-details'
import { storage } from './storage'

export function family(g: T.Group, floor: number) {
  for (const site of [bed, secondBed]) familyBunk(g, site, site === bed ? floor : loftY)
  const y = floor
  about(g, 'home-boxes', () => { storage(g,y) })
  familyWardrobe(g, y)
}

// One of the family's bunks on its angle frame, where it stood in the old flat. The first bed's lower mattress is
// left out: flat-details draws its bedding.
export function familyBunk(g: T.Group, site: typeof bed, y: number) {
    const frame = '#713c30'
    const [a,b,c,d] = site
    const x = (a+b)/2, z = (c+d)/2
    const width = b-a
    for (const px of [a+.022,b-.022]) for (const pz of [c+.026,d-.026])
      tag(rod(g,[px,y,pz],[px,y+1.76,pz],.021,frame), 'home-bunk-frame')
    for (const lift of [.34,1.32]) {
      if (site === bed && lift === .34) continue
      about(g, 'home-bunk-frame', () => { box(g,[x,y+lift-.04,z],[width,.08,d-c],frame)
      box(g,[x,y+lift+.055,z],[width-.06,.11,d-c-.085],'#cec19e') })
      const quilt = new T.Group()
      bedding(quilt,-.39)
      quilt.scale.z = (d-c)/2.02
      quilt.scale.x = (width-.045)/.95
      quilt.position.set(x+10.145*quilt.scale.x,y+lift,z+4.58*quilt.scale.z)
      quilt.traverse(o => {
        if (o instanceof T.Mesh && o.material.map)
          o.material.color.set(site === bed ? '#f7d3b3' : lift > 1 ? '#b1d4d2' : '#f5b1ab')
      })
      g.add(tag(quilt, 'home-blanket'))
    }
    const edge = b-.025
    about(g, 'home-bunk-ladder', () => { rod(g,[edge,y+1.69,c+.03],[edge,y+1.69,d-.42],.015,frame)
    rod(g,[edge,y+.02,d-.42],[edge,y+1.69,d-.42],.017,frame)
    for (let i=1;i<=4;i++)
      rod(g,[edge,y+i*.29,d-.42],[edge,y+i*.29,d-.025],.015,frame) })
}

export function familyWardrobe(g: T.Group, y: number) {
  const wood = reclaimed(1)
  about(g, 'home-wardrobe', () => { for (const z of [-3.38,-2.32]) box(g,[-8.1,y+.96,z],[.46,1.92,.036],wood)
  for (const h of [.05,.33,.61,.89,1.91])
    box(g,[-8.1,y+h,-2.85],[.447,.037,1.018],wood)
  for (const z of [-3.1,-2.59]) for (const h of [.18,.46]) {
    box(g,[-8.305,y+h,z],[.052,.24,.493],reclaimed(2))
    rod(g,[-8.34,y+h,z-.06],[-8.34,y+h,z+.06],.014,'#c3ae81')
  }
  rod(g,[-8.17,y+1.81,-3.38],[-8.17,y+1.81,-2.32],.014,wood) })
  for (const [i,col] of ['#5c7180','#bb8667','#dbc899','#8b4e40','#6b7856','#b1b6ae'].entries()) {
    const z = -2.41-i*.126
    tag(wire(g,[[-8.33,y+1.6,z],[-8.17,y+1.75,z],[-8.17,y+1.82,z],[-8.135,y+1.81,z]],.006,wood), 'home-wardrobe')
    const shape = new T.PlaneGeometry(.42,.67,15,11)
    const p = shape.attributes.position
    for (let k=0;k<p.count;k++) {
      const a=p.getX(k), b=p.getY(k)
      p.setXYZ(k,a,b-.14*Math.abs(a)*Math.max(0,b*9),.027*Math.sin(58*a+3*b+i))
    }
    shape.computeVertexNormals()
    const shirt = new T.Mesh(shape,new T.MeshLambertMaterial({color:col,side:T.DoubleSide}))
    shirt.position.set(-8.16,y+1.35,z)
    g.add(tag(shirt, 'home-shirts'))
    const folded = new T.Mesh(new RoundedBoxGeometry(.34,.057,.39,2,.024),paint(col))
    folded.position.set(-8.12,y+.66+.058*(i%3),i<3 ? -3.09 : -2.6)
    g.add(tag(folded, 'home-folded-clothes'))
  }
}
