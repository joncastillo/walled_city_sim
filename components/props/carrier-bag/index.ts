import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// An empty plastic carrier bag dropped flat, in metres: thin creased film, two loop handles and faded red
// printing. About 0.2 by 0.24 and under 4 cm high; the origin is on the ground beneath it.
export function carrierBag(o: T.Object3D, at: [number, number, number], { turn = 0, seed = 83 } = {}) {
  const r = random(seed), g = new T.Group()
  g.position.set(...at)
  g.rotation.y = turn
  o.add(g)
  const creases = canvasMap(256, 256, c => {
    c.fillStyle = '#d9d4cc'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 130; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(92,82,76,.4)'
      c.lineWidth = .7 + r() * 2.4
      let x = r() * 256, y = r() * 256
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 3; k++) { x += (r() - .5) * 46; y += (r() - .5) * 46; c.lineTo(x, y) }
      c.stroke()
    }
    // The shop's print, broken up by the folds.
    c.fillStyle = 'rgba(160,36,30,.85)'; c.textAlign = 'center'
    c.font = 'bold 50px "KaiTi", "Noto Serif CJK TC", serif'; c.fillText('\u8c50\u8a18\u58eb\u591a', 128, 130)
    c.font = 'bold 20px Arial'; c.fillText('FUNG KEE STORE', 128, 160)
  })
  const film = new T.MeshPhysicalMaterial({ map: creases, bumpMap: creases, bumpScale: 2, color: '#e6d9d6', roughness: .2,
    clearcoat: .6, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false })
  const waves = Array.from({ length: 6 }, () => ({ a: r() * 6.3, k: 40 + r() * 90, p: r() * 6.3 }))
  const crumple = (x: number, z: number) => waves.reduce((sum, w) => sum + Math.abs(Math.sin((x * Math.cos(w.a) + z * Math.sin(w.a)) * w.k + w.p)), 0) / waves.length
  // Two skins of film, the upper one puffed where air is trapped.
  for (const [lift, puff] of [[.002, .004], [.006, .026]]) {
    const geometry = new T.PlaneGeometry(.2, .2, 36, 36).rotateX(-Math.PI / 2)
    const at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), u = x / .1, v = z / .1
      const air = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v)
      const pinch = 1 - .22 * Math.max(0, v) * Math.abs(Math.sin(u * 4 + 1))
      at.setXYZ(i, x * pinch + (crumple(z, x) - .6) * .022, lift + air * puff * (.3 + crumple(x, z)) + (crumple(x * 2, z * 2) - .6) * .006,
        z + (crumple(x, z) - .6) * .022)
    }
    geometry.computeVertexNormals()
    g.add(new T.Mesh(geometry, film))
  }
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3([[side * .075, .008, -.095], [side * .09, .012, -.15], [side * .055, .022 + side * .004, -.175],
      [side * .025, .01, -.145], [side * .03, .007, -.098]].map(v => new T.Vector3(...v)))
    const handle = new T.Mesh(new T.TubeGeometry(path, 28, .006, 5), film)
    handle.scale.y = .55
    g.add(handle)
  }
}
