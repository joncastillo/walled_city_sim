import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Glazed pots with a rolled rim, soil and what grows in them. Cage units. squash stretches depth so the pots
// stay round where a location presses the cage flat. Parts are named 'pots'.
export function pots(o: T.Object3D, list: [x: number, y: number, z: number, radius: number, height: number, glaze: string][], squash = 1, seed = 70) {
  const r = random(seed)
  const soil = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    c.fillStyle = '#3d2c1e'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 900; i++) { c.fillStyle = ['#1f150d', '#6a5038', '#8a7a62'][i % 3]; c.fillRect(r() * 128, r() * 128, 1 + r() * 5, 1 + r() * 4) }
  }) })
  const glazes = new Map<string, T.Material>()
  const glaze = (tone: string) => glazes.get(tone) ?? glazes.set(tone, new T.MeshStandardMaterial({ roughness: .38, side: T.DoubleSide, map: canvasMap(256, 128, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(60,42,24,.22)' : 'rgba(255,250,235,.2)'; c.fillRect(r() * 256, r() * 128, 1 + r() * 4, 2 + r() * r() * 40) }
    const foot = c.createLinearGradient(0, 80, 0, 128)
    foot.addColorStop(0, 'rgba(70,48,28,0)'); foot.addColorStop(1, 'rgba(70,48,28,.7)')
    c.fillStyle = foot; c.fillRect(0, 80, 256, 48)
  }) })).get(tone)!
  const leaf = ['#43602c', '#5c7536', '#7a6a32'].map(color => new T.MeshStandardMaterial({ color, roughness: .8, side: T.DoubleSide }))
  const blade = new T.Shape()
  blade.moveTo(0, 0); blade.quadraticCurveTo(.05, .045, 0, .15); blade.quadraticCurveTo(-.05, .045, 0, 0)
  const leafShape = new T.ShapeGeometry(blade, 5)
  list.forEach(([x, y, z, radius, height, tone], i) => {
    const g = new T.Group()
    const add = (mesh: T.Mesh) => { mesh.name = 'pots'; o.add(mesh); return mesh }
    const wall = add(new T.Mesh(new T.LatheGeometry([[0, 0], [.68, 0], [.72, .05], [.94, .86], [1.1, .9], [1.11, 1], [.96, 1.02], [.88, .86]]
      .map(([u, v]) => new T.Vector2(u * radius, v * height)), 24), glaze(tone)))
    wall.position.set(x, y, z); wall.scale.z = squash
    const earth = add(new T.Mesh(new T.CircleGeometry(radius * .9, 20).rotateX(-Math.PI / 2), soil))
    earth.position.set(x, y + height * .85, z); earth.scale.z = squash
    // Every third pot holds only dry stalks.
    for (let n = 0; n < (i % 3 === 1 ? 9 : 34); n++) {
      const a = r() * 6.3, lean = r() * radius * 1.3, rise = height * (.15 + r() * .75)
      const from: [number, number, number] = [x + Math.cos(a) * radius * .25, y + height * .85, z + Math.sin(a) * radius * .25 * squash]
      const to: [number, number, number] = [x + Math.cos(a) * lean, y + height * .85 + rise, z + Math.sin(a) * lean * squash]
      const stalk = rod(g, from, to, .0045, '#5a4a2c', 4)
      stalk.name = 'pots'; o.add(stalk)
      if (i % 3 === 1) continue
      const m = add(new T.Mesh(leafShape, leaf[(i + n % 2) % 3]))
      m.position.set(...to)
      m.rotation.set(r() * 1.6 - .5, a, r() * 2 - 1)
      m.scale.setScalar(.5 + r() * .7)
    }
  })
}
