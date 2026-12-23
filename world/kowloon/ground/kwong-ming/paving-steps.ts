import { tag } from '../../../../engine/tag'
import { patchConcrete } from '../../../../materials/patches'
import * as T from 'three'
import { random, box, rod, wire } from '../../../../engine/objects'
import { rubble, wornSill, stoneFinish } from '../../../../components/props/worn-stone'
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
  nosings(g)
  const z = firstRiser+.22
  const grate = g.children.length
  drainGrate(g, .88, z)
  for (const part of g.children.slice(grate)) tag(part, 'lane-drain-grate')
}

// Rusted angle iron set in the lip of each step, broken into lengths, with grit and mortar lost into the corners.
function nosings(g: T.Group) {
  const r = random(91)
  const iron = new T.MeshStandardMaterial({ color: '#33241a', metalness: .3, roughness: .65 })
  const worn = new T.MeshStandardMaterial({ color: '#3b332a', metalness: .35, roughness: .48 })
  for (const i of [2,5,8]) {
    const [d,y] = profile[i], z = firstRiser-d
    for (let x = -.78; x < .74;) {
      const long = .16+r()*.3, gap = r() < .3 ? .03+r()*.09 : .006
      const end = Math.min(.78,x+long), mid = (x+end)/2
      // Follow the paving: short pieces let into the lip, just proud of it.
      for (let at = x; at < end-.001; at += .04) {
        const to = Math.min(end,at+.04), cx = (at+to)/2, h = laneHeight(cx,z)
        const top = h > .01 ? h : -.003
        box(g,[cx,top-.002,z-.009],[to-at+.001,.006,.018],Math.abs(cx)<.3 ? worn : iron)
        box(g,[cx,top-.011,z+.001],[to-at+.001,.02,.004],iron)
      }
      for (const sx of [x+.025,end-.025]) rod(g,[sx,laneHeight(sx,z)-.001,z-.009],[sx,laneHeight(sx,z)+.0025,z-.009],.005,worn,8)
      x = end+gap
    }
    for (let k=0;k<22;k++) {
      const side = k%2 ? 1 : -1, x = side*(.44+r()*.34), at = z-.03-r()*.05
      const grit = rubble(.007+r()*.017, 1+(k%9))
      grit.position.set(x,laneHeight(x,at)+grit.userData.sink,at)
      grit.rotation.y = r()*6
      g.add(grit)
    }
  }
}

// A cast iron gully: a stone surround, a lipped frame, rounded bars over a black sump, rust and two lifting holes.
function drainGrate(g: T.Group, x: number, z: number) {
  const iron = new T.MeshStandardMaterial({ color: '#57534a', metalness: .6, roughness: .46 })
  const rust = new T.MeshStandardMaterial({ color: '#6a3d22', metalness: .25, roughness: .8 })
  box(g,[x,.004,z],[.39,.006,.2],new T.MeshBasicMaterial({color:'#030302'}))
  for (const s of [-1,1]) {
    box(g,[x,.018,z+s*.108],[.45,.022,.026],iron)
    box(g,[x+s*.212,.018,z],[.026,.022,.19],iron)
    const surround = wornSill(.52,.024,.05,s+4,stoneFinish('#605d55',.82))
    surround.position.set(x,0,z+s*.146)
    if (s > 0) surround.rotation.y = Math.PI
    g.add(surround)
    const side = wornSill(.242,.024,.04,s+9,stoneFinish('#605d55',.82))
    side.position.set(x+s*.248,0,z)
    side.rotation.y = -s*Math.PI/2
    g.add(side)
  }
  for (let i=0;i<9;i++) {
    const bx = x-.176+i*.044
    rod(g,[bx,.022,z-.097],[bx,.022,z+.097],.0095,i%4===2 ? rust : iron,10)
  }
  rod(g,[x-.2,.016,z],[x+.2,.016,z],.008,iron,8)
  for (const s of [-1,1]) for (const t of [-1,1]) {
    rod(g,[x+s*.212,.028,z+t*.108],[x+s*.212,.033,z+t*.108],.01,rust,10)
  }
  // Hair, straw and a flattened wrapper caught across the bars.
  const r = random(58)
  for (let i=0;i<26;i++) {
    const a = r()*6.3, cx = x+.1+(r()-.5)*.1, cz = z+(r()-.5)*.1
    wire(g,[[cx,.033,cz],[cx+Math.cos(a)*.025,.036,cz+Math.sin(a)*.025],[cx+Math.cos(a+.7)*.05,.032,cz+Math.sin(a+.7)*.05]],.0012,i%3?'#2a2419':'#8a7446')
  }
}
