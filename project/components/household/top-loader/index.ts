import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { glossEnamel } from '../../../materials/enamel'
import { canvasMap } from '../../../materials/canvas-map'

// The flat drawing places a washer beneath the loft. The lid, dial layout
// and finish are inferred. Keep every fitting inside the existing footprint.
export function topLoader(g: T.Object3D) {
  g.clear()
  const enamel = glossEnamel('#d3d5c6'), edge = glossEnamel('#7f9c92')
  const gasket = new T.MeshStandardMaterial({color:'#303833', roughness:.78})
  const trim = new T.MeshStandardMaterial({color:'#ddd6b9', roughness:.37})
  const mould = (at: XYZ, size: XYZ, radius: number, material: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(...size, 1, radius), material)
    m.position.set(...at)
    g.add(m)
  }
  for (const x of [-.21,.21]) for (const z of [-.19,.19])
    rod(g,[x,0,z],[x,.046,z],.028,gasket,12)
  mould([0,.065,0],[.526,.056,.51],.018,gasket)
  mould([0,.43,0],[.552,.69,.525],.032,enamel)
  mould([0,.774,0],[.556,.016,.53],.007,gasket)
  mould([0,.81,0],[.57,.067,.546],.022,edge)
  mould([0,.917,-.207],[.54,.178,.118],.03,trim)
  const fascia = new T.MeshStandardMaterial({roughness:.48,map:canvasMap(512,112,c=>{
    c.fillStyle='#253733'
    c.fillRect(0,0,512,112)
    c.fillStyle='#ddd7c0'
    c.font='bold 15px sans-serif'
    c.textAlign='center'
    for (const [i,label] of ['WASH','RINSE','SPIN'].entries()) {
      const x = 78 + i*178
      c.fillText(label,x,104)
      for(let j=0;j<=12;j++){
        const a = Math.PI*(.8+1.4*j/12)
        c.fillRect(x+40*Math.cos(a),47+40*Math.sin(a),j%3?2:4,4)
      }
    }
  })})
  box(g,[0,.919,-.147],[.492,.112,.008],fascia)
  for(const x of [-.171,0,.171]) {
    rod(g,[x,.927,-.144],[x,.927,-.108],.031,trim,20)
    box(g,[x,.927,-.107],[.006,.044,.006],gasket).rotation.z = x*6+.3
  }
  // A clear lid in a painted rim, the steel drum and a twist of washing showing through it.
  const steel = new T.MeshStandardMaterial({color:'#9aa09c', roughness:.32, metalness:.75})
  rod(g,[0,.838,.058],[0,.845,.058],.19,gasket,40)
  for (const [radius,thick,y,mat] of [[.172,.016,.858,trim],[.14,.007,.85,steel]] as const) {
    const ring = new T.Mesh(new T.TorusGeometry(radius,thick,8,48), mat)
    ring.rotation.x = Math.PI/2
    ring.position.set(0,y,.058)
    g.add(ring)
  }
  for (const [x,z,color] of [[-.045,.03,'#8fa4c0'],[.05,.085,'#c9c2b0'],[.01,.01,'#8a5348']] as const) {
    // A soft crumpled lump, pressed flat under the lid.
    const lump = new T.IcosahedronGeometry(.065,3), p = lump.attributes.position
    for (let i=0;i<p.count;i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = .8+.28*Math.sin(a*97+b*41)*Math.sin(c*83+a*29)+.12*Math.sin((a+c)*190)
      p.setXYZ(i, a*k*1.25, b*k*.16, c*k*.85)
    }
    lump.computeVertexNormals()
    const cloth = new T.Mesh(lump, new T.MeshStandardMaterial({color, roughness:1}))
    cloth.rotation.y = x*40
    cloth.position.set(x,.849,z)
    g.add(cloth)
  }
  const glass = new T.Mesh(new T.CylinderGeometry(.16,.16,.006,48),
    new T.MeshStandardMaterial({color:'#b9d0c8', roughness:.06, metalness:.15, transparent:true, opacity:.28, depthWrite:false}))
  glass.position.set(0,.869,.058)
  g.add(glass)
  mould([0,.874,.16],[.13,.025,.031],.009,trim)
  for(const side of [-1,1]) {
    mould([side*.275,.67,0],[.009,.05,.17],.004,edge)
    box(g,[side*.28,.665,0],[.003,.023,.136],gasket)
    for(let i=0;i<6;i++) box(g,[side*.276,.148+i*.012,-.103],[.003,.005,.14],gasket)
  }
  // Drain hose clipped up the side, with the return behind the control panel.
  wire(g,[[.274,.13,.105],[.284,.16,.1],[.284,.42,.05],[.283,.6,-.163],
    [.284,.77,-.21],[.273,.905,-.225],[.25,.925,-.25]],.013,gasket)
  for(const y of [.17,.51,.73]) mould([0,y,.263],[.476,.008,.007],.003,enamel)
}
