import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { plain, softBox } from '../worn-kit'

// What gathers on the table in an evening: two dice, stakes in counters, tea, and a tin ashtray.
export function things(g: T.Group, top: number) {
  const r = random(61)
  for (const [x, z, turn] of [[.118, .098, .4], [.14, .072, 1.1]]) {
    const die = softBox(g, [x, top + .0075, z], [.015, .015, .015], plain('#e6dfc8', .3), .003)
    die.rotation.y = turn
    const pip = new T.Mesh(new T.CircleGeometry(.0034, 12), plain('#9c2a20', .4))
    pip.rotation.x = -Math.PI / 2
    pip.position.set(x, top + .0152, z)
    g.add(pip)
  }
  // Counters stacked by two of the players, none quite straight.
  for (const [x, z, count, color] of [[.262, -.215, 9, '#c8a23a'], [.232, -.246, 5, '#a8382c'], [-.248, .222, 7, '#d8d0b4'], [-.225, .252, 3, '#2c4a78']] as const)
    for (let i = 0; i < count; i++)
      rod(g, [x + (r() - .5) * .003, top + i * .0034, z + (r() - .5) * .003], [x, top + i * .0034 + .003, z], .012, plain(color, .35), 18)
  const china = new T.LatheGeometry([[0, .004], [.016, .004], [.017, 0], [.022, .002], [.03, .045], [.0285, .046], [.021, .009], [0, .008]].map(([a, b]) => new T.Vector2(a, b)), 28)
  for (const [x, z] of [[.305, .298], [-.3, -.306]]) {
    const cup = new T.Mesh(china, plain('#d6dbd2', .18))
    cup.position.set(x, top, z)
    g.add(cup)
    rod(g, [x, top + .032, z], [x, top + .033, z], .0245, plain('#6e4a1c', .08), 24)
    const band = new T.Mesh(new T.TorusGeometry(.0285, .0012, 6, 32), plain('#37618c', .2))
    band.rotation.x = Math.PI / 2
    band.position.set(x, top + .038, z)
    g.add(band)
  }
  const tin = new T.Mesh(new T.LatheGeometry([[0, .003], [.032, .003], [.038, .018], [.042, .018], [.035, 0], [0, 0]].map(([a, b]) => new T.Vector2(a, b)), 28), plain('#8c8a80', .35, .6))
  tin.position.set(.306, top, -.3)
  g.add(tin)
  for (const [a, b] of [[.29, -.31], [.3, -.287], [.318, -.306]]) {
    rod(g, [a, top + .007, b], [a + .016, top + .008, b + .006], .0036, plain('#d8d2c2', .8), 8)
    rod(g, [a + .016, top + .008, b + .006], [a + .024, top + .008, b + .009], .0037, plain('#a86c34', .8), 8)
  }
}
