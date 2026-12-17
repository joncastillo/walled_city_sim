import * as T from 'three'
import { candle } from '../../../../components/household/candle'
import { mosquitoCoil } from '../../../../components/household/mosquito-coil'
import { sparks } from '../../../../components/electrical/sparks'
import { canvasMap } from '../../../../materials/canvas-map'
import { light } from '../../../../engine/objects'

// Story: Uncle Keung's meter in the bank by the stairs has failed, so he trades by candlelight.
const meter = { x: -1.275, y: 1.7, z: -3.396 }
const stands: [number, number, number, number][] = [[3.33, .888, 1.41, .12], [3.8, .888, 1.45, .075], [.925, .85, 1.36, .1]]

export function powerCut(scene: T.Scene) {
  const candles = stands.map(([x, y, z, height], i) => {
    const one = candle(height, i + 1)
    one.model.position.set(x, y, z)
    scene.add(one.model)
    return one
  })
  const coil = mosquitoCoil()
  coil.model.position.set(2.62, .012, 1.72)
  scene.add(coil.model)
  const glow = light(scene, [3.42, 1.16, 1.38], '#ff9d45', 1, 4.4)
  const fault = sparks()
  fault.model.position.set(meter.x, meter.y, meter.z)
  fault.model.rotation.y = Math.PI / 2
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
  fault.model.add(tag)
  scene.add(fault.model)
  return (time: number) => {
    const levels = candles.map(one => one.flicker(time))
    glow.intensity = 1.5 * (levels[0] * .7 + levels[1] * .3)
    fault.update(time)
    coil.drift(time)
  }
}
