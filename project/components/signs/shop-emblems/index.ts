import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Things a shop fixes to its name board so the trade reads before the words do. Each is added to a board of
// the given face size, in the board's frame: centred on the face, looking along +Z. Metres.
const matte = (color: string, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

// The herbalist's bottle gourd, hung by a red cord from an iron arm at one end.
export function gourd(g: T.Group, width: number, height: number, side = -1) {
  const skin = matte('#b8823a', .42), red = matte('#96241c', .9), x = side * (width / 2 + .2), top = height * .34
  rod(g, [side * width / 2, top + .09, .03], [x + side * .02, top + .09, .08], .009, aged('#4a4034'), 8)
  wire(g, [[x, top + .09, .08], [x + .006, top + .03, .085], [x, top - .02, .08]], .004, red)
  const profile = [[0, 0], [.055, .012], [.095, .06], [.098, .1], [.075, .15], [.034, .178], [.03, .19], [.055, .215],
    [.058, .245], [.038, .28], [.012, .295], [.01, .33], [0, .332]].map(([r, y]) => new T.Vector2(r, y))
  const body = new T.Mesh(new T.LatheGeometry(profile, 24), skin)
  body.position.set(x, top - .35, .08)
  g.add(body)
  // A cord tied round the waist with a tassel.
  const waist = new T.Mesh(new T.TorusGeometry(.033, .006, 6, 20), red)
  waist.position.set(x, top - .165, .08); waist.rotation.x = Math.PI / 2
  g.add(waist)
  const r = random(18)
  for (let i = 0; i < 14; i++) {
    const a = (r() - .5) * .05
    wire(g, [[x + .03, top - .166, .105], [x + .05 + a * .3, top - .22, .115], [x + .045 + a, top - .3 - r() * .03, .11 + (r() - .5) * .03]], .0022, red)
  }
}

// Two goose-neck lamps in enamel shades, reaching out to light the board after dark.
export function gooseLamps(g: T.Group, width: number, height: number) {
  const iron = aged('#3c352c'), shade = matte('#2f4a3c', .3, .35), inside = matte('#e8e2cc', .35)
  for (const s of [-1, 1]) {
    const x = s * width * .26, y = height / 2
    const neck: XYZ[] = [[x, y + .03, .02], [x, y + .22, .07], [x, y + .29, .22], [x, y + .22, .34], [x, y + .15, .36]]
    wire(g, neck, .011, iron)
    box(g, [x, y + .045, .02], [.05, .07, .03], iron)
    const hood = new T.Group()
    hood.position.set(x, y + .13, .355)
    hood.rotation.x = .5
    hood.add(new T.Mesh(new T.ConeGeometry(.095, .085, 20, 1, true), shade))
    const lining = new T.Mesh(new T.ConeGeometry(.088, .078, 20, 1, true), inside)
    lining.geometry.scale(-1, 1, 1)
    lining.position.y = -.004
    hood.add(lining)
    const bulb = new T.Mesh(new T.SphereGeometry(.026, 10, 8), matte('#d8d2b8', .15))
    bulb.position.y = -.038
    hood.add(bulb)
    g.add(hood)
  }
}

// Gilded beading round the face with a boss at each corner, as on a herb merchant's lacquered board.
export function gilding(g: T.Group, width: number, height: number) {
  const gold = matte('#b8923e', .34, .75), w = width / 2 - .035, h = height / 2 - .035
  for (const s of [-1, 1]) {
    rod(g, [-w, s * h, .037], [w, s * h, .037], .01, gold, 10)
    rod(g, [s * w, -h, .037], [s * w, h, .037], .01, gold, 10)
    for (const t of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2
        const petal = new T.Mesh(new T.SphereGeometry(.017, 10, 8), gold)
        petal.position.set(s * w + Math.cos(a) * .022, t * h + Math.sin(a) * .022, .04)
        petal.scale.z = .45
        g.add(petal)
      }
      rod(g, [s * w, t * h, .037], [s * w, t * h, .056], .012, gold, 10)
    }
  }
}

