import type { CounterShop } from '../shared/counter-plan'
import { clinic } from './plan'
import { about } from '../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { medicineCabinet } from '../shared/fittings'

export const counter: CounterShop = {
  ...clinic, seed: 702, tag: 'road-clinic', coolLight: true,
  fit(kit) {
    const { g, wood, r } = kit
    about(g, 'road-clinic-stools', () => { for (const z of [1.1,2.52]) {
      rod(g,[.989,.424,z],[.989,.483,z],.224,wood)
      for (const s of [-1,1]) for (const d of [-1,1])
        rod(g,[.989+s*.15,0,z+d*.15],[.989+s*.11,.43,z+d*.11],.024,wood)
    } })
    about(g, 'road-clinic-table', () => { box(g,[1.09,.756,1.8],[.65,.07,.72],wood)
    for(const s of [-1,1]) box(g,[1.09,.36,1.8+s*.296],[.54,.72,.048],wood) })
    about(g, 'road-clinic-pulse-pillow', () => { rod(g,[.91,.862,1.8],[1.24,.862,1.8],.073,'#864632') })
    about(g, 'road-clinic-books', () => { books(g, r) })
    medicineCabinet(kit)
  },
}

// Thread-bound medical books on the counter: soft paper covers, a pasted title slip and stitches down the spine.
function books(parent: T.Object3D, r: () => number) {
  const slip = (title: string) => new T.MeshLambertMaterial({ map: canvasMap(64, 256, c => {
    c.fillStyle = '#e4d8b4'
    c.fillRect(0, 0, 64, 256)
    c.strokeStyle = '#5a4630'
    c.lineWidth = 3
    c.strokeRect(5, 5, 54, 246)
    c.fillStyle = '#231a10'
    c.font = 'bold 42px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.textAlign = 'center'
    for (let i = 0; i < title.length; i++) c.fillText(title[i], 32, 54 + i * 52)
  }) })
  const titles = ['\u672c\u8349\u7db1\u76ee', '\u50b7\u5bd2\u8ad6', '\u9ec3\u5e1d\u5167\u7d93'].map(slip)
  let y = .844
  for (let i = 0; i < 7; i++) {
    const high = .024 + r() * .022, wide = .2 + r() * .05, long = .27 + r() * .05
    const book = new T.Group()
    book.position.set(-1.07 + r() * .03, y, 1.4 + r() * .05)
    book.rotation.y = (r() - .5) * .4
    parent.add(book)
    const cover = ['#2f4358', '#3d5650', '#6a4630', '#28384a'][i % 4]
    // Leaves a little inside the covers, ruled by their fold lines.
    box(book, [.004, high / 2, 0], [wide - .012, high - .007, long - .012], '#d8c9a0')
    for (let k = 1; k < 4; k++) box(book, [.004, .0035 + k * (high - .007) / 4, 0], [wide - .0105, .0007, long - .0105], '#a8966c')
    for (const at of [.002, high - .002]) box(book, [0, at, 0], [wide, .004, long], cover)
    box(book, [-wide / 2 + .004, high / 2, 0], [.008, high, long], cover)
    for (let k = 0; k < 4; k++) {
      const z = -long / 2 + .035 + k * (long - .07) / 3
      wire(book, [[-wide / 2 - .001, .001, z], [-wide / 2 - .002, high / 2, z], [-wide / 2 - .001, high + .0008, z], [-wide / 2 + .03, high + .0008, z]], .0013, '#d9cfae')
    }
    y += high + .0005
    if (i === 6) {
      const title = new T.Mesh(new T.PlaneGeometry(.045, .18), titles[0])
      title.rotation.x = -Math.PI / 2
      title.position.set(.045, high + .001, -.02)
      book.add(title)
    } else if (i % 2 === 0) {
      // The spine toward the customer carries its own slip.
      const title = new T.Mesh(new T.PlaneGeometry(.14, high * .8), titles[i % 3])
      title.position.set(0, high / 2, -long / 2 - .0008)
      title.rotation.y = Math.PI
      book.add(title)
    }
  }
}
