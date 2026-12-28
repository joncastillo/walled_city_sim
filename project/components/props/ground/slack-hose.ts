import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears } from './index'

// A length of rubber water hose lying slack on a floor, both ends cut and finished with a brass tail and its
// worm-drive clip.

// Black rubber gone grey where it has dragged, spattered with lime and silt. The map runs along the hose.
export function hoseRubber(seed: number) {
  const map = canvasMap(512, 64, c => {
    const r = random(seed)
    c.fillStyle = '#2b2c29'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? `rgba(120,116,104,${.1 + r() * .3})` : `rgba(96,70,40,${.15 + r() * .35})`
      c.fillRect(r() * 512, r() * 64, 2 + r() * r() * 40, .6 + r() * 2.4)
    }
    // Silt dried along the side it lies on, and the moulded line down its back.
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(132,112,78,${.05 + r() * .14})`; c.beginPath(); c.ellipse(r() * 512, 44 + r() * 14, 2 + r() * 16, 1 + r() * 3, 0, 0, 7); c.fill() }
    c.fillStyle = 'rgba(150,148,132,.3)'; c.fillRect(0, 14, 512, 1.5)
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(190,184,164,${r() * .4})`; c.fillRect(r() * 512, r() * 64, 1, 1) }
  })
  map.repeat.set(3, 1)
  return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .08, envMap: lampSmears(), envMapIntensity: .35 })
}

export function slackHose(points: number[][], radius: number, material: T.Material) {
  const g = new T.Group()
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const round = lightGraphics ? 8 : 14
  // Used hose is never a true tube: it flattens and kinks a little along its length.
  const skin = new T.TubeGeometry(curve, 72, radius, round), p = skin.attributes.position
  for (let i = 0; i <= 72; i++) {
    const middle = curve.getPointAt(i / 72), squash = Math.max(0, Math.sin(i * .43 + points[0][0] * 9) * Math.sin(i * .17 + 1) - .35) * .3
    const free = Math.min(1, Math.min(i, 72 - i) / 8)
    for (let j = 0; j <= round; j++) {
      const k = i * (round + 1) + j
      p.setXYZ(i * (round + 1) + j, middle.x + (p.getX(k) - middle.x) * (1 + squash * free * .5), middle.y + (p.getY(k) - middle.y) * (1 - squash * free), middle.z + (p.getZ(k) - middle.z) * (1 + squash * free * .5))
    }
  }
  skin.computeVertexNormals()
  const tube = new T.Mesh(skin, material)
  tube.castShadow = tube.receiveShadow = true
  g.add(tube)
  const brass = new T.MeshStandardMaterial({ color: '#8a6e36', roughness: .32, metalness: .85, envMap: lampSmears(), envMapIntensity: .6 })
  const steel = new T.MeshStandardMaterial({ color: '#8b8d88', roughness: .35, metalness: .8, envMap: lampSmears(), envMapIntensity: .6 })
  const long = curve.getLength(), along = new T.Vector3(0, 1, 0)
  for (const end of [0, 1]) {
    const tip = curve.getPointAt(end), out = curve.getTangentAt(end).multiplyScalar(end ? 1 : -1)
    // Each part is turned about the hose's line and set at `from` past the cut end.
    const fit = (geo: T.BufferGeometry, metal: T.Material, at: T.Vector3, heading: T.Vector3) => {
      const m = new T.Mesh(geo, metal)
      m.position.copy(at)
      m.quaternion.setFromUnitVectors(along, heading)
      g.add(m)
    }
    const past = (from: number) => tip.clone().addScaledVector(out, from)
    // A tail no fatter than the hose, so that it does not sink where the hose rests.
    fit(new T.CylinderGeometry(radius * .72, radius * .72, .022, round), brass, past(.011), out)
    fit(new T.CylinderGeometry(radius * .95, radius * .95, .006, 6), brass, past(.011), out)
    fit(new T.RingGeometry(radius * .72, radius, round).rotateX(-Math.PI / 2), material, tip, out)
    fit(new T.CircleGeometry(radius * .72, round).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#030302' }), past(.0222), out)
    const u = end ? 1 - .014 / long : .014 / long
    fit(new T.CylinderGeometry(radius * 1.05, radius * 1.05, .009, round, 1, true), steel, curve.getPointAt(u), curve.getTangentAt(u))
  }
  return g
}