// Brooms and a feather duster hung under the sundries shop's board for passers-by to see.
export function brooms(g: T.Group, width: number, height: number) {
  const straw = matte('#b99a56', .95), cane = matte('#8a6a3c', .7), red = matte('#8e2a20', .9), r = random(6)
  const y = -height / 2 - .03
  rod(g, [-width * .46, y, .07], [-width * .12, y, .07], .008, aged('#4a4034'), 8)
  for (const x of [-width * .46, -width * .12]) rod(g, [x, y, .07], [x, y + .05, .01], .006, aged('#4a4034'), 6)
  for (const [i, x] of [-width * .41, -width * .29].entries()) {
    wire(g, [[x, y, .07], [x + .008, y - .035, .085], [x, y - .06, .08]], .003, cane)
    rod(g, [x, y - .06, .08], [x, y - .2, .08], .013, cane, 8)
    for (let k = 0; k < 90; k++) {
      // The straw is bound tight at the neck and fans out below.
      const u = r() - .5, long = .24 + r() * .06 - Math.abs(u) * .06
      wire(g, [[x + u * .025, y - .19, .08 + (r() - .5) * .024], [x + u * .1, y - .27, .08 + (r() - .5) * .04], [x + u * (.19 + i * .03), y - .19 - long, .08 + (r() - .5) * .045]], .0024, straw)
    }
    for (const at of [.2, .235]) {
      const tie = new T.Mesh(new T.TorusGeometry(.02 + (at - .2) * .3, .005, 6, 14), red)
      tie.position.set(x, y - at, .08); tie.rotation.x = Math.PI / 2; tie.scale.y = .7
      g.add(tie)
    }
  }
  const dx = -width * .17
  rod(g, [dx, y - .02, .08], [dx, y - .25, .08], .007, cane, 8)
  const plumes = ['#3a2a1e', '#7a3f22', '#c9b48a'].map(c => matte(c, .9))
  for (let k = 0; k < 110; k++) {
    const a = r() * Math.PI * 2, t = r(), at = y - .23 - t * .2, reach = .025 + .04 * Math.sin(t * 3)
    wire(g, [[dx, at + .05, .08], [dx + Math.cos(a) * reach, at, .08 + Math.sin(a) * reach], [dx + Math.cos(a) * reach * 1.3, at - .05, .08 + Math.sin(a) * reach * 1.2]], .0026, plumes[k % 3])
  }
}

// A tin teapot, the cafe's sign to anyone who cannot read it, hung from an arm at one end.
export function teapot(g: T.Group, width: number, height: number, side = -1) {
  const enamel = matte('#2f5c52', .3, .35), trim = matte('#b8aa84', .35, .6), x = side * (width / 2 + .24), y = -height * .14
  rod(g, [side * width / 2, height * .38, .03], [x + side * .02, height * .38, .09], .009, aged('#4a4034'), 8)
  wire(g, [[x, height * .38, .09], [x, y + .24, .09]], .003, trim)
  const profile = [[0, -.11], [.085, -.105], [.135, -.05], [.14, .02], [.105, .085], [.05, .11], [.045, .12], [0, .125]].map(([r, v]) => new T.Vector2(r, v))
  const body = new T.Mesh(new T.LatheGeometry(profile, 24), enamel)
  body.position.set(x, y, .09)
  g.add(body)
  wire(g, [[x + .12, y - .04, .09], [x + .19, y + .01, .09], [x + .22, y + .09, .09], [x + .25, y + .1, .09]], .018, enamel)
  wire(g, [[x - .1, y + .08, .09], [x - .09, y + .19, .09], [x, y + .235, .09], [x + .09, y + .19, .09], [x + .1, y + .08, .09]], .009, trim)
  rod(g, [x, y + .12, .09], [x, y + .155, .09], .016, trim, 10)
  for (const v of [-.05, .06]) {
    const band = new T.Mesh(new T.TorusGeometry(v < 0 ? .134 : .122, .0045, 6, 28), trim)
    band.position.set(x, y + v, .09)
    band.rotation.x = Math.PI / 2
    g.add(band)
  }
}

// Strings of packets and a net of dried goods hung under a general store's board.
export function hungPackets(g: T.Group, width: number, height: number) {
  const r = random(88), y = -height / 2 - .035, cord = matte('#c9b98c', .9)
  const prints = ['#b4423a', '#d8a43a', '#3d6a8f', '#e6e0cc', '#4f7a5a'].map(c => matte(c, .35, .1))
  rod(g, [width * .08, y, .07], [width * .47, y, .07], .007, aged('#4a4034'), 8)
  for (const x of [width * .08, width * .47]) rod(g, [x, y, .07], [x, y + .05, .01], .006, aged('#4a4034'), 6)
  for (let i = 0; i < 5; i++) {
    const x = width * (.11 + i * .085), n = 3 + Math.floor(r() * 3), ink = Math.floor(r() * 5)
    wire(g, [[x, y, .07], [x, y - .05 - n * .085, .075]], .0022, cord)
    for (let k = 0; k < n; k++) {
      // A pillow of printed cellophane, pinched flat at its two sealed edges.
      const pillow = new T.BoxGeometry(.066 + r() * .012, .072, .022, 4, 6, 1), at = pillow.attributes.position
      for (let v = 0; v < at.count; v++) {
        const u = at.getX(v) / .04, h = at.getY(v) / .036
        at.setZ(v, at.getZ(v) * Math.max(.12, (1 - h ** 4) * (1 - .5 * u * u)) + .0016 * Math.sin(u * 9 + h * 7))
      }
      pillow.computeVertexNormals()
      const packet = new T.Mesh(pillow, prints[(ink + (r() < .2 ? 1 : 0)) % 5])
      packet.position.set(x + (r() - .5) * .016, y - .07 - k * .082, .078)
      packet.rotation.set((r() - .5) * .3, (r() - .5) * .7, (r() - .5) * .5)
      g.add(packet)
      box(g, [x, y - .032 - k * .082, .08], [.05, .012, .008], '#d8d2bc')
    }
  }
}
