import { colourSet, portable } from './models'
import type { Condition } from '../../../materials/condition'
import { casing, conditionDetails, glass as tubeGlass } from './wear'
import { backPanel, badge, bowed, feet, gasket, knob, shell, standIn } from './case'
import { face, finishes } from './variants'
import * as T from 'three'
import { box, type XYZ } from '../../../engine/objects'

export function crt(seed?: number, condition: Condition = 'used') {
  const tv = new T.Group()
  const model = seed === undefined ? undefined : Math.abs(Math.trunc(seed)) % finishes.length
  if (model === 1) return colourSet(condition)
  if (model === 2 || model === 3) return portable(model === 3, condition)
  const palette = model === undefined ? undefined : finishes[model]
  const black = '#211f1e'
  const silver = '#999588'
  for (const [at, size] of [[[0, 0.024, 0], [0.48, 0.048, 0.29]], [[0, 0.228, -0.04], [0.5, 0.36, 0.306]],
    [[0, 0.23, 0.125], [0.52, 0.378, 0.06]], [[-0.052, 0.23, 0.16], [0.391, 0.326, 0.014]]] as [XYZ, XYZ][]) standIn(tv, at, size)
  // Recessed plinth on rubber feet, veneered cabinet and a proud moulded front.
  feet(tv, .205, .105)
  shell(tv, [0, 0.032, 0], [0.47, 0.034, 0.28], .006, black)
  shell(tv, [0, 0.228, -0.038], [0.505, 0.362, 0.302], .02,
    casing(palette?.[0] ?? '#4d3426', condition, true))
  shell(tv, [0, 0.23, 0.125], [0.522, 0.38, 0.062], .016, casing(palette?.[1] ?? '#2a2725', condition))
  shell(tv, [-0.052, 0.23, 0.154], [0.397, 0.332, 0.022], .009, palette?.[2] ?? silver)
  backPanel(tv, .226, .43, .3, -.192)
  if (model !== undefined) {
    face(tv, model, condition)
    conditionDetails(tv, condition)
    return tv
  }
  gasket(tv, [-.052, .23, .1658], .382, .316)
  const screen = new T.Mesh(bowed(.362, .296, .026), tubeGlass('#4a5c5c', condition))
  screen.position.set(-.052, .23, .1662)
  tv.add(screen)
  // Right-hand control strip: two tuners, a slotted loudspeaker and the maker's plate.
  shell(tv, [.2, .23, .157], [.092, .336, .006], .002, '#34312d')
  knob(tv, .2, .352, .159, .029, .5, silver, black)
  knob(tv, .2, .274, .159, .029, -.9, silver, black)
  badge(tv, 'CROWN STAR', [.2, .222, .1606], .072)
  for (let i = 0; i < 11; i++) box(tv, [0.2, 0.074 + i * 0.012, 0.161], [0.074, 0.0045, 0.004], silver)
  for (let i = 0; i < 15; i++) box(tv, [0.2532, 0.324, 0.06 - i * 0.014], [0.001, 0.084, 0.006], black)
  return tv
}
