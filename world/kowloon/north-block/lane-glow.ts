import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// Weak lamps among the services, with a soft glare and faked shafts of light (P22, P23, U07).
const soft = () => canvasMap(64, 64, c => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, 64, 64)
})

// power and reach are those of a three.js point light, reach in metres. glare is the width of its halo in metres.
export function lamp(decals: T.Mesh[], p: T.Vector3, color: string, power: number, reach: number, glare = 0) {
  const light = new T.PointLight(color, power, reach, 1.6)
  light.position.copy(p)
  decals.push(light as unknown as T.Mesh)
  if (!glare) return
  const halo = new T.Sprite(new T.SpriteMaterial({ map: soft(), color, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  halo.position.copy(p)
  halo.scale.setScalar(glare)
  decals.push(halo as unknown as T.Mesh)
}

// A faint beam from one point to another: two crossed cards that fade to their edges.
export function shaft(decals: T.Mesh[], from: T.Vector3, to: T.Vector3, width: number, color: string) {
  const map = canvasMap(64, 128, c => {
    for (let x = 0; x < 64; x++) {
      const g = c.createLinearGradient(0, 0, 0, 128), a = Math.sin(x / 63 * Math.PI) ** 2
      g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(x, 0, 1, 128)
    }
  })
  const along = from.clone().sub(to), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
  const material = new T.MeshBasicMaterial({ map, color, transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })
  for (const yaw of [0, Math.PI / 2]) {
    const card = new T.Mesh(new T.PlaneGeometry(width, along.length()).rotateY(yaw), material)
    card.quaternion.copy(turn)
    card.position.copy(from).add(to).multiplyScalar(.5)
    decals.push(card)
  }
}
