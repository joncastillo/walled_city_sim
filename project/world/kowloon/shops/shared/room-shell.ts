import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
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

// A carved name board over the herb drawers.
function board(g: T.Group, z: number, text: string) {
  const map = canvasMap(512, 96, c => {
    c.fillStyle = '#2a140c'
    c.fillRect(0, 0, 512, 96)
    c.strokeStyle = '#b8913f'
    c.lineWidth = 6
    c.strokeRect(8, 8, 496, 80)
    c.fillStyle = '#d9b45a'
    c.textAlign = 'center'
    c.font = 'bold 62px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(text, 256, 70, 450)
  })
  box(g, [0, 2.245, z + .012], [1.35, .27, .024], reclaimed(3))
  const face = new T.Mesh(new T.PlaneGeometry(1.3, .244), new T.MeshLambertMaterial({ map }))
  face.position.set(0, 2.245, z - .002)
  face.rotation.y = Math.PI
  g.add(face)
}

// Floor and linings of an open shop bay, inside the bay's own structural walls.
export function roomShell(g: T.Group, seed: number, paint: string, hasCalendar: boolean, name = '') {
  box(g, [0, -.042, 1.9], [2.886, .084, 3.8], painted('redtile', '#ffffff', 1.15))
  box(g, [0, 1.23, 3.76], [2.88, 2.46, .07], wallFinish('plaster', seed, paint))
  const timber = reclaimed(1), side = wallFinish('plaster', seed + 1, paint)
  for (const x of [-1.437, 1.437]) {
    box(g, [x, 1.228, 1.93], [.014, 2.458, 3.6], side)
    box(g, [x * .992, .05, 1.93], [.018, .1, 3.596], timber)
  }
  box(g, [0, .05, 3.71], [2.86, .096, .03], timber)
  // A worn timber sill where the tiles stop at the pavement.
  box(g, [0, -.03, .05], [2.6, .07, .1], timber)
  if (name) board(g, 3.34, name)
  if (hasCalendar) calendar(g, .62, 1.56, 3.725)
}
