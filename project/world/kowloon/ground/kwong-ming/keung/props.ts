// Things Uncle Keung handles: matches and two wares from the front shelves.
import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { tag } from '../../../../../../engine/tag'

function printed(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  return new T.MeshLambertMaterial({ map: canvasMap(width, height, draw) })
}

function label(ground: string, ink: string, chinese: string, english: string) {
  return printed(256, 128, c => {
    // Two copies round the can, so one faces out however it is turned.
    c.fillStyle = ground; c.fillRect(0, 0, 256, 128)
    c.fillStyle = ink; c.textAlign = 'center'
    for (const x of [64, 192]) {
      c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(x - 56, 8, 112, 112)
      c.font = 'bold 32px "KaiTi",serif'; c.fillText(chinese, x, 66, 100)
      c.font = 'bold 14px Georgia,serif'; c.fillText(english, x, 98, 100)
    }
  })
}

function sprite(stops: [number, string][], blend: T.Blending = T.AdditiveBlending) {
  return new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: blend, map: canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 62)
    for (const [at, colour] of stops) g.addColorStop(at, colour)
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  }) }))
}

export function props(scene: T.Scene) {
  // A matchbox: a paper sleeve with striking strips on its long sides.
  const matches = new T.Group()
  const paper = printed(128, 80, c => {
    c.fillStyle = '#c9a23c'; c.fillRect(0, 0, 128, 80)
    c.fillStyle = '#8e1f17'; c.fillRect(10, 10, 108, 60)
    c.fillStyle = '#f2e3bc'; c.textAlign = 'center'
    c.font = 'bold 30px "KaiTi",serif'; c.fillText('\u706b\u67f4', 64, 46)
    c.font = '14px Georgia,serif'; c.fillText('SAFETY', 64, 64)
  })
  box(matches, [0, 0, 0], [.036, .018, .056], paper)
  for (const x of [-.0183, .0183]) box(matches, [x, 0, 0], [.0008, .015, .054], '#4a2a1e')

  // One match along +Y from the pinch: stick and red head, black once struck.
  const match = new T.Group()
  rod(match, [0, -.012, 0], [0, .044, 0], .0015, '#d8b47c', 6)
  const head = new T.Mesh(new T.SphereGeometry(.0032, 8, 6), new T.MeshLambertMaterial({ color: '#a32418' }))
  head.position.y = .045
  head.scale.y = 1.5
  match.add(head)

  // Its flame and a little light. The light stays in the scene so shaders never recompile mid-strike.
  const flame = sprite([[0, '#ffffffff'], [.25, '#ffe29aee'], [.55, '#ff8a2a88'], [1, '#ff5a0000']])
  flame.center.set(.5, .2)
  const glow = new T.PointLight('#ff9c46', 0, 2.2, 1.6)
  const smoke = [0, 1, 2, 3, 4].map(() => {
    const puff = sprite([[0, '#7d766b66'], [1, '#7d766b00']], T.NormalBlending)
    puff.visible = false
    return puff
  })

  // A tin of luncheon meat and a bottle of soy sauce, with a printed face to read.
  const tin = new T.Group()
  rod(tin, [0, -.042, 0], [0, .042, 0], .031, '#9ea3a2', 24)
  tin.add(new T.Mesh(new T.CylinderGeometry(.0318, .0318, .066, 24, 1, true),
    label('#2a5a8a', '#f3e6c4', '\u5348\u9910\u8089', 'LUNCHEON MEAT')))
  for (const y of [-.043, .043]) rod(tin, [0, y - .002, 0], [0, y + .002, 0], .0325, '#c3c6c2', 24)

  const sauce = new T.Group()
  const glass = new T.MeshPhongMaterial({ color: '#2b1206', shininess: 90, specular: '#8a7a66' })
  const shape = [[0, -.09], [.029, -.09], [.031, -.06], [.031, .03], [.014, .062], [.012, .09], [0, .09]]
  sauce.add(new T.Mesh(new T.LatheGeometry(shape.map(([x, y]) => new T.Vector2(x, y)), 24), glass))
  const band = new T.Mesh(new T.CylinderGeometry(.0318, .0318, .055, 24, 1, true), label('#e9d9a8', '#8e1f17', '\u751f\u62bd', 'SOY SAUCE'))
  band.position.y = -.018
  sauce.add(band)
  rod(sauce, [0, .09, 0], [0, .104, 0], .013, '#b3261f', 16)

  scene.add(tag(matches, 'shop-counter'), match, tag(tin, 'shop-counter'), tag(sauce, 'shop-sauce-bottles'), flame, glow, ...smoke)
  match.visible = flame.visible = false

  const tip = new T.Vector3()
  let burning = -1, smoking = -1
  return {
    matches, match, tin, sauce,
    strike() { burning = 0 },
    out() { if (burning >= 0) { burning = -1; smoking = 0 } },
    unused() { head.material.color.set('#a32418') },
    update(time: number, dt: number) {
      match.updateMatrixWorld()
      match.localToWorld(tip.set(0, .047, 0))
      if (burning >= 0) {
        burning += dt
        // A flare as the head catches, then a small steady flame.
        const flare = Math.exp(-burning * 9), grown = Math.min(1, burning * 14)
        const size = grown * (.026 + .05 * flare + .0022 * Math.sin(time * 31) + .0016 * Math.sin(time * 17))
        flame.visible = true
        flame.position.copy(tip)
        flame.scale.set(size * .62, size, 1)
        glow.position.copy(tip).y += .02
        glow.intensity = (.3 + .8 * flare) * (.9 + .1 * Math.sin(time * 23)) * grown
        if (burning > .5) head.material.color.set('#1c1310')
      } else {
        flame.visible = false
        glow.intensity = 0
      }
      if (smoking >= 0) {
        smoking += dt
        smoke.forEach((puff, i) => {
          const age = smoking - i * .16
          if (age > 0 && !puff.visible && age < dt * 2) { puff.position.copy(tip); puff.visible = true }
          if (age > 1.5) puff.visible = false
          if (!puff.visible) return
          puff.position.y += dt * .09
          puff.position.x += dt * .014 * Math.sin(age * 5 + i)
          puff.scale.set(.008 + .028 * age, .016 + .055 * age, 1)
          puff.material.opacity = .45 * Math.min(1, age * 4) * (1 - age / 1.5)
        })
        if (smoking > 2.6) smoking = -1
      }
    },
  }
}
