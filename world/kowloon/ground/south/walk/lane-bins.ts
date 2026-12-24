import { onceLoaded } from '../../../../../materials/painted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// A dented galvanised refuse bin with swaged ribs, drop handles and a knobbed lid. `tip` lifts the lid on rubbish.
export function laneBin(g: T.Group, x: number, z: number, height: number, seed: number, tip = 0) {
  const r = random(seed)
  const zinc = canvasMap(512, 256, c => {
    c.fillStyle = '#7d847c'
    c.fillRect(0, 0, 512, 256)
    // Spangle, grime rising from the floor and rust round the foot.
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = r() < .5 ? '#c5cdc422' : '#2f342c26'
      c.beginPath(); c.arc(r() * 512, r() * 256, 2 + r() * 11, 0, 7); c.fill()
    }
    const grime = c.createLinearGradient(0, 130, 0, 256)
    grime.addColorStop(0, '#2a241a00'); grime.addColorStop(1, '#2a241ad0')
    c.fillStyle = grime; c.fillRect(0, 130, 512, 126)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = 'rgba(' + (110 + r() * 50) + ',' + (52 + r() * 30) + ',22,' + (.25 + r() * .55) + ')'
      c.fillRect(r() * 512, 256 - r() ** 2 * 62, 2 + r() * 14, 2 + r() * 9)
    }
    c.fillStyle = '#e4ddc6c0'
    c.font = 'bold 66px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(seed % 2 ? '\u5783\u573e' : '\u5ee2\u7269', 96, 128)
  })
  // Painted zinc spangle under the grime and lettering.
  onceLoaded('galvtin', image => {
    const canvas = zinc.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'soft-light'
    c.drawImage(image, 0, 0, canvas.width / 2, canvas.height)
    c.drawImage(image, canvas.width / 2, 0, canvas.width / 2, canvas.height)
    c.globalCompositeOperation = 'source-over'
    zinc.needsUpdate = true
  })
  const skin = new T.MeshStandardMaterial({ map: zinc, roughness: .55, metalness: .45 })
  const body = new T.CylinderGeometry(.175, .155, height, 40, 24, true), p = body.attributes.position
  const dent = r() * 6
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i) / height + .5
    const rib = [.16, .5, .84].some(at => Math.abs(y - at) < .025) ? 1.045 : 1
    const knock = 1 - .11 * Math.max(0, Math.cos(a - dent)) ** 9 * Math.sin(Math.min(1, y * 1.6) * Math.PI)
    p.setXYZ(i, p.getX(i) * rib * knock, p.getY(i), p.getZ(i) * rib * knock)
  }
  body.computeVertexNormals()
  const can = new T.Mesh(body, skin)
  can.position.set(x, height / 2 + .012, z)
  g.add(can)
  const hoop = (radius: number, y: number, tube: number) => {
    const ring = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 36), skin)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, y, z)
    g.add(ring)
  }
  hoop(.156, .016, .012)
  hoop(.176, height + .012, .009)
  for (const s of [-1, 1]) wire(g, [[x + s * .175, height * .74, z - .045], [x + s * .212, height * .72, z - .04], [x + s * .214, height * .68, z], [x + s * .212, height * .72, z + .04], [x + s * .175, height * .74, z + .045]], .007, '#4c504a')
  const lid = new T.Group()
  lid.add(new T.Mesh(new T.LatheGeometry([[0, .058], [.08, .05], [.15, .032], [.19, .012], [.192, -.012], [.183, -.014]].map(([a, b]) => new T.Vector2(a, b)), 36), skin))
  wire(lid, [[-.045, .054, 0], [-.035, .088, 0], [.035, .088, 0], [.045, .054, 0]], .008, '#4c504a')
  lid.position.set(x + tip * .2, height + .026 + tip * .16, z)
  lid.rotation.set(0, r() * 3, -tip)
  g.add(lid)
  if (tip) {
    // What will not fit: crumpled paper, greens and a tin.
    for (let i = 0; i < 16; i++) {
      const scrap = new T.Mesh(new T.IcosahedronGeometry(.032 + r() * .035, 0),
        new T.MeshLambertMaterial({ color: ['#cbbf9e', '#d8d2c0', '#4e6a2c', '#8a6a44', '#a5452f'][i % 5], flatShading: true }))
      const a = r() * 6.28, d = r() * .12
      scrap.position.set(x + Math.cos(a) * d, height + .005 + r() * .05, z + Math.sin(a) * d)
      scrap.rotation.set(r() * 3, r() * 3, r() * 3)
      scrap.scale.y = .6
      g.add(scrap)
    }
    rod(g, [x - .09, height + .06, z + .06], [x - .03, height + .09, z + .08], .03, '#9a9c92', 12)
  }
  // A dark damp ring on the paving and scraps that missed.
  const stain = new T.Mesh(new T.CircleGeometry(.24, 28), new T.MeshBasicMaterial({ color: '#0c0a07', transparent: true, opacity: .42, depthWrite: false }))
  stain.rotation.x = -Math.PI / 2
  stain.position.set(x, .007, z)
  g.add(stain)
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28, d = .2 + r() * .14
    box(g, [x + Math.cos(a) * d, .012, z + Math.sin(a) * d], [.035 + r() * .03, .006, .025], i % 3 ? '#b3a584' : '#5a6e34').rotation.y = r() * 3
  }
}
