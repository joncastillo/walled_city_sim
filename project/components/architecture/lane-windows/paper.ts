import * as T from 'three'
import { wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { noise } from './hewn'

// Old newsprint wired up behind the grille window's mesh. Laid out for that window: w by h metres about its
// middle, facing +z, the reveal's foot 13 mm above its lower edge and the mesh no nearer than z = .058.
// The print is columns of made-up strokes. It gives no words, shop or date.

type Sheet = {
  x: number, y: number, wide: number, long: number, lean: number, seed: number
  // The depth it hangs at, and the nearest and furthest it may reach.
  z: number, back: number, front: number
  // How far its free lower corner has rolled forward, as the radius of the roll. None if it lies flat.
  roll?: number
  // The same for an unwired top right corner that has folded over.
  flop?: number
  torn: Torn
}

// Where the outline of a sheet is torn, as shares of the plane it is cut from.
type Torn = { top: number, right: number, foot: number, left: number, slant: number }

// A stroke cluster the size of one character. It reads as print from a step away and as no word close up.
function mark(c: CanvasRenderingContext2D, x: number, y: number, s: number, r: () => number) {
  const n = 4 + Math.floor(r() * 4), t = Math.max(1, s * .1)
  for (let i = 0; i < n; i++) {
    const a = x + Math.floor(r() * 3) * s * .22, b = y + Math.floor(r() * 4) * s * .25, long = s * (.3 + r() * .55)
    if (i % 3 === 0) c.fillRect(a, b, Math.min(long, x + s - a), t)
    else if (i % 3 === 1) c.fillRect(a + s * .15, b, t, Math.min(long, y + s - b))
    else { c.save(); c.translate(a + s * .2, b); c.rotate(r() < .5 ? .75 : -.75); c.fillRect(0, 0, t, long * .5); c.restore() }
  }
}

// One side of a sheet: a heading, decks of upright columns as Chinese papers were set, and one screened picture,
// then years of damp and dust. The torn outline is cut out of it, with a pale furred lip along each tear.
// 'scale' shrinks the canvas for a piece too small or too hidden to need it.
function newsprint(seed: number, torn: Torn, r: () => number, scale = .5) {
  const W = 512, H = 1024
  const map = canvasMap(W * scale, H * scale, c => {
    c.scale(scale, scale)
    c.fillStyle = '#968d76'; c.fillRect(0, 0, W, H)
    const stain = (x: number, y: number, size: number, rgb: string, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 24; i++) stain(i % 2 ? r() * W : r() < .5 ? 0 : W, r() * H, 60 + r() * 150, '118,84,36', .3)
    // Heading in large characters over a rule.
    c.fillStyle = 'rgba(30,27,24,.85)'
    for (let x = 40; x < 440; x += 58) mark(c, x, 44, 50, r)
    c.fillRect(30, 108, 452, 4); c.fillRect(30, 116, 452, 1.5)
    const picture = { x: 52, y: 452, w: 238, h: 176 }
    for (let top = 130; top < 960; top += 164) {
      c.fillStyle = 'rgba(30,27,24,.55)'; c.fillRect(30, top + 154, 452, 1.5)
      // A subheading stands at the right of each deck.
      c.fillStyle = 'rgba(30,27,24,.8)'
      const head = 440 - Math.floor(r() * 3) * 90
      for (let y = top + 6; y < top + 130; y += 30) mark(c, head, y, 26, r)
      for (let x = 466; x > 34; x -= 15) {
        if (x > head - 16 && x < head + 30) continue
        const end = top + (r() < .14 ? 30 + r() * 100 : 146)
        for (let y = top + 4; y < end; y += 12) {
          if (x > picture.x - 14 && x < picture.x + picture.w + 4 && y > picture.y - 14 && y < picture.y + picture.h + 4) continue
          c.fillStyle = 'rgba(30,27,24,' + (.45 + r() * .4) + ')'; mark(c, x, y, 10, r)
        }
      }
    }
    // The picture: soft tones broken into the dots of a coarse screen.
    for (let y = 0; y < picture.h; y += 5) for (let x = (y / 5 % 2) * 2.5; x < picture.w; x += 5) {
      const u = x / picture.w, v = y / picture.h
      const tone = T.MathUtils.clamp(noise(u * 3.2, v * 2.6, seed) * 1.5 - .3 + (v - .5) * .5, .08, 1)
      c.fillStyle = 'rgba(30,27,24,.8)'; c.beginPath(); c.arc(picture.x + x, picture.y + y, tone * 3.1, 0, 7); c.fill()
    }
    // Where it was folded, the fibres have browned and the ink has rubbed away.
    for (const y of [H * .5, H * .76]) {
      c.fillStyle = 'rgba(196,186,158,.5)'; c.fillRect(0, y - 3, W, 4)
      c.fillStyle = 'rgba(70,50,26,.4)'; c.fillRect(0, y + 1, W, 3)
    }
    // Damp has risen and dried, leaving a brown tide line with a wash below it.
    const tide = (x: number) => H * .7 + (noise(x / 90, 2, seed) - .5) * 170 + (noise(x / 18, 5, seed) - .5) * 30
    const line = () => { c.beginPath(); for (let x = 0; x <= W; x += 6) c.lineTo(x, tide(x)) }
    line(); c.lineTo(W, H); c.lineTo(0, H); c.fillStyle = 'rgba(108,76,34,.27)'; c.fill()
    line(); c.strokeStyle = 'rgba(80,50,20,.6)'; c.lineWidth = 4; c.stroke()
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(96,60,24,' + (.15 + r() * .4) + ')'; c.beginPath(); c.arc(r() * W, r() * H, .8 + r() * r() * 6, 0, 7); c.fill() }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(48,38,22,.18)' : 'rgba(224,218,196,.16)'; c.fillRect(r() * W, r() * H, 1 + r() * 4, 1) }
    // Soot settled from the lane, thickest at the head.
    for (let i = 0; i < 9; i++) stain(r() * W, r() * r() * H, 50 + r() * 110, '34,30,24', .3)

    // The outline, clockwise from the head's left end: broad bites, small teeth, then single fibres.
    const ragged = (t: number, k: number, amount: number) =>
      amount * (noise(t * 3.3, k, seed) * .75 + noise(t * 14, k + 3, seed) * .25) + (noise(t * 70, k + 6, seed) - .5) * .018 * Math.min(1, amount * 20)
    const outline: [number, number][] = []
    const corner = 1 - ragged(0, 21, torn.right)
    for (let i = 0; i <= 90; i++) { const u = i / 90 * corner; outline.push([u, ragged(u, 11, torn.top)]) }
    for (let i = 1; i <= 140; i++) {
      // One rip runs in from the torn side.
      const v = i / 140, rip = Math.max(0, 1 - Math.abs(v - .43 - (noise(i, 4, seed) - .5) * .012) / .022) * torn.right
      outline.push([1 - ragged(v, 21, torn.right) - rip, v])
    }
    for (let i = 89; i >= 0; i--) { const u = i / 90; outline.push([u, 1 - torn.slant * u - ragged(u, 31, torn.foot)]) }
    for (let i = 79; i > 0; i--) outline.push([0, i / 80])
    const inside = ([u, v]: [number, number]): [number, number] => [
      Math.max(u, ragged(v, 1, torn.left)) * W,
      T.MathUtils.clamp(v, ragged(u, 11, torn.top), 1 - torn.slant * u - ragged(u, 31, torn.foot)) * H]
    const trace = () => { c.beginPath(); for (const p of outline) c.lineTo(...inside(p)); c.closePath() }
    trace()
    c.strokeStyle = 'rgba(190,181,154,.8)'; c.lineWidth = 9; c.stroke()
    c.globalCompositeOperation = 'destination-in'
    trace(); c.fillStyle = '#000'; c.fill()
    c.globalCompositeOperation = 'source-over'
  })
  return new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, alphaTest: .5, map, bumpMap: map, bumpScale: .4 })
}

