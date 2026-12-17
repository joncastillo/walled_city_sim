import * as T from 'three'
import { rod, wire } from '../../../../engine/objects'
import { nickel } from './chair'
import { layout } from './layout'

export function dryer(g: T.Group) {
  const head = new T.Group()
  // Pulled out on its arms behind the customer's chair.
  const at = layout.seats[0]
  head.position.set(-1.66, 2.05, at)
  head.rotation.z = -1.75
  g.add(head)
  function shell(profile: number[][], material: T.Material) {
    const section = profile.map(([r, y]) => new T.Vector2(r, y))
    head.add(new T.Mesh(new T.LatheGeometry(section, 36), material))
  }
  const enamel = new T.MeshPhongMaterial({ color: '#dbc9a5', shininess: 48, specular: 0x46413b })
  const smoked = new T.MeshPhongMaterial({
    color: '#574338', transparent: true, opacity: .63, depthWrite: false,
    side: T.DoubleSide, specular: 0x999184, shininess: 78,
  })
  shell([[0,-.196],[.09,-.18],[.154,-.14],[.198,-.08],[.219,0],[.221,.08],[.217,.101],[.195,.101],[.193,.055],[0,.055]], enamel)
  shell([[.211,.1],[.216,.142],[.231,.25],[.235,.292],[.232,.306],[.224,.306]], smoked)
  for (const [y,r] of [[.094,.218],[.303,.23],[.013,.221]]) {
    const trim = new T.Mesh(new T.TorusGeometry(r,.005,6,36), nickel)
    trim.rotation.x = Math.PI / 2
    trim.position.y = y
    head.add(trim)
  }
  rod(head,[0,.055,0],[0,.062,0],.193,'#271f1a',36)
  for (let i = -6; i <= 6; i++) {
    const z = i * .027
    const w = Math.sqrt(.188 ** 2 - z*z)
    rod(head,[-w,.067,z],[w,.067,z],.004,'#786d5c',6)
  }
  for (const s of [-1,1]) {
    rod(head,[0,0,s*.207],[0,0,s*.247],.037,nickel,20)
    rod(head,[0,0,s*.247],[0,0,s*.254],.02,'#3f3930',16)
    wire(g,[[-2.14,2.37,at],[-1.93,2.33,at+s*.232],[-1.66,2.05,at+s*.232]],.014,nickel)
  }
  rod(g,[-2.155,2.37,at],[-2.12,2.37,at],.062,enamel,20)
}
