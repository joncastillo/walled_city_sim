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
    c.fillStyle = '#1b1c1b'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? `rgba(120,116,104,${.1 + r() * .3})` : `rgba(96,70,40,${.15 + r() * .35})`
      c.fillRect(r() * 512, r() * 64, 2 + r() * r() * 40, .6 + r() * 2.4)
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(190,184,164,${r() * .4})`; c.fillRect(r() * 512, r() * 64, 1, 1) }
  })
  map.repeat.set(3, 1)
  return new T.MeshStandardMaterial({ map, roughness: .34, metalness: .12, envMap: lampSmears(), envMapIntensity: .35 })
}

export function slackHose(points: number[][], radius: number, material: T.Material) {
  const g = new T.Group()
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const round = lightGraphics ? 8 : 14
  g.add(new T.Mesh(new T.TubeGeometry(curve, 72, radius, round), material))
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
