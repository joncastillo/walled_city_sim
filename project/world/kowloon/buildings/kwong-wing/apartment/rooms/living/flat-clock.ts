import * as T from 'three'
import { caseFinish, dialCard, wallShade } from './clock-finish'

// Profiles are in millimetres, measured out from the spindle and forward from the plaster.
function turned(points: number[][], material: T.Material) {
  const section = points.map(([r, z]) => new T.Vector2(r / 1000, z / 1000))
  const geometry = new T.LatheGeometry(section, 128).rotateX(Math.PI / 2)
  return new T.Mesh(geometry, material)
}

function pressed(shape: T.Shape, z: number, depth: number, material: T.Material) {
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  const mesh = new T.Mesh(geometry.scale(.001, .001, .001), material)
  mesh.position.z = z / 1000
  return mesh
}

function hanger(g: T.Group, shell: T.Material, steel: T.Material) {
  const tab = new T.Shape()
  tab.moveTo(-10, 113)
  tab.lineTo(-10, 137)
  tab.absarc(0, 137, 10, Math.PI, 0, true)
  tab.lineTo(10, 113)
  tab.closePath()
  tab.holes.push(new T.Path().absarc(0, 139, 3.4, 0, Math.PI * 2))
  const nail = turned([[1.7, .3], [1.7, 5], [4.6, 5.1], [4.6, 6], [4, 6.5], [0, 6.8]], steel)
  nail.position.y = .1406
  g.add(pressed(tab, .6, 3.3, shell), nail)
}

function hands(g: T.Group, face: T.Mesh, brass: T.Material) {
  const ink = new T.MeshStandardMaterial({ color: '#272421', roughness: .45 })
  const red = new T.MeshStandardMaterial({ color: '#bf301b', roughness: .4 })
  function pointer(length: number, width: number, z: number) {
    const s = new T.Shape()
    s.moveTo(-width, -10)
    s.lineTo(-width, 7)
    s.lineTo(-width * .56, length - 7)
    s.lineTo(0, length)
    s.lineTo(width * .56, length - 7)
    s.lineTo(width, 7)
    s.lineTo(width, -10)
    s.closePath()
    return pressed(s, z, .4, ink)
  }
  const hour = pointer(64, 4.8, 23)
  const minute = pointer(99, 3.6, 25)
  const needle = new T.Shape()
  needle.moveTo(-.55, 107)
  needle.lineTo(.55, 107)
  needle.lineTo(1, -19)
  needle.absarc(0, -24, Math.sqrt(26), Math.atan(5), Math.PI - Math.atan(5), true)
  needle.closePath()
  needle.holes.push(new T.Path().absarc(0, -24, 3.4, 0, Math.PI * 2))
  const second = pressed(needle, 27, .32, red)
  hour.castShadow = minute.castShadow = second.castShadow = true
  g.add(hour, minute, second)
  // Each stamping sits between two separate collars.
  for (const [back, front, radius] of [[20.1, 22.98, 6], [23.42, 24.98, 5], [25.42, 26.98, 4]]) {
    g.add(turned([[0, back], [radius, back], [radius, front], [0, front]], brass))
  }
  g.add(turned([[0, 27.35], [4.8, 27.35], [4.8, 28], [4.4, 28.6], [2, 29], [0, 29]], brass))
  function tick() {
    const now = new Date(Date.now())
    const m = now.getMinutes() + now.getSeconds() / 60
    hour.rotation.z = -(now.getHours() % 12 + m / 60) * Math.PI / 6
    minute.rotation.z = -m * Math.PI / 30
    second.rotation.z = -now.getSeconds() * Math.PI / 30
  }
  tick()
  face.onBeforeRender = tick
}

// Flat 1A, above the washroom door. Origin on the wall, facing +Z.
export function wallClock() {
  const g = new T.Group()
  const shell = caseFinish()
  const dark = new T.MeshStandardMaterial({ color: '#45352e', roughness: .65 })
  const brass = new T.MeshStandardMaterial({ color: '#bc9354', metalness: .55, roughness: .32 })
  hanger(g, shell, dark)
  g.add(wallShade())
  g.add(turned([[0, 4], [124, 4], [127, 6], [128, 10], [128, 12], [126, 13], [126, 19], [0, 19]], dark))
  g.add(turned([
    [126.2, 13], [129, 13], [130, 14], [130.5, 16], [130.2, 29], [129.5, 32],
    [128, 34.5], [126, 36], [123.5, 36.8], [121, 36.8], [119, 36], [117.5, 34],
    [117.3, 31], [117.3, 19.2], [126.2, 19.2], [126.2, 13],
  ], shell))
  g.add(turned([[115.9, 20], [117.2, 20], [117.2, 32], [116.5, 33], [115, 33], [114, 32], [114, 30], [115.9, 20]], brass))
  const face = new T.Mesh(new T.CircleGeometry(.1158, 128), dialCard())
  face.position.z = .02
  face.receiveShadow = true
  g.add(face)
  hands(g, face, brass)
  const glass = new T.MeshStandardMaterial({
    color: '#000000', transparent: true, opacity: .26, blending: T.AdditiveBlending, depthWrite: false, roughness: .225, fog: false,
  })
  const dome = new T.SphereGeometry(.56, 128, 16, 0, Math.PI * 2, 0, Math.asin(.11395 / .56))
  const pane = new T.Mesh(dome.rotateX(Math.PI / 2), glass)
  pane.position.z = .031 - Math.sqrt(.56 ** 2 - .11395 ** 2)
  g.add(pane)
  return g
}
