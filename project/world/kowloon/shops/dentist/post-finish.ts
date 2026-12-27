import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

// The washing post: rendered concrete that was once painted green. The paint survives in flakes, soap and lime have
// run down from the taps and the foot never dries.
function render() {
  return canvasMap(1024, 1024, c => {
    const r = random(7331)
    c.fillStyle = '#777263'; c.fillRect(0, 0, 1024, 1024)
    const blot = (x: number, y: number, size: number, tone: string, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, `rgba(${tone},${alpha})`); s.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 160; i++) blot(r() * 1024, r() * 1024, 20 + r() ** 2 * 130, i % 2 ? '54,48,36' : '196,190,170', .2 + r() * .2)
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(40,36,28,.35)' : 'rgba(216,210,190,.3)'; c.fillRect(r() * 1024, r() * 1024, 2, 2) }
    // Flakes of the old paint, each with a pale lifted edge.
    for (let i = 0; i < 120; i++) {
      const x = r() * 1024, y = 120 + r() * 640, size = 8 + r() ** 2 * 75
      const points = Array.from({ length: 29 }, (_, k) => {
        const a = k / 29 * Math.PI * 2, d = size * (.65 + r() * .55)
        return [x + Math.cos(a) * d, y + Math.sin(a) * d * .8] as const
      })
      for (const [shift, colour] of [[2.5, '#aaa590'], [0, r() < .7 ? '#4c6252' : '#3d5243']] as const) {
        c.fillStyle = colour; c.beginPath()
        points.forEach(([px, py], k) => c[k ? 'lineTo' : 'moveTo'](px + shift, py + shift))
        c.fill()
      }
    }
    for (let i = 0; i < 120; i++) blot(r() * 1024, r() * 1024, 10 + r() ** 2 * 90, '46,40,28', .15 + r() * .25)
    // Lime and soap run white, iron runs brown.
    for (let i = 0; i < 70; i++) {
      const x = r() * 1024, y = 40 + r() * 420, long = 80 + r() * 420, run = c.createLinearGradient(0, y, 0, y + long)
      const tone = i % 3 ? '214,210,192' : '118,62,24'
      run.addColorStop(0, `rgba(${tone},${.3 + r() * .4})`); run.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = run; c.fillRect(x, y, 3 + r() * 12, long)
    }
    const wet = c.createLinearGradient(0, 760, 0, 1024)
    wet.addColorStop(0, 'rgba(24,26,16,0)'); wet.addColorStop(1, 'rgba(24,26,16,.85)')
    c.fillStyle = wet; c.fillRect(0, 760, 1024, 264)
    for (let i = 0; i < 90; i++) blot(r() * 1024, 1024 - r() ** 2 * 200, 6 + r() * 34, '40,58,22', .6)
    c.strokeStyle = 'rgba(34,28,18,.7)'
    for (let i = 0; i < 7; i++) {
      let x = r() * 1024, y = r() * 700
      c.lineWidth = 1 + r() * 2.5; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) { x += (r() - .5) * 44; y += 14 + r() * 30; c.lineTo(x, y) }
      c.stroke()
    }
  })
}

let finish: T.MeshStandardMaterial | undefined
// Swap the model's post finish for the render, mapped from each face at true size: one sheet round, one sheet high.
export function dressPost(mesh: T.Mesh) {
  if (!finish) {
    const map = render()
    finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.2, roughness: .8 })
  }
  mesh.updateWorldMatrix(true, false)
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
  const at = geometry.attributes.position, uv = new Float32Array(at.count * 2)
  const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()], normal = new T.Vector3()
  const bounds = new T.Box3().setFromBufferAttribute(at as T.BufferAttribute).applyMatrix4(mesh.matrixWorld)
  for (let i = 0; i < at.count; i += 3) {
    corner.forEach((p, k) => p.fromBufferAttribute(at, i + k).applyMatrix4(mesh.matrixWorld))
    new T.Triangle(...corner as [T.Vector3, T.Vector3, T.Vector3]).getNormal(normal)
    const alongZ = Math.abs(normal.x) > Math.abs(normal.z)
    corner.forEach((p, k) => {
      uv[(i + k) * 2] = (alongZ ? p.z : p.x) / 1.3 + (alongZ ? .5 : 0)
      uv[(i + k) * 2 + 1] = (p.y - bounds.min.y) / (bounds.max.y - bounds.min.y)
    })
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  mesh.geometry = geometry
  mesh.material = finish
}
