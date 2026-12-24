import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { flat, homeY, partition } from './plan'
import { cageFittings, cageRoof } from './home-cage-fittings'

export function homeCage(parent: T.Group) {
  const g = new T.Group()
  tag(g, 'home-balcony-cage')
  g.position.set(-9.28,homeY,flat[2]-partition)
  parent.add(g)
  const metal = aged('#416456')
  const rail = aged('#655445')
  box(g,[0,.59,-.405],[2.72,.065,.81],rail)
  cageRoof(g)
  cageFittings(g,metal,rail)
  for (const z of [-.025,-.8]) box(g,[0,2.285,z],[2.78,.035,.035],metal)
  for (const y of [.65,1.05,1.85,2.24]) {
    box(g,[0,y,-.79],[2.71,.028,.031],metal)
    for (const side of [-1,1]) box(g,[side*1.34,y,-.387],[.032,.028,.774],metal)
  }
  for (let i=-10;i<=10;i++) {
    const x = i*.134
    rod(g,[x,.62,-.79],[x,2.27,-.79],i%5 ? .009 : .016,metal,8)
  }
  for (const side of [-1,1]) {
    const x = side*1.34
    for (let j=1;j<=5;j++) rod(g,[x,.62,-j*.13],[x,2.27,-j*.13],.01,metal,8)
    rod(g,[x,.12,0],[x,.56,-.74],.025,rail)
  }
  rod(g,[-1.34,1.94,-.48],[1.34,1.94,-.48],.014,'#876642')
  for (const [i,x] of [-.94,-.56,.99].entries()) {
    const length = [.58,.38,.72][i]
    const cloth = new T.PlaneGeometry(.32,length,16,8)
    const p = cloth.attributes.position
    for (let j=0;j<p.count;j++) {
      const u=p.getX(j), v=p.getY(j)
      p.setXYZ(j,u,v+.014*Math.cos(u*24),.021*Math.sin(u*51+v))
    }
    cloth.computeVertexNormals()
    const towel = new T.Mesh(cloth,new T.MeshLambertMaterial({
      color:['#a45347','#e1cd9a','#5e8991'][i],side:T.DoubleSide,
    }))
    towel.position.set(x,1.93-length/2,-.48)
    g.add(tag(towel, 'home-towels'))
    for (const dx of [-.12,.12]) tag(box(g,[x+dx,1.94,-.48],[.016,.082,.039],'#b1814e'), 'home-towels')
  }
}
