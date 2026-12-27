import * as T from 'three'
import { random } from '../../engine/objects'
import { lightGraphics } from '../../engine/quality'
import { canvasMap } from './canvas-map'

// Finishes for old wall services, painted in code and seen at arm's length: chipped and rust-bloomed pipe paint,
// dusty cable sheath, sawn timber, lime plaster, and the marks that water leaves below them.
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const made = new Map<string, T.MeshStandardMaterial>()

function finish(key: string, size: number, seed: number, tile: number, draw: Draw, options: T.MeshStandardMaterialParameters) {
  let material = made.get(key)
  if (!material) {
    const side = lightGraphics ? size / 2 : size
    const map = canvasMap(side, side, c => { c.scale(side / size, side / size); draw(c, random(seed)) })
    material = new T.MeshStandardMaterial({ map, bumpMap: map, ...options })
    material.userData.grain = tile
    made.set(key, material)
  }
  return material
}
const seedOf = (colour: string) => new T.Color(colour).getHex() % 9973

// A soft-edged spot, repeated across the edges so that the sheet tiles.
function spot(c: CanvasRenderingContext2D, size: number, x: number, y: number, radius: number, rgb: string, alpha: number) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    const cx = x + dx, cy = y + dy
    if (cx < -radius || cy < -radius || cx > size + radius || cy > size + radius) continue
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, radius)
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')')
    g.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = g
    c.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
  }
}

// A ragged patch: many small dots crowding toward its middle.
function bloom(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, radius: number, colours: string[], dots: number) {
  for (let i = 0; i < dots; i++) {
    const a = r() * Math.PI * 2, d = radius * r() ** .7 * (.7 + .3 * Math.sin(a * 3 + x))
    c.fillStyle = colours[Math.floor(r() * colours.length)]
    c.beginPath()
    c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, .5 + r() * radius * .17, 0, 7)
    c.fill()
  }
}

function mottle(c: CanvasRenderingContext2D, r: () => number, size: number, count: number, strength: number) {
  for (let i = 0; i < count; i++)
    spot(c, size, r() * size, r() * size, 8 + r() * 50, i % 2 ? '18,15,10' : '215,208,188', strength * (.4 + r()))
  for (let i = 0; i < size * 9; i++) {
    c.fillStyle = i % 2 ? 'rgba(20,16,10,.22)' : 'rgba(220,212,190,.13)'
    c.fillRect(r() * size, r() * size, .6 + r() * 1.4, .6 + r() * 1.4)
  }
}

// Old gloss on iron pipe. Across the sheet runs along the pipe and down the sheet runs round it.
export function pipePaint(base: string) {
  return finish('pipe' + base, 512, seedOf(base), .6, (c, r) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    mottle(c, r, 512, 90, .13)
    // Dirty water has run round the pipe and dried in narrow tide marks.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = r() * 512, long = 30 + r() * 150
      c.strokeStyle = i % 4 ? 'rgba(38,28,16,.15)' : 'rgba(190,180,150,.11)'
      c.lineWidth = .8 + r() * 3
      c.beginPath(); c.moveTo(x, y)
      c.quadraticCurveTo(x + (r() - .5) * 8, y + long / 2, x + (r() - .5) * 10, y + long); c.stroke()
    }
    // Paint lifted to the red primer, then to iron, with a brown halo where rust creeps under it.
    for (let i = 0; i < 34; i++) {
      const x = r() * 512, y = r() * 512, big = 3 + r() ** 3 * 30
      spot(c, 512, x, y, big * 2.1, '112,62,26', .42)
      bloom(c, r, x, y, big, ['#6b3b22', '#7d4a28', '#8a6a4c'], 90)
      bloom(c, r, x + big * .1, y, big * .62, ['#3a2113', '#55301a', '#8a5026', '#2a1a10'], 70)
    }
  }, { roughness: .5, metalness: .22, bumpScale: 1.4, vertexColors: true })
}

// Rubber and cloth cable jacket: rubbed, cracked across and filmed with dust.
export function cableSheath(base: string) {
  return finish('cable' + base, 256, seedOf(base), .2, (c, r) => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    mottle(c, r, 256, 40, .09)
    for (let y = 0; y < 256; y += 5) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y, 256, 1.4) }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? 'rgba(10,8,6,.45)' : 'rgba(190,178,150,.28)'
      c.fillRect(r() * 256, r() * 256, .8 + r() * 1.6, 5 + r() * 30)
    }
  }, { roughness: .52, bumpScale: .5, vertexColors: true })
}

export function sawnTimber(base = '#6a5a48') {
  return finish('timber' + base, 256, seedOf(base), .25, (c, r) => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    mottle(c, r, 256, 30, .12)
    for (let i = 0; i < 120; i++) {
      const y = r() * 256, sway = (r() - .5) * 7
      c.strokeStyle = i % 4 ? 'rgba(40,24,10,' + (.15 + r() * .35) + ')' : 'rgba(200,170,120,.22)'
      c.lineWidth = .5 + r() * 2
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + sway, 170, y - sway, 256, y); c.stroke()
    }
    for (let i = 0; i < 9; i++) bloom(c, r, r() * 256, r() * 256, 3 + r() * 7, ['#2c1b0e', '#3d2917'], 30)
  }, { roughness: .88, bumpScale: 1.6 })
}

