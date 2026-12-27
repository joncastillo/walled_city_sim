import * as T from 'three'
import { box, drum, place, random } from '../../../world/kowloon/studies/shops/kit'
import { person } from '../../characters/people'

// The wall behind a sewing row: shelves of rolled and folded stock, hung shears and patterns. Runs along X, back at z 0.
export function sewingWall(length = 2.6) {
  const g = new T.Group(), r = random(808)
  const wood = new T.MeshStandardMaterial({ color: '#5a3c24', roughness: .85 }), iron = new T.MeshStandardMaterial({ color: '#2a2824', metalness: .5, roughness: .5 })
  const stock = ['#c8bfa8', '#5f7488', '#8a4a3a', '#77755e', '#d8d0bc', '#a8843c'].map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
  for (const [y, from, to] of [[1.45, -.5, -.08], [1.78, -.46, .5], [1.28, .12, .5]]) {
    box(g, [(from + to) / 2 * length, y, .11], [(to - from) * length, .024, .22], wood)
    for (let x = from * length + .1; x < to * length - .08; x += .17) {
      const stuff = stock[Math.floor(r() * stock.length)]
      if (r() < .45) place(g, new T.Mesh(new T.SphereGeometry(.085, 12, 8), stuff), x, y + .07, .11).scale.set(1, .72, .9)
      else for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) box(g, [x, y + .045 + i * .065, .11], [.15, .062, .18], stuff)
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = (r() - .5) * length * .95, y = .95 + r() * .35
    box(g, [x, y, .015], [.03 + r() * .08, .14 + r() * .18, .02], i % 3 ? stock[i % stock.length] : iron).rotation.z = (r() - .5) * .3
  }
  return g
}

// A woman on a stool at the machine, hands on the work. Same origin as the machine; she sits on its +Z side.
// Call loadPeople and loadCrowd first.
export function sewingWorker(which = 0, seat = true) {
  const g = new T.Group(), stool = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })
  if (seat) drum(g, .12, 0, .46, .14, .44, stool, stool)
  const her = person('clerk', { top: which ? '#b06a44' : '#c4885a', bottom: '#33332f' })
  her.model.userData.live = true
  // The rig faces -Z. Place the clerk on the .44 m stool facing the machine.
  her.model.position.set(.12, -.291, .46)
  g.add(her.model)
  const { bones } = her
  bones.hipL.rotation.x = bones.hipR.rotation.x = 1.35
  bones.kneeL.rotation.x = bones.kneeR.rotation.x = -1.35
  bones.torso.rotation.x = -.3
  bones.head.rotation.x = -.22
  her.model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    her.reach(side, g.localToWorld(new T.Vector3(side === 'L' ? -.18 : .13, .83, .1)))
    her.close(side, .4)
  }
  her.update(0, .5)
  return g
}
