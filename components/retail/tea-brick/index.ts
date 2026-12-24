import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// Pressed tea as a provisions shop keeps it: .15 x .04 x .1 bricks in folded paper, one unwrapped to show the
// leaf, and small upright paper parcels of fragrant tea. All stand on y = 0 with their faces toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let print: T.Material | undefined, paper: T.Material | undefined, leaf: T.Material | undefined

function materials() {
  print ??= new T.MeshLambertMaterial({ map: bakedMap(maps, 'tea-wrappers', true) })
  paper ??= new T.MeshStandardMaterial({ color: '#b99d64', roughness: .86 })
  if (!leaf) {
    // Whole and broken leaf pressed flat into one another.
    const map = canvasMap(256, 192, c => {
      const r = random(515)
      c.fillStyle = '#1e140b'
      c.fillRect(0, 0, 256, 192)
      for (let i = 0; i < 1500; i++) {
        c.fillStyle = ['#3c2814', '#52391a', '#2c2410', '#6a4a22', '#241a0c'][i % 5]
        c.beginPath(); c.ellipse(r() * 256, r() * 192, 3 + r() * 11, 1 + r() * 3, r() * 3.2, 0, 7); c.fill()
      }
    })
    leaf = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: .7 })
  }
}

// One panel of the picture sheet, as [left, foot, right, top] in texture space.
function panel(w: number, h: number, [u0, v0, u1, v1]: number[]) {
  const sheet = new T.PlaneGeometry(w, h), uv = sheet.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return sheet
}
const FACE = [0, 172 / 512, 1, 1], PARCEL = [0, 0, .5, 172 / 512], END = [.5, 0, 1, 172 / 512]

function mesh(g: T.Group, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const made = new T.Mesh(geometry, material)
  made.position.set(x, y, z)
  g.add(made)
  return made
}

export function teaBrick() {
  materials()
  const g = new T.Group()
  mesh(g, new RoundedBoxGeometry(.15, .04, .1, 2, .005), paper!, 0, .02, 0)
  mesh(g, panel(.142, .092, FACE), print!, 0, .0402, 0).rotation.x = -Math.PI / 2
  mesh(g, panel(.14, .03, FACE), print!, 0, .02, .0503)
  for (const s of [-1, 1]) mesh(g, panel(.09, .032, END), print!, s * .0753, .02, 0).rotation.y = s * Math.PI / 2
  return g
}

// The sampling brick: paper opened flat under it, a corner broken off and crumbs left lying.
export function openTeaBrick(seed = 3) {
  materials()
  const g = new T.Group(), r = random(seed)
  const spread = new T.PlaneGeometry(.19, .135, 8, 6), at = spread.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i) / .095, y = at.getY(i) / .0675
    at.setZ(i, Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - .7) * (.03 + .012 * Math.sin(x * 9 + y * 7)))
  }
  spread.computeVertexNormals()
  const sheet = mesh(g, spread, new T.MeshStandardMaterial({ color: '#bfa46c', roughness: .85, side: T.DoubleSide }), 0, .0012, 0)
  sheet.rotation.x = -Math.PI / 2
  mesh(g, new RoundedBoxGeometry(.108, .032, .088, 2, .006), leaf!, -.014, .018, 0)
  mesh(g, new RoundedBoxGeometry(.03, .03, .05, 1, .004), leaf!, .056, .017, -.016).rotation.y = .5
  for (let i = 0; i < 46; i++) {
    const crumb = mesh(g, new T.BoxGeometry(.004 + r() * .007, .002, .002 + r() * .003), leaf!, .02 + r() * .06, .0028, -.01 + r() * .058)
    crumb.rotation.y = r() * 3
  }
  return g
}

// A paper parcel of fragrant tea, twisted shut at the top.
export function teaParcel() {
  materials()
  const g = new T.Group()
  mesh(g, new RoundedBoxGeometry(.062, .085, .038, 2, .008), paper!, 0, .0425, 0)
  mesh(g, panel(.052, .05, PARCEL), print!, 0, .042, .0193)
  mesh(g, new RoundedBoxGeometry(.056, .016, .008, 1, .003), paper!, 0, .09, 0).rotation.x = .18
  return g
}
