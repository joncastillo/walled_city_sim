import * as T from 'three'
import { docParts } from '../../../../../engine/tag'

// Batch neighbouring surfaces by finish. Keep a face range per source lot so
// a hit on a merged mesh can still be traced back to the original drawing.
type Marks = NonNullable<ReturnType<typeof docParts>>
export const surveyId = 'lane-20261220/resident/'
const white = new T.Color()

export class Surface {
  private positions: number[] = []
  private normals: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private parts: Marks = []
  private smooth = false

  private point(x: number, y: number, z: number, nx: number, ny: number, nz: number,
    u: number, v: number, color: T.Color, shade: number) {
    this.positions.push(x,y,z)
    this.normals.push(nx,ny,nz)
    this.uv.push(u,v)
    this.colors.push(color.r*shade,color.g*shade,color.b*shade)
  }

  // The wall is on the left of the directed edge. The exposed face looks right.
  side(ax: number, az: number, bx: number, bz: number, y: number, h: number,
    color = white, width = 3, low = y/3, high = h/3, bottom = 1, top = 1, start = 0) {
    const length = Math.hypot(bx-ax,bz-az)
    if (length < .0001 || h <= y) return
    const n = this.positions.length/3, nx = (bz-az)/length, nz = (ax-bx)/length
    this.point(ax,y,az,nx,0,nz,start,low,color,bottom)
    this.point(ax,h,az,nx,0,nz,start,high,color,top)
    this.point(bx,h,bz,nx,0,nz,start+length/width,high,color,top)
    this.point(bx,y,bz,nx,0,nz,start+length/width,low,color,bottom)
    this.indices.push(n,n+1,n+2, n,n+2,n+3)
  }

