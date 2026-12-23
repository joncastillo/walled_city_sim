import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A rolled steel shutter pushed up for the day: the coil housing over the opening, its guide tracks down both jambs and
// the last slats and bottom bar hanging below the box. In a shop's front frame (+x along it, +z into the lot), metres.
// top is the top of the housing.
let steel: T.MeshStandardMaterial | undefined
function weathered() {
  return steel ??= new T.MeshStandardMaterial({ roughness: .62, metalness: .45, map: canvasMap(512, 128, c => {
    const r = random(8114)
    c.fillStyle = '#77807a'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(32,30,24,' + (.05 + r() * .2) + ')' : 'rgba(190,196,188,' + (.04 + r() * .12) + ')'
      c.fillRect(r() * 512, r() * 128, 1 + r() * 9, 1 + r() * 2)
    }
    // Rust bleeding down from the fixings.
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 90, long = 8 + r() * 60, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(128,62,22,' + (.35 + r() * .5) + ')'); run.addColorStop(1, 'rgba(128,62,22,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 6, long)
    }
  }) })
}

export function rollShutter(width: number, top: number) {
  const g = new T.Group(), skin = weathered(), z = -.1
  const put = (size: T.Vector3Tuple, at: T.Vector3Tuple, m: T.Material | string = skin) => box(g, at, size, m)
  // The housing: a flat back, a rounded front over the coil and end plates with their pins.
  put([width, .26, .06], [0, top - .13, z + .06])
  const coil = new T.Mesh(new T.CylinderGeometry(.13, .13, width, 20, 1, false, Math.PI, Math.PI), skin)
  coil.rotation.z = Math.PI / 2
  coil.position.set(0, top - .13, z + .03)
  g.add(coil)
  for (const e of [-1, 1]) {
    put([.035, .3, .22], [e * (width / 2 + .012), top - .13, z - .005], '#4a524d')
    rod(g, [e * (width / 2 + .02), top - .13, z - .01], [e * (width / 2 + .05), top - .13, z - .01], .022, '#2d312e')
  }
  // Five ribbed slats hang out of the box, then the heavier bottom bar with two pull handles and a hasp.
  const under = top - .26, inner = width - .08
  for (let i = 0; i < 5; i++) {
    const y = under - .022 - i * .045
    put([inner, .041, .016], [0, y, z])
    rod(g, [-inner / 2, y, z - .007], [inner / 2, y, z - .007], .011, '#6d766f')
  }
  const bar = under - .262
  put([inner + .02, .07, .045], [0, bar, z], '#565f59')
  for (const e of [-1, 1]) rod(g, [e * inner * .28 - .06, bar - .01, z - .04], [e * inner * .28 + .06, bar - .01, z - .04], .008, '#2a2c2a')
  put([.05, .06, .02], [0, bar, z - .033], '#8a7a52')
  // The padlock left open on the hasp, and the strap for hauling the shutter down.
  const brass = new T.MeshStandardMaterial({ color: '#9a7b35', roughness: .38, metalness: .8 })
  const shackle = new T.Mesh(new T.TorusGeometry(.02, .005, 6, 14, Math.PI), brass)
  shackle.position.set(.012, bar - .045, z - .05)
  shackle.rotation.z = -.35
  g.add(shackle)
  box(g, [0, bar - .07, z - .05], [.048, .042, .018], brass)
  rod(g, [inner * .36, bar - .02, z - .032], [inner * .36 + .012, bar - .3, z - .045], .006, '#4a3a2a', 6)
  const loop = new T.Mesh(new T.TorusGeometry(.028, .006, 5, 14), new T.MeshStandardMaterial({ color: '#4a3a2a', roughness: .95 }))
  loop.position.set(inner * .36 + .013, bar - .325, z - .046)
  g.add(loop)
  // A red lucky strip pasted across the housing at new year, faded and split.
  const luck = canvasMap(384, 72, c => {
    const r = random(8115)
    c.fillStyle = '#9c2c22'; c.fillRect(0, 0, 384, 72)
    c.fillStyle = '#d9b45a'; c.font = '900 50px "Noto Sans CJK TC", "Microsoft JhengHei", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [i, ch] of [...'\u{51fa}\u{5165}\u{5e73}\u{5b89}'].entries()) c.fillText(ch, 60 + i * 88, 38)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(214,190,160,' + r() * .3 + ')'; c.fillRect(r() * 384, r() * 72, 1 + r() * 10, 1 + r() * 3) }
    c.clearRect(0, 0, 14 + r() * 10, 16); c.clearRect(362, 52, 22, 20)
  })
  const paper = new T.Mesh(new T.PlaneGeometry(.64, .12), new T.MeshStandardMaterial({ map: luck, roughness: .85, alphaTest: .5 }))
  paper.position.set(0, top - .13, z - .102)
  paper.rotation.y = Math.PI
  g.add(paper)
  // Guide tracks: a channel each side with its dark slot, bolted at three heights.
  for (const e of [-1, 1]) {
    const x = e * (width / 2 - .03)
    put([.065, under, .075], [x, under / 2, z + .012])
    put([.014, under, .006], [x - e * .012, under / 2, z - .027], '#1d201e')
    for (const y of [.25, 1.15, 1.95]) rod(g, [x + e * .012, y, z - .027], [x + e * .012, y, z - .034], .009, '#6a4128')
  }
  return g
}
