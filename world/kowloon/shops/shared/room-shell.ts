import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { wallFinish } from '../../../../materials/wall-finish'

// A tear-off wall calendar. The page is painted in code; the month and day are illustrative.
function calendar(g: T.Group, x: number, y: number, z: number) {
  const map = canvasMap(160, 256, c => {
    c.fillStyle = '#e9dfc4'
    c.fillRect(0, 0, 160, 256)
    c.fillStyle = '#a5271f'
    c.fillRect(0, 0, 160, 58)
    c.textAlign = 'center'
    c.fillStyle = '#f3dfa6'
    c.font = 'bold 34px "KaiTi",serif'
    c.fillText('\u{606d}\u{559c}\u{767c}\u{8ca1}', 80, 42)
    c.fillStyle = '#23362a'
    c.font = 'bold 118px Georgia,serif'
    c.fillText('17', 80, 166)
    c.font = 'bold 24px "KaiTi",serif'
    c.fillText('\u{4e5d}\u{6708}  \u{661f}\u{671f}\u{65e5}', 80, 208)
    c.fillStyle = '#7b6f55'
    for (let line = 222; line < 250; line += 9) c.fillRect(18, line, 124, 2)
  })
  const page = new T.Mesh(new T.PlaneGeometry(.22, .352), new T.MeshLambertMaterial({ map }))
  page.position.set(x, y, z - .012)
  page.rotation.set(0, Math.PI, .025)
  g.add(page)
  box(g, [x, y + .183, z - .011], [.236, .022, .018], '#6d5436')
  rod(g, [x, y + .19, z - .006], [x, y + .25, z - .006], .0025, '#2a241c', 5)
}

// Floor and back wall of an open shop bay. The bay's own side walls close the sides.
export function roomShell(g: T.Group, seed: number, paint: string, hasCalendar: boolean) {
  box(g, [0, -.042, 1.9], [2.89, .084, 3.8], painted('redtile', '#ffffff', 1.15))
  box(g, [0, 1.21, 3.76], [2.88, 2.43, .07], wallFinish('plaster', seed, paint))
  const timber = reclaimed(1)
  box(g, [0, .05, 3.71], [2.86, .1, .03], timber)
  // A worn timber sill where the tiles stop at the pavement.
  box(g, [0, -.03, .05], [2.6, .07, .1], timber)
  if (hasCalendar) calendar(g, .62, 1.56, 3.725)
}