  cap(shape: number[][], y: number, size: number, color = white, underside = false) {
    const start = this.positions.length/3
    const rings = shape.map(ring => {
      const points = []
      for (let i=0; i<ring.length; i+=2) {
        const x=ring[i], z=ring[i+1]
        points.push(new T.Vector2(x,z))
        this.point(x,y,z,0,underside ? -1 : 1,0,x/size,-z/size,color,underside ? .5 : 1)
      }
      return points
    })
    for (const [a,b,c] of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))) {
      if (underside) this.indices.push(start+a,start+b,start+c)
      else this.indices.push(start+c,start+b,start+a)
    }
  }

  // One flat slope of a roof. Points are x, y, z in turn and all lie in one plane.
  slope(points: number[], size: number, color = white) {
    const start = this.positions.length/3, at = (i: number) => new T.Vector3(...points.slice(i*3,i*3+3) as [number,number,number])
    const flat: T.Vector2[] = [], corners = Array.from({ length:points.length/3 },(_,i) => at(i))
    for (const p of corners) flat.push(new T.Vector2(p.x,p.z))
    const faces = T.ShapeUtils.triangulateShape(flat,[])
    // The largest triangle gives the steadiest normal.
    const normal = new T.Vector3()
    for (const [a,b,c] of faces) {
      const n = corners[b].clone().sub(corners[a]).cross(corners[c].clone().sub(corners[a]))
      if (n.lengthSq() > normal.lengthSq()) normal.copy(n)
    }
    normal.normalize()
    if (normal.y < 0) normal.negate()
    for (const p of corners) this.point(p.x,p.y,p.z,normal.x,normal.y,normal.z,p.x/size,-p.z/size,color,1)
    for (const [a,b,c] of faces) {
      const up = corners[b].clone().sub(corners[a]).cross(corners[c].clone().sub(corners[a])).y > 0
      this.indices.push(start+a,start+(up ? b : c),start+(up ? c : b))
    }
  }

  // Keep a connected grid for each fold. The cloth solver pins the top edge of
  // each connected piece and the thread directions follow its texture coordinates.
  grid(across: number, down: number, sample: (u: number,v: number) => [T.Vector3,T.Color,number,number,number]) {
    const stride = across+1
    for (let j=0; j<=down; j++) for (let i=0; i<=across; i++) {
      const [p,dye,shade,u,v] = sample(i/across,j/down)
      const k = this.positions.length/3
      this.point(p.x,p.y,p.z,0,0,0,u,v,dye,shade)
      if (i && j) this.indices.push(k-stride-1,k-1,k-stride, k-stride,k-1,k)
    }
    this.smooth = true
  }

  // A flat picture, such as a bunch of leaves. u and v run from its middle to the right and to the top.
  card(middle: T.Vector3, u: T.Vector3, v: T.Vector3, color = white) {
    const n = this.positions.length/3
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      const p = middle.clone().addScaledVector(u,a).addScaledVector(v,b)
      // Leaves take the light from above, whichever way they turn.
      this.point(p.x,p.y,p.z,0,1,0,(a+1)/2,(b+1)/2,color,.72+.28*(b+1)/2)
    }
    // Both sides are drawn, with the same light on each.
    this.indices.push(n,n+1,n+2, n,n+2,n+3, n,n+2,n+1, n,n+3,n+2)
  }

  // One piece of cloth or sheet with four free corners, in order round its edge.
  sheet(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3, color = white, shade = 1,
    normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize()) {
    const n = this.positions.length/3
    for (const [p,u,v] of [[a,0,1],[b,1,1],[c,1,0],[d,0,0]] as [T.Vector3,number,number][])
      this.point(p.x,p.y,p.z,normal.x,normal.y,normal.z,u,v,color,shade)
    this.indices.push(n,n+1,n+2, n,n+2,n+3)
  }

  // A wall that ends under a sloping roof.
  gable(ax: number, az: number, atop: number, bx: number, bz: number, btop: number, y: number, color = white, width = 3) {
    const length = Math.hypot(bx-ax,bz-az)
    if (length < .0001) return
    const n = this.positions.length/3, nx = (bz-az)/length, nz = (ax-bx)/length
    this.point(ax,y,az,nx,0,nz,0,y/width,color,1)
    this.point(ax,atop,az,nx,0,nz,0,atop/width,color,1)
    this.point(bx,btop,bz,nx,0,nz,length/width,btop/width,color,1)
    this.point(bx,y,bz,nx,0,nz,length/width,y/width,color,1)
    this.indices.push(n,n+1,n+2, n,n+2,n+3)
  }

  // An oriented section for a frame, rail or pitched sheet. Use the same
  // material batches as the rest of the block, including per-face IDs.
  member(a: T.Vector3, b: T.Vector3, inward: T.Vector3, gauge: number, depth: number,
    color: T.Color, scale: number) {
    const middle = a.clone().lerp(b,.5)
    const length = b.clone().sub(a)
    const side = inward.clone().cross(length).normalize().multiplyScalar(gauge)
    const back = length.clone().cross(side).normalize().multiplyScalar(depth)
    if (!side.lengthSq() || !back.lengthSq()) throw Error('Degenerate frame')
    const face = (u: T.Vector3, v: T.Vector3, w: T.Vector3, sign: number) => {
      const center = middle.clone().addScaledVector(w,.5*sign)
      const normal = w.clone().normalize().multiplyScalar(sign)
      const base = this.positions.length/3, width = u.length()/scale, height = v.length()/scale
      for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
        const p = center.clone().addScaledVector(u,(i-.5)*sign).addScaledVector(v,j-.5)
        this.point(p.x,p.y,p.z,normal.x,normal.y,normal.z,i*width,j*height,color,1)
      }
      this.indices.push(base,base+1,base+2,base,base+2,base+3)
    }
    for (const sign of [-1,1]) {
      face(length,side,back,sign)
      face(side,back,length,sign)
      face(back,length,side,sign)
    }
  }

  // A short bundle seen against a board. Share the vertices at bends.
  ribbon(path: T.Vector3[], normal: T.Vector3, half: number, color: T.Color) {
    const start = this.positions.length/3
    const cross = new T.Vector3()
    for (let i=0; i<path.length; i++) {
      const a = path[i], b = path[i+1] ?? a, prev = path[i-1] ?? a
      cross.subVectors(b,prev).cross(normal).normalize().multiplyScalar(half)
      for (const s of [-1,1])
        this.point(a.x+cross.x*s,a.y+cross.y*s,a.z+cross.z*s,normal.x,normal.y,normal.z,s,i,color,s===1 ? .7 : 1)
      const n = start+2*i
      if (i) this.indices.push(n-2,n-1,n+1,n-2,n+1,n)
    }
  }

  // Rectangular face in a single horizontal texture atlas.
  label(bottomLeft: T.Vector3, bottomRight: T.Vector3, height: number, normal: T.Vector3, which: number, columns: number) {
    const n = this.positions.length/3
    for (const [p,u] of [[bottomLeft,0],[bottomRight,1]] as const) {
      for (const up of [0,1]) this.point(p.x,p.y+height*up,p.z,normal.x,normal.y,normal.z,(which+u)/columns,up,white,1)
    }
    this.indices.push(n,n+2,n+3,n,n+3,n+1)
  }

  // Revolve a section from the outer foot over the lip to the inside.
  // Keep continuous texture coordinates and face the inner wall into the opening.
  lathe(x: number, z: number, profile: [number, number, number][], color: T.Color, sides: number, size: number) {
    let v = 0
    const circum = profile[0][0]*Math.PI*2/size
    for (let j=1; j<profile.length; j++) {
      const [r0,y0,a] = profile[j-1], [r1,y1,b] = profile[j]
      const l = Math.hypot(r1-r0,y1-y0), end = v+l/size
      const radial = (y1-y0)/l, ny = (r0-r1)/l
      for (let k=0; k<=sides; k++) {
        const angle = (k%sides)/sides*Math.PI*2, c = Math.cos(angle), s = Math.sin(angle)
        const n = this.positions.length/3, u = k/sides*circum
        this.point(x+c*r0,y0,z+s*r0,c*radial,ny,s*radial,u,v,color,a)
        this.point(x+c*r1,y1,z+s*r1,c*radial,ny,s*radial,u,end,color,b)
        if (k<sides) this.indices.push(n,n+1,n+3,n,n+3,n+2)
      }
      v = end
    }
  }

  // A pipe or cable through several points, round enough to read from the lane.
  tube(points: T.Vector3[], radius: number, color: T.Color, sides = 6, scale = .5, caps = false) {
    for (let i=1; i<points.length; i++) {
      const a = points[i-1], b = points[i], along = b.clone().sub(a), length = along.length()
      if (length < .001) continue
      along.divideScalar(length)
      const u = new T.Vector3(...(Math.abs(along.y) > .9 ? [1,0,0] : [0,1,0]) as [number,number,number]).cross(along).normalize()
      const v = along.clone().cross(u), start = this.positions.length/3
      for (let k=0; k<=sides; k++) {
        const angle = k/sides*Math.PI*2, n = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
        for (const [end,t] of [[a,0],[b,length]] as [T.Vector3,number][])
          this.point(end.x+n.x*radius,end.y+n.y*radius,end.z+n.z*radius,n.x,n.y,n.z,k/sides*radius*6.3/scale,t/scale,color,1)
        if (k < sides) this.indices.push(start+k*2,start+k*2+2,start+k*2+3,start+k*2,start+k*2+3,start+k*2+1)
        if (caps && k>1 && k<sides) {
          if (i===1) this.indices.push(start,start+k*2,start+k*2-2)
          if (i===points.length-1) this.indices.push(start+1,start+k*2-1,start+k*2+1)
        }
      }
    }
  }

  mark(id: string, ring: number[], height: number, name?: string) {
    const end = this.indices.length/3
    if (end === (this.parts.at(-1)?.[0] ?? 0)) return
    let x = 0, z = 0
    for (let i=0; i<ring.length; i+=2) { x+=ring[i]; z+=ring[i+1] }
    const center = new T.Vector3(2*x/ring.length,height,2*z/ring.length)
    this.parts.push([end,surveyId+id,center,undefined,name ?? id.replaceAll('/',' ')])
  }

  get empty() { return this.indices.length === 0 }

  mesh(material: T.Material, name: string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions,3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normals,3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors,3))
    geo.setIndex(this.indices)
    if (this.smooth) geo.computeVertexNormals()
    geo.computeBoundingBox()
    geo.computeBoundingSphere()
    const object = new T.Mesh(geo,material)
    object.name = name
    if (this.parts.length) object.userData.docs = this.parts
    return object
  }
}

export function edges(shape: number[][], visit: (ax: number,az: number,bx: number,bz: number) => void) {
  for (const ring of shape) {
    for (let j=ring.length-2,i=0; i<ring.length; j=i,i+=2) visit(ring[j],ring[j+1],ring[i],ring[i+1])
  }
}

export class Blocks {
  private groups = new Map<string,Surface>()
  // Keep the caps, wall and metal batches small enough to cull across the lane.
  at(key: string, ring: number[]) {
    const id = key + '/' + Math.floor(ring[0]/24) + '/' + Math.floor(ring[1]/24)
    if (!this.groups.has(id)) this.groups.set(id,new Surface())
    return this.groups.get(id)!
  }
  finish(name: string, load: (key: string) => T.Material) {
    const root = new T.Group(), paint = new Map<string,T.Material>()
    root.name = name
    for (const [id,batch] of this.groups) {
      if (batch.empty) continue
      const key = id.split('/')[0]
      if (!paint.has(key)) paint.set(key,load(key))
      root.add(batch.mesh(paint.get(key)!,name+' '+id))
    }
    this.groups.clear()
    return root
  }
}
