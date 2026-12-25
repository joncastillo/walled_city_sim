import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { shopFinish } from '../../../../materials/shop-finish'

// Two shallow drawers hung under the top: box sides on iron runners, a brass cup pull, a keyhole and a paper
// label. The right one has not been pushed quite home. Stall frame.
export function benchDrawers(g: T.Group) {
  const wood = reclaimed(2), front = reclaimed(3), iron = '#3b352c'
  const brass = shopFinish('wornbrass', .34, .75)
  const cupBrass = new T.MeshStandardMaterial({ color: '#9a7c3c', roughness: .36, metalness: .8, side: T.DoubleSide })
  for (const [x, name, out, seed] of [[2.82, '\u96f6\u4ef6', 0, 61], [3.92, '\u5de5\u5177', .014, 67]] as const) {
    const wide = .9, face = -4.652 + out, back = face - .336
    box(g, [x, .736, face - .008], [wide, .1, .016], front)
    for (const s of [-1, 1]) {
      box(g, [x + s * (wide / 2 - .022), .728, (back + face - .016) / 2], [.01, .072, .32], wood)
      // Runner and its two hangers, fixed to the frame while the drawer slides.
      box(g, [x + s * (wide / 2 - .012), .7, -4.83], [.01, .006, .33], iron)
      for (const z of [-4.72, -4.97]) box(g, [x + s * (wide / 2 - .006), .757, z], [.003, .12, .016], iron)
    }
    box(g, [x, .692, (back + face - .016) / 2], [wide - .054, .006, .318], wood)
    box(g, [x, .726, back + .004], [wide - .054, .062, .008], wood)

    const film = new T.Mesh(new T.PlaneGeometry(wide, .1), new T.MeshStandardMaterial(
      { map: handling(seed), transparent: true, depthWrite: false, roughness: .5 }))
    film.position.set(x, .736, face + .0006)
    g.add(film)
    const cup = new T.Mesh(new T.CylinderGeometry(.018, .018, .09, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), cupBrass)
    cup.position.set(x, .736, face + .001)
    g.add(cup)
    for (const s of [-.052, .052]) {
      box(g, [x + s, .745, face + .0015], [.014, .022, .002], brass)
      rod(g, [x + s, .749, face + .0025], [x + s, .749, face + .0045], .0035, brass, 8)
    }
    rod(g, [x - .12, .736, face], [x - .12, .736, face + .003], .009, brass, 14)
    box(g, [x - .12, .733, face + .0033], [.0028, .009, .0006], '#0c0906')
    const slip = shelfTag(name, '\u2022', .09)
    slip.position.set(x + .3, .735, face + .0016)
    slip.rotation.z = x < 3 ? .03 : -.04
    g.add(slip)
  }
}

// Grease where fingers reach for the pull, knocks along the edges and the lower corners rubbed pale.
function handling(seed: number) {
  const r = random(seed)
  return canvasMap(1024, 112, c => {
    const blot = (x: number, y: number, rad: number, tone: string) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, rad)
      fade.addColorStop(0, `rgba(${tone})`)
      fade.addColorStop(1, 'rgba(20,12,5,0)')
      c.fillStyle = fade
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    for (let i = 0; i < 46; i++) blot(512 + (r() - .5) * 190, 30 + r() * 60, 8 + r() * 26, '20,12,5,.24')
    for (let i = 0; i < 24; i++) blot((i % 2) * 1024 + (r() - .5) * 90, 112 - r() * 30, 8 + r() * 20, '206,174,126,.3')
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 3 ? 'rgba(18,10,4,.6)' : 'rgba(212,180,132,.55)'
      c.fillRect(r() * 1024, r() < .5 ? r() * r() * 14 : 112 - r() * r() * 14, 2 + r() * 16, 1 + r() * 3)
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(215,182,136,${.12 + r() * .25})`
      c.fillRect(r() * 1024, r() * 112, 6 + r() * 40, 1)
    }
  })
}
