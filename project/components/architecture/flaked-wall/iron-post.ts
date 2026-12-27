import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The riveted iron strap post at the right of the bay: old grey paint blistered to rust, and a rust run below every
// rivet. It is 8 cm wide, 1.44 m tall and 32 mm deep, centred on (x, 0) with its back on the wall.
export function ironPost(o: T.Object3D, x: number, seed: number) {
  const r = random(seed), W = 128, H = 2048, wide = .08, tall = 1.44
  const rivets = Array.from({ length: 11 }, (_, i) => [(r() - .5) * .006, -.55 + i * .085, .006 + r() * .002])
  const map = canvasMap(W, H, c => {
    c.fillStyle = '#65665e'; c.fillRect(0, 0, W, H)
    const blot = (x: number, y: number, R: number, fill: string) => {
      c.fillStyle = fill; c.beginPath()
      for (let k = 0; k < 14; k++) { const d = R * (.55 + r() * .7); c.lineTo(x + Math.cos(k * .449) * d, y + Math.sin(k * .449) * d * 1.3) }
      c.fill()
    }
    for (let i = 0; i < 260; i++) blot(r() * W, r() * H, 4 + r() * r() * 30, ['rgba(34,36,32,.2)', 'rgba(150,148,132,.14)', 'rgba(96,62,36,.18)'][i % 3])
    // Blisters broken open: a pale paint lip, then scale.
    for (let i = 0; i < 80; i++) {
      const x = r() < .6 ? (r() < .5 ? r() * 18 : W - r() * 18) : r() * W, y = H * (i % 2 ? r() : 1 - r() * r() * .4), R = 3 + r() * r() * 20
      blot(x, y - 2, R * 1.15, 'rgba(160,156,138,.7)'); blot(x, y, R, '#4d2f1f'); blot(x, y, R * .55, '#6e4326')
    }
    for (const [dx, y, size] of rivets) {
      const px = W * (.5 + dx / wide), py = H * (.5 - y / tall), long = 30 + r() * r() * 110
      const run = c.createLinearGradient(0, py, 0, py + long)
      run.addColorStop(0, 'rgba(112,60,26,.7)'); run.addColorStop(1, 'rgba(112,60,26,0)')
      c.fillStyle = run; c.fillRect(px - 4 - r() * 5, py, 8 + r() * 9, long)
      blot(px, py, size / wide * W * 1.5, 'rgba(70,36,18,.8)')
    }
    for (let i = 0; i < 4200; i++) { c.fillStyle = i % 3 ? 'rgba(24,18,12,.3)' : 'rgba(186,178,156,.24)'; c.fillRect(r() * W, r() * H, 1 + r() * 2.4, 1 + r() * 2.4) }
  })
  const paint = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.8, roughness: .6, metalness: .3, userData: { weathered: true } })
  const post = new T.Mesh(new RoundedBoxGeometry(wide, tall, .032, 2, .004), paint)
  post.position.set(x, 0, .016)
  o.add(post)
  const head = new T.MeshStandardMaterial({ color: '#6a4630', roughness: .62, metalness: .45 })
  for (const [dx, y, size] of rivets) {
    const washer = new T.Mesh(new T.CylinderGeometry(size * 1.35, size * 1.45, .003, 16), head)
    washer.rotation.x = Math.PI / 2; washer.position.set(x + dx, y, .0328)
    const dome = new T.Mesh(new T.SphereGeometry(size, 12, 8), head)
    dome.position.set(x + dx, y, .0336); dome.scale.z = .55
    o.add(washer, dome)
  }
}
