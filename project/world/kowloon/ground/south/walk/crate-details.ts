import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

let grained: T.Material[] | undefined
function timber() {
  return grained ??= ['#a98a5c', '#8f7148', '#bb9c68'].map((tone, n) => new T.MeshLambertMaterial({ map: canvasMap(256, 48, c => {
    const r = random(910 + n)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 48)
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = i % 3 ? '#4a321c66' : '#e0c49455'
      c.lineWidth = .5 + r() * 1.6
      const y = r() * 48
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(80, y + (r() - .5) * 8, 170, y + (r() - .5) * 8, 256, y + (r() - .5) * 5); c.stroke()
    }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#3c2814aa'
      c.beginPath(); c.ellipse(r() * 256, r() * 48, 3 + r() * 5, 2 + r() * 2, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 500; i++) { c.fillStyle = '#2a1c0c33'; c.fillRect(r() * 256, r() * 48, 1 + r() * 3, 1) }
  }) }))
}

// Sawn grain, nail heads and a stencilled mark on a slat crate built by delivery.ts.
export function crateDetails(crate: T.Group, seed: number) {
  const wood = timber()
  crate.children.forEach((part, i) => { (part as T.Mesh).material = wood[(i + seed) % 3] })
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const t of [-1, 1]) {
    const y = .065 + i * .09
    rod(crate, [s * .217, y, t * .178], [s * .221, y, t * .178], .0045, '#2e2a26', 6)
    rod(crate, [t * .185, y, s * .218], [t * .185, y, s * .222], .0045, '#2e2a26', 6)
  }
  const stencil = canvasMap(384, 64, c => {
    c.fillStyle = '#8c241acc'
    c.textAlign = 'center'
    c.font = 'bold 46px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(['\u6c38\u5229\u6c7d\u6c34', '\u5ee3\u751f\u884c', '\u548c\u5408\u852c\u679c'][seed % 3], 192, 48)
    const r = random(seed + 71)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 260; i++) c.fillRect(r() * 384, r() * 64, 1 + r() * 7, 1 + r() * 2)
  })
  for (const s of [-1, 1]) {
    const mark = new T.Mesh(new T.PlaneGeometry(.33, .055), new T.MeshLambertMaterial({ map: stencil, transparent: true, depthWrite: false }))
    mark.position.set(0, .155, s * .2185)
    mark.rotation.y = s < 0 ? Math.PI : 0
    crate.add(mark)
  }
}

// Straw packing and empty bottles left in the top crate.
export function crateStraw(crate: T.Group) {
  const r = random(4411)
  for (let i = 0; i < 160; i++) {
    const strand = box(crate, [(r() - .5) * .34, .035 + r() * .04, (r() - .5) * .33], [.05 + r() * .06, .004, .005], i % 3 ? '#c9ab68' : '#a88c50')
    strand.rotation.set((r() - .5) * .5, r() * 3.14, (r() - .5) * .5)
  }
  const glass = new T.MeshPhongMaterial({ color: '#3f6a48', transparent: true, opacity: .72, shininess: 90 })
  for (const [x, z] of [[-.11, -.09], [.02, -.1], [-.1, .08], [.11, .07]]) {
    rod(crate, [x, .03, z], [x, .2, z], .033, glass, 14)
    rod(crate, [x, .2, z], [x, .235, z], .02, glass, 12)
    rod(crate, [x, .235, z], [x, .27, z], .012, glass, 10)
  }
}
