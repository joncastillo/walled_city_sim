import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { deskPhoneCorner } from './desk-phones'

// Grain the pieces that were plain colour: the same tint, broken up with grime and rubbed spots.
export function grime(g: T.Group, seed: number) {
  const made = new Map<T.Material, T.Material>()
  g.traverse(o => {
    const mesh = o as T.Mesh, old = mesh.material as T.MeshStandardMaterial
    if (!mesh.isMesh || (mesh as unknown as T.InstancedMesh).isInstancedMesh || !old.isMeshStandardMaterial || old.map || old.transparent) return
    let next = made.get(old)
    if (!next) {
      const r = random(seed + made.size * 17)
      const map = canvasMap(128, 128, c => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 128)
        for (let i = 0; i < 260; i++) {
          c.fillStyle = r() < .7 ? 'rgba(52,40,26,' + (.05 + r() * .2) + ')' : 'rgba(255,250,232,' + (.2 + r() * .4) + ')'
          c.beginPath(); c.arc(r() * 128, r() * 128, .8 + r() ** 3 * 14, 0, 7); c.fill()
        }
        for (let i = 0; i < 30; i++) {
          c.strokeStyle = '#4a382255'; c.lineWidth = .8
          const x = r() * 128, y = r() * 128
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y + r() * 8 - 4); c.stroke()
        }
      })
      const copy = old.clone()
      copy.map = copy.bumpMap = map
      copy.bumpScale = 1
      made.set(old, next = copy)
    }
    mesh.material = next
  })
}

// The paid telephones have a price card, a tin for coins and a pencil on a string.
export function deskExtras(g: T.Group) {
  deskPhoneCorner(g)
  const card = new T.Mesh(new T.PlaneGeometry(.2, .1), new T.MeshLambertMaterial({ emissive: '#2a261c', map: canvasMap(256, 128, c => {
    c.fillStyle = '#e4d8b0'; c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#9c2416'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116)
    c.textAlign = 'center'; c.fillStyle = '#9c2416'
    c.font = 'bold 50px "KaiTi","Noto Serif CJK TC",serif'; c.fillText('\u516c\u7528\u96fb\u8a71', 128, 60)
    c.fillStyle = '#1d140c'; c.font = 'bold 36px "KaiTi","Noto Serif CJK TC",serif'; c.fillText('\u6bcf\u6b21\u4e94\u6beb', 128, 106)
  }) }))
  card.position.set(-.18, .645, .236)
  card.rotation.z = -.025
  g.add(card)
  const tin = new T.MeshStandardMaterial({ color: '#8a2a20', roughness: .4, metalness: .5 })
  rod(g, [.13, .72, .15], [.13, .79, .15], .036, tin, 18)
  box(g, [.13, .791, .15], [.034, .002, .005], '#14100c')
  for (let i = 0; i < 5; i++) rod(g, [.195 + i * .006, .721 + i * .0028, .16 - i * .004], [.195 + i * .006, .724 + i * .0028, .16 - i * .004], .013, '#b89a52', 14)
  rod(g, [-.03, .726, .16], [.07, .726, .2], .0046, '#c9a227', 7)
  wire(g, [[-.03, .726, .16], [-.07, .722, .12], [-.04, .72, .05]], .0012, '#c9b990')
}

// Scissors, a tally slip and an enamel mug beside the wrapping.
export function pieceExtras(g: T.Group) {
  const h = .66, steel = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  for (const s of [-1, 1]) {
    rod(g, [.34, h + .008, .08], [.43, h + .008, .08 + s * .022], .0045, steel, 8)
    const loop = new T.Mesh(new T.TorusGeometry(.019, .0048, 7, 20), new T.MeshStandardMaterial({ color: '#1c1a18', roughness: .5 }))
    loop.rotation.x = Math.PI / 2
    loop.position.set(.323, h + .008, .08 - s * .02)
    g.add(loop)
    rod(g, [.34, h + .008, .08], [.329, h + .008, .08 - s * .014], .0045, steel, 8)
  }
  const mug = new T.MeshStandardMaterial({ color: '#e4e0d0', roughness: .25 })
  rod(g, [-.41, h, .14], [-.41, h + .085, .14], .036, mug, 22)
  rod(g, [-.41, h + .083, .14], [-.41, h + .088, .14], .0375, '#2a4a8a', 22)
  rod(g, [-.41, h + .086, .14], [-.41, h + .089, .14], .031, '#4a2a12', 22)
  wire(g, [[-.444, h + .068, .14], [-.466, h + .052, .14], [-.444, h + .026, .14]], .0052, mug)
  box(g, [-.29, h + .003, .2], [.085, .003, .12], '#e0d6b4').rotation.y = .24
  const r = random(64)
  for (let i = 0; i < 16; i++) box(g, [-.305 + (i % 4) * .016, h + .0052, .165 + Math.floor(i / 4) * .022], [.003, .001, .015], '#2a2420').rotation.y = .24 + (r() - .5) * .3
}

// Two cassettes out of their cases, one with a loop of tape pulled loose.
export function looseTapes(g: T.Group) {
  const spots = [[.2, .09, .16, .5], [-.14, .11, .2, -.7]]
  for (const [i, [x, y, z, turn]] of spots.entries()) {
    const tape = new T.Group()
    box(tape, [0, 0, 0], [.1, .012, .064], i ? '#d8d0b8' : '#2a2a2c')
    box(tape, [0, .0068, -.006], [.082, .002, .036], i ? '#b3271e' : '#e8e0c4')
    for (const s of [-.022, .022]) rod(tape, [s, .006, .008], [s, .0095, .008], .0095, '#14120f', 12)
    tape.position.set(x, y, z)
    tape.rotation.set(.1, turn, i ? -.08 : .12)
    g.add(tape)
  }
  wire(g, [[.19, .092, .19], [.14, .07, .24], [.2, .03, .27], [.3, .02, .22], [.26, .016, .3], [.12, .012, .29]], .0022, '#3a2414')
}
