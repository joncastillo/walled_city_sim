import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Granite kerb stones, 0.64 m long and 0.15 m wide with rounded arrises, and the dirt that gathers in
// the gutter beside them. The run lies along +X from `from` to `to`; `road` is +1 or -1 toward the carriageway.
let stone: T.Material[] | undefined, silt: T.Material | undefined

function granite() {
  return stone ??= ['#a9a595', '#989484', '#b3ad9b'].map((base, n) => {
    const r = random(71 + n)
    const map = canvasMap(512, 128, c => {
      c.fillStyle = base
      c.fillRect(0, 0, 512, 128)
      // Feldspar, quartz and mica flecks, then tyre scuffs and old spills.
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = ['#3d3a3388', '#e6e1d288', '#77706088', '#a5826c66'][Math.floor(r() * 4)]
        c.fillRect(r() * 512, r() * 128, 1 + r() * 2.5, 1 + r() * 2)
      }
      for (let i = 0; i < 26; i++) {
        c.fillStyle = 'rgba(32,27,20,' + r() * .3 + ')'
        c.beginPath()
        c.ellipse(r() * 512, r() * 128, 4 + r() * 46, 2 + r() * 9, (r() - .5) * .5, 0, 6.3)
        c.fill()
      }
    })
    return new T.MeshStandardMaterial({ map, roughness: .86 })
  })
}

export function kerb(from: number, to: number, z: number, road: number) {
  const g = new T.Group(), r = random(Math.round(Math.abs(z) * 100) + 5), stones = granite()
  for (let x = from; x < to; x += .64) {
    const geometry = new RoundedBoxGeometry(.628 - r() * .006, .044, .15, 2, .008)
    const at = geometry.attributes.position, uv = geometry.attributes.uv, shift = r()
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / .64 + shift, (at.getZ(i) + at.getY(i)) / .17 + .5)
    const block = new T.Mesh(geometry, stones[Math.floor(r() * 3)])
    // Stones have settled a few millimetres and turned a touch over the years.
    block.position.set(x, .001 + r() * .006, z + (r() - .5) * .006)
    block.rotation.set((r() - .5) * .03, (r() - .5) * .012, (r() - .5) * .008)
    g.add(block)
  }
  silt ??= (() => {
    const s = random(19)
    const map = canvasMap(512, 64, c => {
      c.clearRect(0, 0, 512, 64)
      const damp = c.createLinearGradient(0, 0, 0, 64)
      damp.addColorStop(0, '#1c1710d8')
      damp.addColorStop(.35, '#2a231880')
      damp.addColorStop(1, '#2a231800')
      c.fillStyle = damp
      c.fillRect(0, 0, 512, 64)
      for (let i = 0; i < 4200; i++) {
        const y = s() ** 2.2 * 60
        c.fillStyle = ['#1e1a12', '#40341f', '#5b4a2c', '#2a2b22', '#837657'][Math.floor(s() * 5)]
        c.globalAlpha = .25 + s() * .6 * (1 - y / 64)
        c.fillRect(s() * 512, y, 1 + s() * 6, 1 + s() * 3)
      }
    })
    map.wrapS = T.RepeatWrapping
    return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  })()
  const long = to - from
  const strip = new T.PlaneGeometry(long, .2)
  const uv = strip.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long / 1.6)
  strip.rotateX(-Math.PI / 2)
  // The thick end of the picture lies against the stone.
  if (road < 0) strip.rotateY(Math.PI)
  const gutter = new T.Mesh(strip, silt)
  gutter.position.set((from + to) / 2, .0025, z + road * .17)
  g.add(gutter)
  return g
}
