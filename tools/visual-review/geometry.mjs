// CPU visibility study for a static Three mesh. No browser, texture uploads or
// lighting bake. Use an orthographic camera to compare dimensions side by side.
import * as T from 'three'
import { crc32, deflateSync } from 'node:zlib'

function chunk(type, bytes) {
  const data = Buffer.alloc(bytes.length + 12)
  data.writeUInt32BE(bytes.length)
  data.write(type,4,'ascii')
  data.set(bytes,8)
  data.writeUInt32BE(crc32(data.subarray(4,-4)),data.length-4)
  return data
}

export function png(width,height,rgb) {
  if (rgb.length !== width*height*3) throw Error('Expected RGB pixels')
  const header = Buffer.alloc(13), stride = width*3
  header.writeUInt32BE(width,0)
  header.writeUInt32BE(height,4)
  header.set([8,2],8)
  const bytes = Buffer.alloc((stride+1)*height)
  for (let i=0; i<height; i++) bytes.set(rgb.subarray(i*stride,(i+1)*stride),i*(stride+1)+1)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))])
}

export function triangles(root, describe) {
  root.updateMatrixWorld(true)
  const points = [], faces = []
  const ab = new T.Vector3(), ac = new T.Vector3()
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return
    if (mesh.isInstancedMesh || mesh.isSkinnedMesh) throw Error('Study static meshes only')
    const { index, attributes } = mesh.geometry, base = points.length
    const at = i => base + (index ? index.getX(i) : i)
    for (let j=0; j<attributes.position.count; j++)
      points.push(new T.Vector3().fromBufferAttribute(attributes.position,j).applyMatrix4(mesh.matrixWorld))
    for (let i=0; i<(index ?? attributes.position).count; i+=3) {
      const a = at(i), b = at(i+1), c = at(i+2)
      ab.subVectors(points[b],points[a])
      ac.subVectors(points[c],points[a])
      const normal = ab.cross(ac).normalize()
      if (!normal.lengthSq()) continue
      const info = describe(mesh,i/3)
      if (info) faces.push({a,b,c,normal:normal.clone(),...info})
    }
  })
  return {points,faces}
}

function project(camera,w,h) {
  if (!camera.isOrthographicCamera) throw Error('Use an orthographic study camera')
  camera.updateMatrixWorld()
  const screen = new T.Matrix4().set(w/2,0,0,w/2, 0,-h/2,0,h/2, 0,0,1,0, 0,0,0,1)
  return screen.multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
}

function draw({points,faces},matrix,w,h) {
  const vertices = points.map(p => p.clone().applyMatrix4(matrix))
  const depth = new Float32Array(w*h).fill(1)
  const owners = new Int32Array(w*h).fill(-1)
  for (let i=0; i<faces.length; i++) {
    const face = faces[i], a = vertices[face.a], b = vertices[face.b], c = vertices[face.c]
    const ux = b.x-a.x, uy = b.y-a.y, vx = c.x-a.x, vy = c.y-a.y
    const det = ux*vy-uy*vx
    if (det>=-1e-8) continue
    const x0 = Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)))
    const x1 = Math.min(w,Math.ceil(Math.max(a.x,b.x,c.x)))
    const y0 = Math.max(0,Math.floor(Math.min(a.y,b.y,c.y)))
    const y1 = Math.min(h,Math.ceil(Math.max(a.y,b.y,c.y)))
    for (let y=y0;y<y1;y++) {
      const dy = y+.5-a.y
      for (let x=x0;x<x1;x++) {
        const dx = x+.5-a.x
        const u = (dx*vy-dy*vx)/det, v = (dy*ux-dx*uy)/det
        if (u < -1e-8 || v < -1e-8 || u+v > 1+1e-8) continue
        const d = a.z + u*(b.z-a.z) + v*(c.z-a.z), j = y*w+x
        if (d < -1 || d >= depth[j]) continue
        depth[j] = d
        owners[j] = i
      }
    }
  }
  return {depth,owners}
}

export function study(data,camera,sun,w,h,{sky = [222,228,226],shadowSize = 1536,bias = .035} = {}) {
  const view = project(camera,w,h), light = project(sun,shadowSize,shadowSize)
  const {depth,owners} = draw(data,view,w,h)
  const shadow = draw(data,light,shadowSize,shadowSize).depth
  const lookup = light.multiply(view.invert())
  const direction = sun.getWorldDirection(new T.Vector3()).negate()
  const shades = data.faces.map(({normal,color}) => {
    const lit = Math.max(0,normal.dot(direction))
    const fill = .61 + .11*normal.y
    return {lit,fill,rgb:[color>>16&255,color>>8&255,color&255]}
  })
  const pixels = new Uint8ClampedArray(w*h*3)
  const p = new T.Vector3(), tolerance = 2*bias/(sun.far-sun.near)
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    const j = y*w+x, k = owners[j]
    if (k<0) {
      pixels.set(sky,j*3)
      continue
    }
    const {lit,fill,rgb} = shades[k]
    let exposure = lit
    if (lit>0) {
      p.set(x+.5,y+.5,depth[j]).applyMatrix4(lookup)
      const a = Math.floor(p.x), b = Math.floor(p.y)
      if (a>=0 && b>=0 && a<shadowSize && b<shadowSize &&
          p.z-shadow[b*shadowSize+a]>tolerance/Math.max(.2,lit)) exposure = 0
    }
    const level = fill+.46*exposure
    for (let c=0;c<3;c++) pixels[j*3+c] = rgb[c]*level
  }
  return {pixels,owners,depth}
}
