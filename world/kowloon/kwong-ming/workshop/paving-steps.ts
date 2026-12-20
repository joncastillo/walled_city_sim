import { tag } from '../../../../engine/tag'
import { patchConcrete } from '../../../../materials/patches'
import * as T from 'three'
import { random, box } from '../../../../engine/objects'
import { concreteFloor } from '../../../../materials/concrete'
import { firstRiser, laneHeight, profile } from './grade'

export function pavingSteps(g: T.Group) {
  const rng = random(374)
  const xs = 40, stride = xs+1
  const positions = [], colors = [], uv = [], indices = []
  let row = 0
  for (let i = 0; i < profile.length; i++) {
    const [d, y] = profile[i]
    const length = i ? d - profile[i-1][0] : 0
    const rows = Math.max(1, Math.ceil(length/.085))
    for (let k=1; k<=rows; k++,row++) {
      const along = d - length*(1-k/rows)
      const edge = i === 2 || i === 5 || i === 8
      const riser = i === 1 || i === 4 || i === 7
      for (let j=0; j<=xs; j++) {
        const x = j*3/xs-1.5
        const z = firstRiser-along
        const chip = edge && rng()<.21 ? rng()*.022 : 0
        const h = laneHeight(x,z)
        const gutter = Math.exp(-((x-.18+.05*Math.sin(5*d))**2)/(.006+.018*rng()))
        const wall = T.MathUtils.smoothstep(Math.abs(x),.43,.83)
        const tone = (.73+.31*rng())*(1-.69*gutter-.63*wall) * (riser ? .46 : edge ? 1.21 : 1)
        positions.push(x, h > .01 ? h-chip+.009*(rng()-.5) : -.003,
          z + (edge ? -.8*chip : 0))
        colors.push(tone,tone*.94,tone*.84)
        uv.push(x/3,(along+y)/3)
        if (row && j) {
          const b = stride*row+j
          indices.push(b-stride-1,b-stride,b, b-stride-1,b,b-1)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mat = patchConcrete(concreteFloor())
  mat.vertexColors = true
  mat.roughness = .79
  g.add(new T.Mesh(geo,mat))
  const z = firstRiser+.22
  const grate = g.children.length
  box(g,[.88,.008,z],[.43,.014,.24],'#262a25')
  for (let i=0;i<10;i++) box(g,[.69+i*.042,.02,z],[.018,.016,.22],'#585448')
  for (const part of g.children.slice(grate)) tag(part, 'lane-drain-grate')
}
