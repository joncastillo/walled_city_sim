import * as T from 'three'
import { candle } from '../../../../components/household/candle'
import { sparks } from '../../../../components/electrical/sparks'
import { nameTag } from '../../../../components/signs/name-tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag as narrated } from '../../../../engine/tag'

// Story: Uncle Keung's meter, on the wall beside the lane sink, has failed, so he trades by candlelight.
const meter = { x: 1.25, y: 1.75, z: 4.38 }
const stands: [number, number, number, number][] = [[3.235, .888, 1.375, .12], [3.83, .888, 1.265, .075], [.925, .85, 1.54, .1]]

export function powerCut(scene: T.Scene) {
  const candles = stands.map(([x, y, z, height], i) => {
    const one = candle(height, i + 1, [.82, .56, .38][i])
    one.model.position.set(x, y, z)
    scene.add(narrated(one.model, 'candle'))
    return one
  })
  const fault = sparks()
  fault.model.position.set(meter.x, meter.y, meter.z)
  fault.model.rotation.y = -Math.PI / 2
  const scorch = new T.Mesh(new T.PlaneGeometry(.42, .5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 128, c => {
    const soot = c.createRadialGradient(64, 74, 3, 64, 60, 62)
    soot.addColorStop(0, '#050403f0')
    soot.addColorStop(.4, '#0a070599')
    soot.addColorStop(1, '#0a070500')
    c.fillStyle = soot
    c.fillRect(0, 0, 128, 128)
  }) }))
  scorch.position.set(.02, .1, -.012)
  fault.model.add(scorch)
  // The failed wires have sprung clear of the meter: charred sleeves with the bare copper showing at the ends.
  const sleeve = new T.MeshStandardMaterial({ color: '#141110', roughness: .8 }), copper = new T.MeshStandardMaterial({ color: '#b9703a', metalness: .8, roughness: .35 })
  for (const [i, bend] of [[0, [[-.02, -.01, -.02], [-.035, .01, .03], [-.012, .004, .045]]], [1, [[.035, -.035, -.02], [.06, -.06, .025], [.038, -.085, .035]]]] as const) {
    const path = new T.CatmullRomCurve3(bend.map(v => new T.Vector3(...v)))
    fault.model.add(new T.Mesh(new T.TubeGeometry(path, 14, .0062, 7), sleeve))
    const end = path.getPoint(1), along = path.getTangent(1)
    for (let k = 0; k < 4; k++) {
      const strand = new T.Vector3((k % 2 ? 1 : -1) * .35, (k < 2 ? 1 : -1) * .35, 0).add(along).normalize()
      const wire = new T.Mesh(new T.CylinderGeometry(.0009, .0009, .022, 4), copper)
      wire.position.copy(end).addScaledVector(strand, .01)
      wire.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), strand)
      wire.name = 'strand-' + i
      fault.model.add(wire)
    }
  }
  // An ember still glows in each burnt end, and beads of melted metal have run down below the fault.
  const ember = new T.MeshBasicMaterial({ color: '#ff6a1a' }), bead = new T.MeshStandardMaterial({ color: '#8a8478', metalness: .9, roughness: .3 })
  for (const at of [[-.012, .004, .048], [.038, -.085, .038]] as const) {
    const glow = new T.Mesh(new T.SphereGeometry(.0042, 8, 6), ember)
    glow.position.set(at[0], at[1], at[2])
    fault.model.add(glow)
  }
  for (const [x, y, size] of [[.012, -.07, .0045], [.016, -.098, .0032], [.008, -.116, .0055], [-.006, -.09, .0025]]) {
    const drop = new T.Mesh(new T.SphereGeometry(size, 8, 6), bead)
    drop.position.set(x, y, .006)
    drop.scale.set(1, 1.5, .7)
    fault.model.add(drop)
  }
  const tag = nameTag('\u{5f37}\u{8a18}')
  tag.position.set(.02, -.17, .004)
  tag.rotation.z = -.08
  fault.model.add(narrated(tag, 'shop-meter-tag'))
  scene.add(fault.model)
  // Uncle Keung's main candle has gone out. keung/ lights it again.
  candles[0].burning(0)
  return Object.assign((time: number) => {
    for (const one of candles) one.flicker(time)
    return fault.update(time)
  }, { dead: candles[0] })
}
