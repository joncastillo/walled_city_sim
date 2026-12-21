import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// The flat drawing places a washer beneath the loft. The lid, dial layout
// and finish are inferred. Keep every fitting inside the existing footprint.
export function topLoader(g: T.Object3D) {
  g.clear()
  const enamel = aged('#c3c6b4'), edge = aged('#78938a')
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
  for(const [y,r,mat] of [[.844,.19,gasket],[.852,.181,trim],[.86,.157,edge]] as const)
    rod(g,[0,y-.003,.058],[0,y+.007,.058],r,mat,40)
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
