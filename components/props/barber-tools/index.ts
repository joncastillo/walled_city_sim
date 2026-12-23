import * as T from 'three'
import { rod, wire } from '../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

// The hand tools of a small salon. Each lies on y = 0 with its length along x.
export const toolSteel = () => shopFinish('zinc', .24, .92, '#e4e2da', .25)
export const bakelite = () => shopFinish('castiron', .3, .15, '#4c443e', .3)

/** A flat or bevelled solid from an outline in the x, z plane, standing on y = 0. */
function slab(outline: [number, number][], thick: number, material: T.Material, bevel = 0) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: thick - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, bevel, 0)
  return new T.Mesh(geometry, material)
}

/** An electric hair clipper: waisted bakelite body, steel comb blade, taper lever and flex. */
export function clipper(flex: [number, number, number][] = []) {
  const g = new T.Group(), steel = toolSteel(), body = bakelite()
  g.add(slab([[-.07, -.015], [-.055, -.021], [-.02, -.019], [.015, -.024], [.055, -.026], [.063, -.022],
    [.063, .022], [.055, .026], [.015, .024], [-.02, .019], [-.055, .021], [-.07, .015]], .044, body, .01))
  const plate = slab([[.058, -.024], [.084, -.024], [.084, .024], [.058, .024]], .007, steel, .0012)
  plate.position.y = .012
  g.add(plate)
  for (let i = 0; i < 19; i++) {
    const z = -.0225 + i * .0025
    const tooth = slab([[.083, z - .0008], [.097, z - .0002], [.097, z + .0002], [.083, z + .0008]], .0025, steel)
    tooth.position.y = .013
    g.add(tooth)
  }
  for (const z of [-.012, .012]) rod(g, [.069, .019, z], [.069, .0215, z], .0035, steel, 10)
  // Name plate, switch and the taper lever on the side.
  const badge = slab([[-.012, -.008], [.026, -.008], [.026, .008], [-.012, .008]], .0015, shopFinish('oldbrass', .35, .8), .0003)
  badge.position.y = .0435
  g.add(badge)
  rod(g, [-.042, .042, 0], [-.042, .049, 0], .006, shopFinish('castiron', .4, .2, '#d0584a', .3), 12)
  rod(g, [.03, .024, .024], [.03, .024, .031], .006, steel, 10)
  rod(g, [.03, .024, .03], [-.004, .024, .037], .0028, steel, 8)
  rod(g, [-.068, .022, 0], [-.092, .02, 0], .0075, body, 10)
  if (flex.length) wire(g, [[-.09, .02, 0], ...flex], .0038, '#1c1b19')
  return g
}

/** Celluloid and vulcanite for combs. */
export const combFinish = (tint: 'black' | 'tortoise' | 'amber' | 'red') => tint === 'black' ? shopFinish('castiron', .24, .1, '#17161a', .15)
  : tint === 'amber' ? shopFinish('manila', .22, 0, '#ffc445', .15)
  : tint === 'red' ? shopFinish('rosewood', .2, 0, '#ff6a55', .15) : shopFinish('manila', .2, 0, '#8a5526', .15)

/** A flat dressing comb, wide teeth at one end and fine at the other. Its spine runs along x. */
export function comb(material: T.Material, length = .19, width = .034, thick = .004) {
  const g = new T.Group(), half = length / 2, root = -width * .08, tip = width / 2
  const outline: [number, number][] = [[-half, root], [-half, -width / 2 + .004], [-half + .004, -width / 2], [half - .004, -width / 2], [half, -width / 2 + .004], [half, tip - .002]]
  for (let x = half - .007; x > -half + .006;) {
    const pitch = x > 0 ? .0062 : .0038, tooth = pitch * .55
    outline.push([x + .003, tip - .002], [x + .003 - tooth * .25, tip], [x + .003 - tooth * .75, tip], [x + .003 - tooth, tip - .003], [x + .003 - tooth, root], [x + .003 - pitch, root], [x + .003 - pitch, tip - .003])
    x -= pitch
  }
  outline.push([-half + .004, tip])
  g.add(slab(outline, thick, material, thick * .2))
  return g
}

/** A hand mirror laid face down: chased brass back, rolled rim and turned wooden handle. */
export function handMirror() {
  const g = new T.Group()
  const brass = shopFinish('oldbrass', .3, .85, '#e2c686', .7), wood = shopFinish('rosewood', .3, 0, '#b98a68', .5)
  const back = new T.Mesh(new T.LatheGeometry([[0, 0], [.058, 0], [.062, .003], [.062, .006], [.059, .01], [.055, .0095], [.052, .0075], [.03, .012], [.018, .0125], [.016, .011], [0, .0135]]
    .map(([r, y]) => new T.Vector2(r, y)), 48), brass)
  g.add(back)
  const ring = (radius: number, tube: number, y: number) => {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 48), brass)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = y
    g.add(mesh)
  }
  ring(.06, .0022, .007)
  ring(.038, .0014, .011)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    const bead = new T.Mesh(new T.SphereGeometry(.0028, 8, 6), brass)
    bead.position.set(Math.cos(a) * .046, .0092, Math.sin(a) * .046)
    g.add(bead)
  }
  const grip = new T.Mesh(new T.LatheGeometry([[0, 0], [.009, 0], [.011, .008], [.007, .02], [.0085, .045], [.0105, .068], [.009, .08], [0, .085]]
    .map(([r, y]) => new T.Vector2(r, y)), 20), wood)
  grip.rotation.x = Math.PI / 2
  grip.position.set(0, .0085, .068)
  g.add(grip)
  rod(g, [0, .0075, .056], [0, .008, .07], .0085, brass, 14)
  return g
}
