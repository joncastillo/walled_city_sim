import { shadeLift } from '../../../../components/architecture/self-light'
import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

// Water from a broken waste stub: damp halo, runs, a lime tide line and green growth at the foot.
function runs() {
  return canvasMap(256, 1024, c => {
    const r = random(733)
    const blot = (x: number, y: number, s: number, tone: string, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(' + tone + ',' + a + ')')
      g.addColorStop(.7, 'rgba(' + tone + ',' + a * .6 + ')')
      g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    // The halo widens as the water creeps down.
    for (let i = 0; i < 260; i++) {
      const y = 40 + r() * 950, spread = 24 + y * .075
      blot(128 + (r() - .5) * spread * 1.5, y, 10 + r() * 30, '18,21,16', .26)
    }
    // Pale salt blooms where the edge dries out, in broken patches, never a line.
    for (let i = 0; i < 46; i++) {
      const y = 90 + r() * 860, side = r() < .5 ? -1 : 1, edge = 26 + y * .066
      const cx = 128 + side * (edge + (r() - .5) * 26)
      for (let k = 0; k < 34; k++) blot(cx + (r() - .5) * 26, y + (r() - .5) * 56, 1 + r() * r() * 7, '178,170,146', .08 + r() * .24)
    }
    for (let k = 0; k < 9; k++) {
      let x = 128 + (r() - .5) * 30
      const end = 420 + r() * 600, wide = 2 + r() * 7
      for (let y = 36 + r() * 60; y < end; y += 3) {
        x = Math.max(70, Math.min(186, x + (r() - .5) * 3.4))
        c.fillStyle = k % 4 === 0 ? 'rgba(92,52,20,.32)' : 'rgba(8,12,11,.3)'
        c.fillRect(x - wide / 2, y, wide * (1 - y / end * .6), 4)
        if (r() < .025) blot(x, y, wide * 1.6, '8,12,11', .5)
      }
    }
    for (let i = 0; i < 420; i++) blot(128 + (r() - .5) * 130, 1024 - r() * r() * 330, 2 + r() * 9, i % 3 ? '38,62,30' : '14,24,14', .55)
    blot(128, 46, 52, '104,54,20', .7)
  })
}

export function seep(scene: T.Scene, side: number, z: number) {
  const x = side * 1.496
  const soaked = runs()
  // The salt blooms and rust hold a little light of their own, or the whole run is lost in the shade.
  const wet = new T.Mesh(new T.PlaneGeometry(.52, 2.55), new T.MeshStandardMaterial({ map: soaked, transparent: true, depthWrite: false,
    roughness: .24, emissive: '#ffffff', emissiveMap: soaked, emissiveIntensity: .22 }))
  wet.position.set(x, 1.29, z)
  wet.rotation.y = -side * Math.PI / 2
  scene.add(tag(wet, 'lane-seep'))
  const iron = aged('#5d4636'), lime = new T.MeshStandardMaterial({ color: '#b6ac90', roughness: .5 })
  tag(rod(scene, [side * 1.5, 2.54, z], [side * 1.4, 2.515, z], .034, iron, 14), 'lane-seep')
  tag(rod(scene, [side * 1.5, 2.54, z], [side * 1.485, 2.536, z], .058, iron, 14), 'lane-seep')
  const r = random(734)
  for (let i = 0; i < 7; i++) {
    const long = .025 + r() * .075
    const nub = new T.Mesh(new T.ConeGeometry(.006 + r() * .008, long, 7), lime)
    nub.rotation.x = Math.PI
    nub.position.set(side * (1.412 + r() * .075), 2.486 - long / 2, z + (r() - .5) * .04)
    scene.add(tag(nub, 'lane-seep'))
    shadeLift(nub, .2)
  }
}
