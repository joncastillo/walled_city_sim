//<mosquito-coil
import { coilStandWear } from './stand-wear'
//mosquito-coil>
import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let label: T.Material | undefined

// A burning coil on a tin stand. Keep it out of batched groups and call drift each frame.
export function mosquitoCoil() {
  const g = new T.Group()
  rod(g, [0, 0, 0], [0, .004, 0], .07, '#8c8a80', 32)
  const rim = new T.Mesh(new T.TorusGeometry(.07, .003, 6, 40), new T.MeshStandardMaterial({ color: '#8c8a80', metalness: .6, roughness: .45 }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = .006
  box(g, [0, .02, 0], [.004, .036, .012], '#9a988e')
  const turns = 3.6, points: T.Vector3[] = []
  for (let i = 0; i <= 110; i++) {
    const a = i / 110 * turns * Math.PI * 2, reach = .006 + .0148 * a / (Math.PI * 2)
    points.push(new T.Vector3(Math.cos(a) * reach, .037, Math.sin(a) * reach))
  }
  const path = new T.CatmullRomCurve3(points)
  // The stamped stick is flat on both faces, speckled with sawdust.
  const body = new T.TubeGeometry(path, 260, .0037, 10), at = body.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, .037 + T.MathUtils.clamp((at.getY(i) - .037) * 1.3, -.0022, .0022))
  body.computeVertexNormals()
  const grain = canvasMap(256, 16, c => {
    c.fillStyle = '#34562f'
    c.fillRect(0, 0, 256, 16)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['#274a28', '#587f48', '#6d7a44'][i % 3]
      c.fillRect((i * 97.3) % 256, (i * 41.7) % 16, 1 + i % 2, 1)
    }
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(6, 1)
  g.add(rim, new T.Mesh(body, new T.MeshStandardMaterial({ map: grain, roughness: .95 })))
  const tip = points[points.length - 1]
  // Ash of the last quarter hour still hangs from the burning end and curls down to the lid.
  const end = turns * Math.PI * 2, ash = new T.MeshStandardMaterial({ color: '#8f8b82', roughness: 1, flatShading: true })
  const tail = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, a = end + t * .55, reach = .006 + .0148 * a / (Math.PI * 2)
    return new T.Vector3(Math.cos(a) * reach, .037 - .031 * t ** 1.8, Math.sin(a) * reach)
  })
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(tail), 24, .0026, 5), ash))
  const ember = new T.Mesh(new T.SphereGeometry(.0031, 10, 8), new T.MeshBasicMaterial({ color: '#ff3c0a' }))
  ember.position.copy(tip)
  g.add(ember)
  for (let i = 0; i < 9; i++) rod(g, [tip.x - .01 - i * .003, .0045, tip.z + i * .002], [tip.x - .007 - i * .003, .007, tip.z + i * .002], .002, '#b9b4a8', 5)
  const wisp = canvasMap(64, 64, c => {
    const soft = c.createRadialGradient(32, 32, 1, 32, 32, 31)
    soft.addColorStop(0, '#ffffff')
    soft.addColorStop(1, '#ffffff00')
    c.fillStyle = soft
    c.fillRect(0, 0, 64, 64)
  })
  const smoke = Array.from({ length: 12 }, () => {
    const puff = new T.Sprite(new T.SpriteMaterial({ map: wisp, color: '#a8a7a2', transparent: true, depthWrite: false, opacity: 0 }))
    g.add(puff)
    return puff
  })
  function drift(time: number) {
    for (const [i, puff] of smoke.entries()) {
      const age = (time * .19 + i / smoke.length) % 1, sway = age * age * .09
      puff.position.set(tip.x + sway * Math.sin(time * .7 + age * 7), tip.y + age * .62, tip.z + sway * Math.cos(time * .53 + age * 6))
      puff.scale.set(.012 + age * .07, .05 + age * .1, 1)
      puff.material.opacity = .11 * Math.sin(Math.PI * Math.min(1, age * 1.25)) ** 1.4
    }
    ember.material.color.setRGB(.9, .13 + .07 * Math.sin(time * 1.9), .02)
  }
  drift(0)
  //<mosquito-coil
  coilStandWear(g)
  //mosquito-coil>
  return { model: g, drift }
}

// A flat box of ten coils, standing on edge, front towards +Z.
export function coilBox() {
  const g = new T.Group()
  label ??= new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    c.fillStyle = '#23683a'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#f0dc9c'
    c.beginPath()
    c.arc(128, 146, 92, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#2c5a33'
    c.lineWidth = 8
    c.beginPath()
    for (let i = 0; i < 200; i++) c.lineTo(128 + Math.cos(i * .1) * (8 + i * .37), 146 + Math.sin(i * .1) * (8 + i * .37))
    c.stroke()
    c.fillStyle = '#c42b1d'
    c.fillRect(0, 0, 256, 66)
    c.fillStyle = '#fff0c4'
    c.textAlign = 'center'
    c.font = 'bold 56px "KaiTi",serif'
    c.fillText('\u{868a}\u{9999}', 128, 52)
  }) })
  box(g, [0, .064, 0], [.128, .128, .032], label)
  return g
}
