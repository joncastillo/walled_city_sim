import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { slatCrate } from '../../props/slat-crate'
import { good } from '../../retail/goods'
import { paperLabel } from '../../retail/goods/labels'

// The one thing each stall has that its neighbours do not. Metres, customers at -Z.
const matte = (color: string, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

// Two crates of empties waiting to go back to the bottler, about the floor origin.
export function empties(seed: number) {
  const g = new T.Group(), r = random(seed * 29 + 3)
  const print = paperLabel({ name: '\u6c7d\u6c34', caption: 'SODA', ink: '#1f4a6a', paper: '#e8e0c4', accent: '#c9741f' }, seed)
  for (let level = 0; level < 2; level++) {
    const crate = slatCrate(.42, .2, .34, seed + level)
    crate.position.y = level * .2
    crate.rotation.y = (r() - .5) * .25
    g.add(crate)
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if (r() > .2)
    good(g, 'soda', [-.13 + i * .087, .22, -.09 + j * .09], r() * 6.3, { Print: print }, [.9, .9, .9])
  return g
}

// A hand of bananas tied by its stalk to the awning rail at `top`.
export function bananas(x: number, top: number, z: number, seed: number) {
  const g = new T.Group(), r = random(seed * 43 + 1)
  const stalk = matte('#6a5a2a', .9), tip = matte('#2a1c0c', .9)
  const skins = ['#d9b42c', '#c9a828', '#e0c040', '#a8a234'].map(c => matte(c, .55))
  wire(g, [[x, top, z], [x + .004, top - .2, z], [x, top - .42, z]], .0035, matte('#8a7448', 1))
  rod(g, [x, top - .4, z], [x, top - .6, z], .016, stalk, 10)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + row * .35, y = top - .44 - row * .055
    const out = (k: number, up: number): XYZ => [x + Math.cos(a) * k, y + up, z + Math.sin(a) * k]
    const curve = new T.CatmullRomCurve3([out(.015, 0), out(.06, -.028), out(.085 + r() * .008, -.008), out(.09 + r() * .01, .04)].map(p => new T.Vector3(...p)))
    const geometry = new T.TubeGeometry(curve, 16, .017, 7)
    // Swell the middle and draw the ends in.
    const at = geometry.attributes.position, ring = 8
    for (let k = 0; k < at.count; k++) {
      const t = Math.floor(k / ring) / 16, centre = curve.getPointAt(t), fat = .3 + .7 * Math.sin(Math.PI * (.08 + t * .84))
      at.setXYZ(k, centre.x + (at.getX(k) - centre.x) * fat, centre.y + (at.getY(k) - centre.y) * fat, centre.z + (at.getZ(k) - centre.z) * fat)
    }
    geometry.computeVertexNormals()
    g.add(new T.Mesh(geometry, skins[Math.floor(r() * skins.length)]))
    const end = out(.091, .043)
    rod(g, out(.09, .035), end, .0055, tip, 6)
  }
  return g
}

// An enamel basin of water on the ground with bottles standing in it to keep cool.
export function coolingBasin(seed: number) {
  const g = new T.Group(), r = random(seed * 53 + 7)
  const profile = [[0, 0], [.19, 0], [.27, .13], [.285, .136], [.272, .14], [.255, .128], [.182, .012], [0, .012]].map(([a, b]) => new T.Vector2(a, b))
  g.add(new T.Mesh(new T.LatheGeometry(profile, 36), matte('#e2ded0', .22)))
  const rim = new T.Mesh(new T.TorusGeometry(.278, .008, 8, 40), matte('#213c6a', .25))
  rim.rotation.x = Math.PI / 2
  rim.position.y = .138
  g.add(rim)
  const print = paperLabel({ name: '\u6c7d\u6c34', caption: 'SODA', ink: '#1f4a6a', paper: '#e8e0c4', accent: '#c9741f' }, seed)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, k = .045 + (i % 3) * .06
    good(g, 'soda', [Math.cos(a) * k, .015, Math.sin(a) * k], r() * 6.3, { Print: print }, [.85, .85, .85])
  }
  const water = new T.Mesh(new T.CircleGeometry(.235, 36), new T.MeshStandardMaterial({ color: '#9fb4ae', roughness: .06, metalness: .1, transparent: true, opacity: .42, depthWrite: false }))
  water.rotation.x = -Math.PI / 2
  water.position.y = .092
  g.add(water)
  return g
}
