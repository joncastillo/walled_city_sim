import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Dried road spray along both lower flanks, thickest behind each wheel. The wheels stay clear.
export function roadFilm(model: T.Object3D, size: { length: number, side: number, low: number, high: number, wheels: number[], wheel: number }, seed: number) {
  const { length, side, low, high, wheels, wheel } = size
  const W = 1024, H = 96, r = random(seed)
  const map = canvasMap(W, H, c => {
    const fall = c.createLinearGradient(0, 0, 0, H)
    fall.addColorStop(0, '#6a5a4200')
    fall.addColorStop(1, '#6a5a42a8')
    c.fillStyle = fall
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 1500; i++) {
      const behind = i % 3 ? r() * W : ((wheels[i % wheels.length] - wheel - r() * .5) / length + .5) * W
      c.fillStyle = r() < .75 ? '#5c4a3070' : '#b4a48660'
      c.beginPath()
      c.ellipse(behind, H - r() * r() * H, .7 + r() * 2.6, .7 + r() * 1.8, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (const x of wheels) {
      c.beginPath()
      c.ellipse((x / length + .5) * W, H, wheel / length * W, wheel / (high - low) * H, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  const finish = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  for (const s of [-1, 1]) {
    const film = new T.Mesh(new T.PlaneGeometry(length, high - low), finish)
    film.position.set(0, (low + high) / 2, side * s)
    // The far flank is turned round, so its picture is mirrored to keep the wheels in place.
    if (s < 0) { film.rotation.y = Math.PI; film.scale.x = -1; finish.side = T.DoubleSide }
    model.add(film)
  }
}
