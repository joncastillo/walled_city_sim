import * as T from 'three'
import { wire } from '../../../engine/objects'

// Markings follow the body rather than separate raised patches. The coat
// and ear colours are inferred from the pattern in the panorama drawing.
export function shelfCoat(group: T.Group, head: T.Group, upright: boolean) {
  const body = group.children[0] as T.Mesh
  const skull = head.children[0] as T.Mesh
  const fur = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })
  const chin = new T.Color('#e3d6bb'), flank = new T.Color(upright ? '#d5c9b0' : '#907b5f')
  const saddle = new T.Color(upright ? '#776149' : '#3b3129')
  const {smoothstep, clamp} = T.MathUtils
  function shade(mesh: T.Mesh, face: boolean) {
    const pos = mesh.geometry.attributes.position
    const colors: number[] = []
    for (let i=0; i<pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      const stripe = Math.sin(x * 144 + Math.sin(y*42)*1.3 + z*35)
      const ripple = Math.sin(51*x + 19*y + 42*z)
      const cap = face ? smoothstep(y + Math.abs(x)*.45 + .006*ripple, .019, .04)
        : smoothstep(y - .44*x + .016*ripple, .087, .14)
      const bib = face ? smoothstep(z-y*.4,.037,.057)
        : (1 - smoothstep(y, .02, .06)) * smoothstep(x, -.05, .06)
      const tint = flank.clone().lerp(saddle, cap).lerp(chin, bib)
      const light = face ? .78 + y*3.2 : .46 + .58*smoothstep(y,0,.115)
      tint.multiplyScalar(clamp(light, .35, 1.12) * (1 - .38*cap*smoothstep(stripe,.12,1)))
      colors.push(tint.r,tint.g,tint.b)
    }
    mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh.material = fur
  }
  shade(body,false)
  shade(skull,true)
  const pads = new T.MeshStandardMaterial({ color: '#ad7664', roughness: .84, side: T.DoubleSide })
  for (const side of [-1,1]) {
    const ear = new T.BufferGeometry()
    ear.setAttribute('position', new T.Float32BufferAttribute([
      .025*side,.040,.022, .046*side,.074,.007, .051*side,.038,.021
    ],3))
    ear.computeVertexNormals()
    head.add(new T.Mesh(ear,pads))
    for (let i=0; i<3; i++) {
      const y = -.016 - .004*i
      wire(head, [[.015*side,y,.06],[.044*side,y+.003,.068],
        [.082*side,y-.002*i,.065]], .00065, '#d4cbb7')
    }
  }
}