export function limePlaster(base = '#a7a08e') {
  return finish('lime' + base, 256, seedOf(base), .2, (c, r) => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    mottle(c, r, 256, 44, .15)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['#5e584b', '#c9c3b0', '#837b69'][i % 3]
      c.beginPath(); c.arc(r() * 256, r() * 256, .4 + r() ** 3 * 2.4, 0, 7); c.fill()
    }
  }, { roughness: .96, bumpScale: 2.2 })
}

// Water marks on a wall, as clear decals: a wet fan with a dried tide line, lime laid down by hard water, green
// growth, and rust washed off iron. The top of each sheet is its source.
export type Mark = 'wet' | 'lime' | 'moss' | 'rust'
const marks = new Map<Mark, T.MeshStandardMaterial>()

function drawMark(kind: Mark, c: CanvasRenderingContext2D, r: () => number) {
  const dab = (x: number, y: number, radius: number, rgb: string, alpha: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  // A soft trickle from (x, y), swaying a little, thinning and fading, with a fuller foot where it dried.
  const trickle = (x: number, y: number, long: number, wide: number, rgb: string, alpha: number) => {
    const phase = r() * 7
    for (let d = 0; d < long; d += 2) {
      const left = 1 - d / long
      x += Math.sin(d * .03 + phase) * .2 + (r() - .5) * .5
      dab(x + (r() - .5) * 2, y + d, wide * (.45 + left * .55), rgb, alpha * (.15 + left * .45) * (.6 + r() * .4))
    }
    dab(x, y + long, wide * .8, rgb, alpha * .4)
  }
  if (kind === 'wet') {
    // Darkest at the top under the joint, spreading in uneven blots with no outline.
    for (let i = 0; i < 150; i++) {
      const down = r() ** 1.6, x = 128 + (r() - .5) * 150 * (1 - down * .6)
      dab(x, 22 + down * 135, 9 + r() * 22, i % 9 ? '34,31,20' : '96,74,38', .12 + r() * .1)
    }
    for (let i = 0; i < 5; i++) trickle(88 + r() * 80, 70 + r() * 40, 50 + r() * 100, 5 + r() * 7, '32,30,20', .75)
  } else if (kind === 'lime') {
    for (let i = 0; i < 6; i++) trickle(100 + r() * 56, 6 + r() * 20, 40 + r() ** 2 * 170, 5 + r() * 9, '196,190,168', .6)
    for (let i = 0; i < 220; i++) dab(128 + (r() - .5) * 90 * r(), 8 + r() * 56, 2 + r() * 5, '212,208,188', .42)
  } else if (kind === 'moss') {
    for (let i = 0; i < 4; i++) trickle(104 + r() * 48, 10, 60 + r() * 140, 8 + r() * 11, '56,66,34', .6)
    for (let i = 0; i < 800; i++)
      dab(128 + (r() - .5) * 120 * r(), 12 + r() ** 2 * 140, 1 + r() * 4, i % 3 ? '62,74,36' : '30,38,20', .55)
  } else {
    for (let i = 0; i < 8; i++) trickle(70 + r() * 116, 8 + r() * 10, 30 + r() ** 2 * 190, 6 + r() * 12, '112,58,22', .75)
    for (let i = 0; i < 90; i++) dab(128 + (r() - .5) * 140, 16 + r() * 22, 5 + r() * 11, '96,48,20', .3)
  }
}

// A decal facing along x (`out` is 1 or -1), its top centre at `at`. Give overlapping marks different depths.
export function waterMark(parent: T.Object3D, kind: Mark, [x, y, z]: [number, number, number], width: number,
  height: number, out: 1 | -1) {
  let material = marks.get(kind)
  if (!material) {
    const seed = { wet: 61, lime: 67, moss: 71, rust: 73 }[kind]
    const map = canvasMap(256, 256, c => drawMark(kind, c, random(seed)))
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    material = new T.MeshStandardMaterial({
      map, transparent: true, depthWrite: false, roughness: kind === 'wet' ? .28 : .9,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    })
    marks.set(kind, material)
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), material)
  mesh.position.set(x, y - height / 2, z)
  mesh.rotation.y = out * Math.PI / 2
  mesh.userData.excludeFromBake = true
  parent.add(mesh)
  return mesh
}

// Tint each corner of the meshes that use a vertex coloured finish: pale dust lies on what faces up, and grime
// gathers underneath. Call once the parts are placed.
export function settleDust(root: T.Object3D) {
  root.updateMatrixWorld(true)
  const normal = new T.Vector3(), turn = new T.Matrix3()
  root.traverse(part => {
    const mesh = part as T.Mesh
    if (!mesh.isMesh || !(mesh.material as T.Material).vertexColors) return
    // A part handed over without normals gets them here; one with no points at all has nothing to tint.
    if (!mesh.geometry.attributes.position) return
    if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals()
    const n = mesh.geometry.attributes.normal, colours = new Float32Array(n.count * 3)
    turn.getNormalMatrix(mesh.matrixWorld)
    for (let i = 0; i < n.count; i++) {
      const up = normal.fromBufferAttribute(n, i).applyMatrix3(turn).normalize().y
      const dust = T.MathUtils.smoothstep(up, .15, .95), under = T.MathUtils.smoothstep(-up, .1, .9)
      // Linear light: the dust is greyer and paler than the paint, the underside darker and browner.
      colours.set([1 + dust * 1.15 - under * .38, 1 + dust * 1.1 - under * .44, 1 + dust * .95 - under * .5], i * 3)
    }
    mesh.geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
  })
}
