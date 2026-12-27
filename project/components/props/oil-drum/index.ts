import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod } from '../../../../engine/objects'

// A scrap 200 litre style drum in metres, standing on y = 0: rolled chimes, two rolling hoops, bungs, dents,
// flaked paint and rust. The default is the small drum size seen in lane junk.
function skin(paint: string, seed: number) {
  const r = random(seed)
  const relief = canvasMap(512, 256, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 256) }, true)
  const bumps = (relief.image as HTMLCanvasElement).getContext('2d')!
  const map = canvasMap(512, 256, c => {
    c.fillStyle = paint; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 220; i++) {
      const x = r() * 512, y = r() * 256, R = 4 + r() * r() * 46, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(12,14,18,.28)' : 'rgba(196,200,196,.17)'); g.addColorStop(1, 'rgba(60,60,60,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Rust blooms in flaking patches, thickest along the chimes and hoops, and bleeds downward.
    const sx = c.canvas.width / 512, sy = c.canvas.height / 256
    bumps.save(); bumps.scale(sx, sy)
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, edge = r() < .7, y = edge ? [4, 82, 174, 250][Math.floor(r() * 4)] + (r() - .5) * 16 : r() * 256
      for (let k = 0; k < 14; k++) {
        const px = x + (r() - .5) * 26, py = y + (r() - .5) * 18, s = 1 + r() * r() * 7
        c.fillStyle = ['#5c2c15', '#713a1a', '#3a1c10', '#83501f'][k % 4]
        c.beginPath(); c.arc(px, py, s, 0, 7); c.fill()
        bumps.fillStyle = k % 2 ? '#5a5a5a' : '#b0b0b0'; bumps.beginPath(); bumps.arc(px, py, s, 0, 7); bumps.fill()
      }
      const run = c.createLinearGradient(0, y, 0, y + 60)
      run.addColorStop(0, 'rgba(120,60,24,.5)'); run.addColorStop(1, 'rgba(120,60,24,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 4, 20 + r() * 40)
    }
    bumps.restore()
    // The last owner's stencil, mostly scraped away.
    c.fillStyle = 'rgba(214,208,186,.62)'; c.font = 'bold 34px Arial'; c.textAlign = 'center'
    c.fillText('\u706b\u6cb9  200L', 160, 136)
    for (let i = 0; i < 300; i++) { c.fillStyle = paint; c.fillRect(90 + r() * 150, 100 + r() * 46, 1 + r() * 6, 1 + r() * 2) }
  })
  relief.needsUpdate = true
  relief.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 2, roughness: .56, metalness: .35, side: T.DoubleSide })
}

export function oilDrum({ radius = .22, height = .62, paint = '#34465a', seed = 7 } = {}) {
  const g = new T.Group(), r = random(seed + 1), material = skin(paint, seed), h = height, R = radius
  const profile: [number, number][] = [[R - .012, .012], [R + .004, 0], [R + .008, .008], [R, .02]]
  for (const at of [.33, .67]) profile.push([R, h * at - .022], [R + .008, h * at - .01], [R + .01, h * at], [R + .008, h * at + .01], [R, h * at + .022])
  profile.push([R, h - .02], [R + .008, h - .008], [R + .004, h], [R - .008, h - .003], [R - .012, h - .022])
  const shell = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48)
  // Knocks: push a few broad dents into the wall.
  const dents = Array.from({ length: 4 }, () => ({ a: r() * 6.28, y: h * (.12 + r() * .76), deep: .008 + r() * .016 }))
  const at = shell.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(x, z), rr = Math.hypot(x, z)
    let k = 0
    for (const d of dents) k += d.deep * Math.exp(-((Math.atan2(Math.sin(a - d.a), Math.cos(a - d.a)) * R) ** 2 + (y - d.y) ** 2) / .0036)
    at.setXYZ(i, x * (1 - k / rr), y, z * (1 - k / rr))
  }
  // Lay the picture by height, not by profile point, so the stencil and rust keep their shape on any drum.
  const uv = shell.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i) / h)
  shell.computeVertexNormals()
  g.add(new T.Mesh(shell, material))
  for (const [y, turn] of [[h - .022, -Math.PI / 2], [.012, Math.PI / 2]]) {
    const lid = new T.Mesh(new T.CircleGeometry(R - .012, 48).rotateX(turn), material)
    lid.position.y = y
    g.add(lid)
  }
  const cap = new T.MeshStandardMaterial({ color: '#6d6558', roughness: .5, metalness: .7 })
  for (const [x, z, s] of [[R * .55, R * .2, .032], [-R * .5, -R * .3, .018]]) {
    rod(g, [x, h - .022, z], [x, h - .014, z], s, cap, 20)
    rod(g, [x, h - .014, z], [x, h - .006, z], s * .68, cap, 6)
  }
  return g
}
