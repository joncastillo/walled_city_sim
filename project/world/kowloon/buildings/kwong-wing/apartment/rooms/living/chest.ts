import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../../../../../engine/objects'
import { scan } from '../../../../../../../materials/scans'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// Replace the flat drawer fronts with recessed fields, brass bails and worn edge beads.
export function chest(g: T.Object3D) {
  g.clear()
  const brass = new T.MeshStandardMaterial({ color: '#ae854e', metalness: .42, roughness: .42 })
  const timber = ['#955233', '#c98651', '#d39b68'].map(color => new T.MeshStandardMaterial({
    ...scan('wood_table_001'), normalScale: new T.Vector2(.64, .64), color, roughness: .84
  }))
  function plank(x: number, y: number, z: number, w: number, h: number, d: number, stain: number) {
    const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(.0055, h * .22, d * .23))
    const uv = geo.attributes.uv, pos = geo.attributes.position, normal = geo.attributes.normal
    for (let i = 0; i < uv.count; i++) {
      const along = Math.abs(normal.getX(i)) > .6 ? pos.getZ(i) : pos.getX(i)
      const across = Math.abs(normal.getY(i)) > .6 ? pos.getZ(i) : pos.getY(i)
      uv.setXY(i, along * .7 + x, across * .75 + y)
    }
    const mesh = new T.Mesh(geo, timber[stain])
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  plank(0, .386, -.016, .799, .712, .368, 0)
  plank(0, .748, 0, .83, .014, .42, 1)
  plank(0, .733, .183, .805, .016, .029, 2)
  plank(0, .052, .181, .798, .044, .026, 1)
  for (const side of [-1, 1]) {
    plank(side * .36, .015, 0, .05, .03, .32, 0)
    plank(side * .389, .402, .183, .02, .65, .03, 2)
    for (let row = 0; row < 3; row++) {
      const x = side * .19, y = .185 + row * .215
      plank(x, y, .179, .371, .207, .022, 1)
      plank(x, y, .193, .339, .172, .009, 2)
      for (const s of [-1, 1]) {
        plank(x, y + .086 * s, .199, .343, .005, .005, 0)
        rod(g, [x + s * .044, y, .197], [x + s * .044, y, .202], .013, brass, 20)
        rod(g, [x + s * .044, y, .202], [x + s * .044, y, .211], .004, brass, 10)
      }
      wire(g, [[x - .044, y, .21], [x - .034, y - .026, .214], [x, y - .031, .214],
        [x + .034, y - .026, .214], [x + .044, y, .21]], .0037, brass)
    }
  }
  plank(0, .402, .18, .008, .65, .024, 0)
}

export function tune(g: T.Object3D) {
  const scale = canvasMap(512, 192, c => {
    c.fillStyle = '#cbc2a0'
    c.fillRect(0, 0, 512, 192)
    c.fillStyle = '#3a3933'
    c.font = 'bold 21px sans-serif'
    for (let row = 0; row < 2; row++) {
      const mid = 35 + row * 91
      c.fillText(row ? 'AM' : 'FM', 8, mid)
      for (let i = 0; i <= 50; i++) {
        const x = 68 + i * 8.2
        c.fillRect(x, mid + 8, 2, i % 5 ? 9 : 21)
        if (i % 10 === 0) c.fillText(String(row ? 530 + i * 21 : 88 + i * .4), x - 10, mid)
      }
    }
  })
  const dial = new T.Mesh(new T.PlaneGeometry(.101, .036), new T.MeshStandardMaterial({ map: scale }))
  dial.position.set(.0624, .1088, .0422)
  g.add(dial)
  for (let i = -10; i <= 10; i++) {
    const h = Math.sqrt(.044 ** 2 - (i * .0042) ** 2)
    const x = -.0572 + i * .0042
    rod(g, [x, .0736 - h, .0407], [x, .0736 + h, .0407], .00065, '#525046', 5)
  }
}
