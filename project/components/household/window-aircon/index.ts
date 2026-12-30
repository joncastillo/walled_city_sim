import * as T from 'three'
import { pressGrille, vents } from './grille'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { conditions, markCondition, type Condition } from '../../../materials/condition'
import { damage, weather } from './weather'
import { canvasMap } from '../../../materials/canvas-map'
import { box, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { shopFinish } from '../../../materials/shop-finish'

// Rear grilles facing the street. Four pressed-steel cases share an atlas.
// Draw the closely spaced fins and seams here instead of adding hundreds of bars per window.
const models = [
  ['#ded4b6', '#918d7e', '#b4442f'],
  ['#9daea1', '#687f76', '#d4ad55'],
  ['#ad8a69', '#624f40', '#cf6936'],
  ['#c7cbd0', '#717e8a', '#2a5584'],
]
function sheet(low: boolean) {
  const cell = low ? 256 : 512
  return canvasMap(4 * cell, 3 * cell, c => {
    models.forEach(([paint, trim, badge], i) => {
      const r = random(9701 + i * 577)
      c.save()
      c.setTransform(cell / 512, 0, 0, cell / 800, i * cell, 0)
      function rect(col: string, x: number, y: number, w: number, h: number) {
        c.fillStyle = col
        c.fillRect(x, y, w, h)
      }
      rect(paint, 0, 0, 512, 512)
      function grille(x: number, y: number, w: number, h: number, pitch: number, vertical = false) {
        rect('#fff6dc80', x - 1, y - 1, w + 2, h + 4)
        rect('#202220', x, y, w, h)
        for (let k = 3; k < w - 2; k += 4) rect('#47493f', x + k, y + 1, 1, h - 2)
        for (let k = 4; k < (vertical ? w : h) - 4; k += pitch) {
          const a = x + (vertical ? k : 0), b = y + (vertical ? 0 : k)
          rect(trim, a, b, vertical ? 4 : w, vertical ? h : 4)
          rect(paint, a, b, vertical ? 2 : w, vertical ? h : 2)
        }
      }
      // Face, service strip, enamel badge, corner fasteners.
      rect(trim, 8, 8, 320, 200)
      rect(paint, 11, 11, 314, 187)
      for (const vent of vents[i]) grille(...vent)
      if (i === 0) {
        for (const x of [116, 216]) rect(paint, x, 26, 5, 146)
      } else if (i === 2) {
        rect(trim, 249, 23, 59, 45)
        rect('#cfbe94', 254, 28, 49, 34)
        for (let y = 35; y < 60; y += 5) rect('#655447', 260, y, 32, 2)
      }
      rect(badge, 28, 184, 53, 10)
      for (let x = 33; x < 73; x += 5) rect('#ece4c7', x, 186, 3, 5)
      for (const x of [17, 318]) for (const y of [18, 191]) rect('#473d32', x, y, 4, 4)
      for (const y of [45, 115]) grille(361, y, 109, 58, 9, i === 1)
      for (const x of [349, 484]) rect(trim, x, 8, 2, 200)
      for (let x = 44; x < 310; x += 45) {
        rect('#00000036', x, 255, 3, 99)
        rect('#ffffff59', x + 3, 255, 3, 99)
      }
      for (let j = 0; j < 6000; j++) {
        rect(r() < .5 ? '#321d1130' : '#fff5d226', r() * 512, r() * 400, r() * 2, r() * 2)
      }
      c.restore()
      // Copy pristine enamel to the remaining rows before weathering it.
      for (let row = 1; row < conditions.length; row++) {
        c.drawImage(c.canvas, i * cell, 0, cell, cell / 2, i * cell, row * cell / 2, cell, cell / 2)
      }
      conditions.forEach((state, row) => {
        c.save()
        c.setTransform(cell / 512, 0, 0, cell / 800, i * cell, row * cell / 2)
        c.beginPath()
        c.rect(0, 0, 512, 400)
        c.clip()
        weather(c, state, random(313 + i * 947))
        c.restore()
      })
    })
  })
}

export function windowAircons(low: boolean) {
  const finish = new T.MeshLambertMaterial({ map: sheet(low) })
  const cases = new Map<number, T.BufferGeometry>()
  function geometry(i: number, row: number) {
    const shell = new RoundedBoxGeometry(.8, .5, .4, 1, .014)
    const pressed = !low && (conditions[row] === 'used' || conditions[row] === 'dirty')
    const { geo, first } = pressed ? pressGrille(shell, i) : { geo: shell, first: Infinity }
    const { position: p, normal: n, uv } = geo.attributes
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j) / .8 + .5, y = .5 - p.getY(j) / .5, z = p.getZ(j) / .4 + .5
      const [a, b] = j >= first ? [8 + 320*x, 8 + 200*y]
        : Math.abs(n.getY(j)) > .7 ? [8 + 320*x, 225 + 160*z]
        : Math.abs(n.getX(j)) > .7 ? [340 + 160*z, 8 + 200*y] : [8 + 320*x, 8 + 200*y]
      uv.setXY(j, (i + a / 512) / models.length, 1 - (row + b / 400) / conditions.length)
    }
    return geo
  }
  return (seed: number, condition: Condition = 'used') => {
    const mixed = Math.imul(seed, 0x9e3779b1)
    const model = Math.floor(random(mixed ^ (mixed >>> 16))() * models.length)
    const row = conditions.indexOf(condition), key = model + row * models.length
    if (!cases.has(key)) cases.set(key, geometry(model, row))
    const unit = new T.Mesh(cases.get(key)!, finish)
    markCondition(unit, condition, damage[condition])
    unit.userData.doc = 'shop-aircon'
    return unit
  }
}

let single: ReturnType<typeof windowAircons> | undefined

/**
 * The street side of one window unit on a doorway: a weathered case on two rusty angle brackets.
 * It faces +z, with the wall at z = 0 and the case centred on x = 0, y = 0.
 */
export function doorUnit(seed: number) {
  single ??= windowAircons(tier === 'low')
  const g = new T.Group()
  const unit = single(seed, 'dirty')
  unit.scale.set(.8, .8, .45)
  unit.position.z = .09
  g.add(unit)
  const iron = shopFinish('castiron', .75, .4, '#96705a', 1)
  box(g, [0, -.212, .1], [.68, .016, .2], iron)
  for (const x of [-.26, .26]) {
    box(g, [x, -.3, .008], [.026, .16, .016], iron)
    rod(g, [x, -.37, .014], [x, -.222, .18], .008, iron, 8)
  }
  return g
}