export function hangingPaper(o: T.Object3D, w: number, h: number, r: () => number, iron: T.Material, dent: (x: number, y: number) => number) {
  // Once the bend ends, carry the loose paper along the tangent. Clamping the angle alone
  // would collapse all the remaining paper into the last row of the bend.
  const fold = (distance: number, radius: number, limit: number) => {
    const angle = Math.min(limit, distance / radius)
    const tail = distance - radius * angle
    const shift = distance - radius * Math.sin(angle) - tail * Math.cos(angle)
    const depth = radius * (1 - Math.cos(angle)) + tail * Math.sin(angle)
    return { shift, depth }
  }
  const hang = ({ x, y, wide, long, lean, seed, z, back, front, roll = 0, flop = 0, torn }: Sheet) => {
    const g = new T.PlaneGeometry(wide, long, 36, 64), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / wide + .5, v = .5 - p.getY(i) / long
      // Nothing moves where the head is wired.
      const loose = T.MathUtils.smoothstep(v, .06, .3)
      let px = (u - .5) * wide, py = -v * long
      // Broken along its old folds, so each panel tips its own way to the light; then damp cockle over that.
      let pz = -.011 * Math.max(0, 1 - Math.abs(v - .5) / .22) + .008 * Math.max(0, 1 - Math.abs(v - .76) / .16)
      pz += .009 * (u - .35) * Math.sin(v * 4.2) + (noise(u * 3, v * 6, seed) - .5) * .011 + (noise(u * 9, v * 17, seed + 1) - .5) * .0035
      // The torn side has curled away from the damp.
      pz += .012 * Math.max(0, (u - .6) / .4) ** 2
      // Leave room in front of the sheet for the return of each fold, even under the dent.
      const reserve = 2 * Math.max(roll, flop) * T.MathUtils.smoothstep(u, .52, .75)
      pz = Math.min(pz * loose, front - z - reserve)
      px += lean * v * v * long
      // Past a slanting line the free corner rolls forward on itself.
      const past = (u - .78) * wide * .6 + (v - .82) * long * .8
      if (roll && past > 0) {
        const { shift, depth } = fold(past, roll, Math.PI)
        px -= shift * .6; py += shift * .8
        pz += depth
      }
      // With its wire gone, a top corner has folded out and down over the face of the sheet.
      const over = (u - .78) * wide * .6 + (.12 - v) * long * .8
      if (flop && over > 0) {
        const { shift, depth } = fold(over, flop, Math.PI)
        px -= shift * .6; py -= shift * .8
        pz += depth
      }
      p.setXYZ(i, x + px, y + py, T.MathUtils.clamp(z + pz, back, front))
    }
    o.add(new T.Mesh(creased(g), newsprint(seed, torn, r, wide > .15 ? 1 : .5)))
  }

  // The mesh's level wires stand every 22 mm up from 40 mm above the foot: each sheet is tied to one.
  const level = (y: number) => -h / 2 + .04 + Math.round((y + h / 2 - .04) / .022) * .022
  // The wire comes forward through the mesh and hooks over that level wire, wherever the mesh has been knocked to.
  const tie = (x: number, y: number, z: number) => {
    const knock = dent(x, y)
    wire(o, [[x - .004, y - .009, z], [x - .001, y - .004, .066 + knock], [x, y + .0035, .0722 + knock], [x + .002, y + .002, .0745 + knock], [x + .004, y - .004, .0728 + knock]], .0007, iron)
  }
  const big = level(-h * .08), small = level(-h * .2)
  hang({ x: w * .25, y: big + .012, wide: .162, long: .31, lean: -.09, seed: 5, z: .039, back: .031, front: .057, roll: .007, flop: .006,
    torn: { top: .014, right: .2, foot: .09, left: .012, slant: .2 } })
  hang({ x: w * .07, y: small + .01, wide: .11, long: .21, lean: .15, seed: 23, z: .023, back: .016, front: .029,
    torn: { top: .02, right: .12, foot: .1, left: .09, slant: .12 } })
  tie(w * .25 - .055, big, .039); tie(w * .07 - .024, small, .024)
  // A corner left on its wire where another sheet was pulled away.
  hang({ x: -w * .27, y: level(h * .27) + .007, wide: .056, long: .07, lean: .22, seed: 41, z: .046, back: .036, front: .057,
    torn: { top: .04, right: .35, foot: .2, left: .06, slant: .45 } })
  tie(-w * .27 - .012, level(h * .27), .046)

  // Scraps fallen to the foot, crumpled and ragged, each propped where it landed and resting on the reveal.
  const scrap = newsprint(61, { top: .12, right: .2, foot: .12, left: .16, slant: .1 }, r)
  scrap.color.set('#b0a896')
  const floor = -h / 2 + .0134
  const rest = (g: T.BufferGeometry, x: number, z: number) => {
    g.computeBoundingBox()
    const m = new T.Mesh(g, scrap)
    m.position.set(x, floor - g.boundingBox!.min.y, z)
    o.add(m)
  }
  for (const [at, size, lean, turn] of [[.06, .058, -.5, .25], [.22, .07, -.7, -.2], [-.3, .05, -1.15, -.35]]) {
    const g = new T.PlaneGeometry(size, size * .8, 9, 8), p = g.attributes.position, uv = g.attributes.uv
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), n = (s: number, f: number) => noise(x * f + at * 40, y * f, s) - .5
      p.setXYZ(k, x + n(1, 70) * size * .14, y + n(2, 70) * size * .14, n(3, 65) * .016 + n(4, 160) * .005)
      // A piece of the sheet's middle and one torn side.
      uv.setXY(k, .45 + uv.getX(k) * .55, .25 + at * .5 + uv.getY(k) * .2)
    }
    g.rotateZ(turn).rotateX(lean)
    rest(creased(g), w * at, .038)
  }
  // One sheet screwed up and pushed through the mesh: a knot of sharp facets.
  const wad = new T.IcosahedronGeometry(.019, 3), p = wad.attributes.position, uv = wad.attributes.uv
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), k1 = .5 + noise(x * 105 + 9, y * 105, z * 105) * .85 + noise(x * 260, y * 260 + 5, z * 260) * .2
    p.setXYZ(k, x * k1 * 1.15, y * k1 * .8, z * k1 * .8)
    uv.setXY(k, .2 + uv.getX(k) * .55, .25 + uv.getY(k) * .4)
  }
  wad.computeVertexNormals()
  rest(wad, w * .38, .04)
}

// Creases stay sharp and the rest smooth: each corner takes a share of the sheet's soft normal.
function creased(g: T.BufferGeometry) {
  const flat = g.index ? g.toNonIndexed() : g.clone()
  flat.computeVertexNormals()
  g.computeVertexNormals()
  const soft = (g.index ? g.toNonIndexed() : g).attributes.normal, normal = flat.attributes.normal, n = new T.Vector3()
  for (let i = 0; i < normal.count; i++) {
    n.fromBufferAttribute(normal, i).lerp(new T.Vector3().fromBufferAttribute(soft, i), .55).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  g.dispose()
  return flat
}
