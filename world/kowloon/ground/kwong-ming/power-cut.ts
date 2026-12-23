import * as T from 'three'
import { candle } from '../../../../components/household/candle'
import { sparks } from '../../../../components/electrical/sparks'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag as narrated } from '../../../../engine/tag'

// Story: Uncle Keung's meter, on the wall beside the lane sink, has failed, so he trades by candlelight.
const meter = { x: 1.25, y: 1.75, z: 4.38 }
const stands: [number, number, number, number][] = [[3.33, .888, 1.41, .12], [3.8, .888, 1.45, .075], [.925, .85, 1.36, .1]]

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
  const tag = new T.Mesh(new T.PlaneGeometry(.1, .06), new T.MeshLambertMaterial({ map: canvasMap(128, 76, c => {
    c.fillStyle = '#d8c48f'
    c.fillRect(0, 0, 128, 76)
    c.fillStyle = '#8e1f17'
    c.textAlign = 'center'
    c.font = 'bold 50px "KaiTi",serif'
    c.fillText('\u{5f37}\u{8a18}', 64, 56)
  }) }))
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
