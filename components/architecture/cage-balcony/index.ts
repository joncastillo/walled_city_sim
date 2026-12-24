import * as T from 'three'
import { random } from '../../../engine/objects'
import { shirtShape, trousersShape } from '../../household/washing/garments'
import { canvasMap } from '../../../materials/canvas-map'
import { brokenEdge, hungBag } from './shapes'
import { sleepingCat } from './cat'

// Flat tenement fronts with their own doors and windows, and the cage balconies households welded on later
// (P41, P42, P44). Everything is instanced, one mesh for each shape and tap name, so a whole street front costs a
// handful of draw calls. Build in the frame of the parent: the front looks toward -z and `wall` is its face.
export type Span = { x: number, y: number, wall: number, width: number, seed: number }

const paints = ['#4f8576', '#4f8576', '#5d8660', '#46708c', '#b3ae9c', '#7a4a34', '#3d3b35']
const doors = ['#3f6f78', '#4a7f86', '#5b7f68', '#46607f', '#c9c3b0', '#7a4636', '#8c6a46']
const cloths = ['#dedbc8', '#e8e4da', '#c9372c', '#2f4a78', '#33465a', '#e2b33a', '#c98a86', '#6f8a80', '#8a8478']
const boards = ['#8a6c48', '#a88a60', '#c6bfae', '#6c6a62', '#7a5638', '#9a9c96']
const walls = ['#b9b09a', '#a9a48f', '#8fa095', '#c2b191', '#98958a']

type Kind = 'iron' | 'bar' | 'front' | 'cut' | 'rubble' | 'cloth' | 'shirt' | 'trousers' | 'stripe' | 'strung-shirt' | 'strung-trousers' | 'strung-cloth' | 'pane' | 'panel' | 'panel2' | 'hood' | 'scroll' | 'pot' | 'leaf' | 'pipe' | 'elbow' | 'clamp' | 'cat' | 'bag' | 'line' | 'stain'

export function cageFronts({ low = false, rust = .35 }: { low?: boolean, rust?: number } = {}) {
  const lists = new Map<Kind, { matrix: T.Matrix4, color: T.Color }[]>()
  const dummy = new T.Object3D()
  // The face being dressed, as a turn about the vertical. Everything placed afterwards is turned with it.
  const turned = new T.Matrix4()
  const turn = (angle: number) => { turned.makeRotationY(angle) }
  const put = (kind: Kind, color: string | T.Color, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) => {
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(rx, ry, rz); dummy.updateMatrix()
    let list = lists.get(kind)
    if (!list) lists.set(kind, list = [])
    list.push({ matrix: turned.clone().multiply(dummy.matrix), color: new T.Color(color) })
  }
  const kit = (seed: number) => {
    const r = random(seed)
    for (let i = 0; i < 4; i++) r()
    const pick = <V>(list: readonly V[]) => list[Math.floor(r() * list.length)]
    return { r, pick }
  }

  /** The flat front of one bay on one floor: render, doors, windows and the odd later hole. */
  function facade({ x, y, wall, width, seed }: Span, { door = false, doorAt = 0 } = {}) {
    const { r, pick } = kit(seed + 11)
    // z counts out from the wall toward the street.
    const at = (kind: Kind, c: string, dx: number, dy: number, out: number, w: number, h: number, d: number, rz = 0) => put(kind, c, x + dx, y + dy, wall - out, w, h, d, 0, 0, rz)
    const cut = r() < .24
    const render = pick(walls)
    const window = (dx: number, sill: number, w: number, h: number, later: boolean) => {
      const frame = later ? pick(['#8c5a3c', '#c6bfae', '#4a6a58']) : '#77786a'
      const kind: Kind = later ? 'cut' : 'front'
      if (later) {
        // broken render round a hole knocked through, and its bare lintel
        for (let i = 0; i < (low ? 4 : 18); i++) {
          // Along head and sill, then down both jambs, overlapping so the render reads as one torn edge.
          const jamb = i > 9, along = (r() - .5), tone = pick(['#77705f', '#9a9283', '#7d4a38', render])
          // Jamb lumps are spaced down each side so no length of the edge is left bare.
          const down = (Math.floor((i - 10) / 2) + .5) / 4 - .5 + along * .14
          const px = jamb ? (i % 2 ? 1 : -1) * (w / 2 + .1) + (r() - .5) * .04 : along * (w + .16)
          const py = jamb ? sill + (down + .5) * h : sill + (i % 2 ? h + .065 : -.065) + (r() - .5) * .04
          at('rubble', tone, dx + px, py, .018, jamb ? .08 + r() * .07 : .14 + r() * .2, jamb ? .14 + r() * .22 : .07 + r() * .08, .05, (r() - .5) * .4)
        }
        // the torn jambs show the mortar bed and brick ends behind the render
        if (!low) for (const side of [-1, 1]) {
          at('cut', '#857c6c', dx + side * (w / 2 + .09), sill + h / 2, .002, .12, h + .1, .004)
          for (let k = 0; k * .075 < h - .02; k++)
            at('cut', ['#8a4a36', '#7a3f30', '#94593f'][(k + side + 3) % 3], dx + side * (w / 2 + .072 + (k % 2) * .016), sill + .035 + k * .075, .007, .072 + (k % 2) * .03, .058, .014)
        }
        at('cut', '#8d8a80', dx + .03, sill + h + .09, .03, w + .26, .11, .06)
      }
      at(kind, frame, dx, sill + h / 2, .012, w + .08, h + .08, .024)
      at(kind, pick(['#232a2a', '#33403f', '#1c2122', '#596360', '#6b624c']), dx, sill + h / 2, .022, w, h, .012)
      if (!low) for (let i = 1; i < Math.round(w / .28); i++) at(kind, frame, dx - w / 2 + i * w / Math.round(w / .28), sill + h / 2, .032, .03, h, .01)
      at(kind, frame, dx, sill + h * .68, .032, w, .03, .01)
      at(kind, '#8d877a', dx, sill - .05, .05, w + .14, .06, .1)
      if (low) return
      const fit = r()
      if (fit < .4) {
        // A tin hood on two stays, rusting from its lip.
        const tin = pick(['#8d9088', '#6f7f78', '#8a6a50']), top = y + sill + h + .17
        put('front', tin, x + dx, top, wall - .19, w + .24, .014, .38, -.42)
        for (let k = -w / 2 - .09; k <= w / 2 + .1; k += .075) put('front', tin, x + dx + k, top + .012, wall - .19, .026, .014, .38, -.42)
        for (const s of [-1, 1]) put('front', '#3a2c22', x + dx + s * (w / 2 + .06), top - .12, wall - .16, .018, .018, .36, .5)
      }
      if (fit > .68) {
        // A window air conditioner on angle brackets, weeping down the wall.
        const ax = dx + (r() - .5) * (w - .56), shell = pick(['#c4c1b2', '#a9a99c', '#b8ab8e'])
        at('front', shell, ax, sill + .19, .2, .54, .34, .34)
        for (let k = 0; k < 6; k++) at('front', '#55574f', ax, sill + .07 + k * .048, .373, .46, .014, .008)
        for (const s of [-1, 1]) at('front', '#3a2c22', ax + s * .22, sill - .01, .18, .03, .035, .34)
        for (let k = 0; k < 4; k++) { const long = .2 + r() * .6; at('front', pick(['#4a4038', '#6b4a30']), ax + (r() - .5) * .4, sill - .08 - long / 2, .003 + k * .001, .02 + r() * .04, long, .002) }
      }
    }
    if (!door && r() < .7) {
      // A glazed band across the whole bay over a painted parapet panel, casements left open, washing below (P44).
      const w = width - .26, sill = .98 + r() * .1, h = 1.14 + r() * .26
      const frame = pick(['#6f9088', '#54718a', '#8c5a3c', '#c6bfae', '#77786a'])
      at('front', '#1c2122', 0, sill + h / 2, .012, w, h, .012)
      const panes = Math.round(w / (low ? .48 : .27))
      // Each light is divided into three rows of small panes, mostly old glass with a few papered or boarded.
      const glass = pick(['#48586a', '#566670', '#647078'])
      for (let i = 0; i < panes; i++) {
        const dx = -w / 2 + (i + .5) * w / panes, pw = w / panes - .03
        for (let k = 0; k < 3; k++) {
          const fill = r()
          at('pane', fill < .2 ? pick(['#d9d6c8', '#c9c2ae', '#d4cfbc', '#8a6c48']) : fill < .23 ? '#1c2122' : new T.Color(glass).offsetHSL(0, 0, (r() - .5) * .14).offsetHSL(0, 0, .12).getStyle(), dx, sill + (k + .5) * h / 3, .022, pw, h / 3 - .012, .008)
          if (!low) at('front', frame, dx, sill + (k + .5) * h / 3, .029, pw, .011, .006)
        }
        if (!low && r() < .12) put('front', frame, x + dx - pw / 2, y + sill + h * .34, wall - .15, .022, h * .66, pw, 0, (r() - .5) * .9)
      }
      for (let i = 0; i <= panes; i++) at('front', frame, -w / 2 + i * w / panes, sill + h / 2, .036, i % 2 ? .02 : .038, h, .02)
      for (const py of [0, h / 3, h * 2 / 3, h]) at('front', frame, 0, sill + py, .04, w + .05, .03, .026)
      if (!low) {
        // Rust on the frame, and one light swung open on a dim room with things hung inside.
        for (let i = 0; i < 40; i++) at('front', pick(['#7a4c2c', '#5c3a24', '#3c2e24']), -w / 2 + Math.floor(r() * (panes + 1)) * w / panes, sill + r() * h, .048, .022, .02 + r() * r() * .16, .002)
        const ox = -w / 2 + (1.5 + Math.floor(r() * Math.max(1, panes - 3))) * w / panes, ow = w / panes - .03
        at('front', '#15130f', ox, sill + h / 3, .046, ow, h * .62, .004)
        for (let i = 0; i < 12; i++) at('front', pick(['#b9b6a6', '#8a3a30', '#3f6a78', '#6b5a44', '#c9a24a']), ox + (r() - .5) * ow * .8, sill + .06 + r() * h * .55, .05, .02 + r() * .06, .03 + r() * .14, .003, (r() - .5) * .3)
        // The corrugated hood above has rusted and its lip is eaten ragged; two straps hold it.
        at('hood', pick(['#8d8a80', '#8a7260', '#6f7470']), (r() - .5) * .04, sill + h + .15, .02, w + .18, .15, .24, (r() - .5) * .012)
        for (const s of [-.36, .36]) at('front', '#3a2c22', s * w, sill + h + .085, .13, .016, .012, .2)
        at('front', '#1a1714', 0, sill + h + .03, .019, w + .1, .1, .006)
      }
      if (!low) {
        // Concrete jambs and a drip sill give the opening depth, and one casement hangs open on its stay.
        for (const s of [-1, 1]) at('front', '#8d877a', s * (w / 2 + .055), sill + h / 2, .06, .07, h + .08, .12)
        at('front', '#9a9486', 0, sill - .025, .12, w + .22, .05, .2)
        for (let i = 0; i < 9; i++) { const sh = .08 + r() * r() * .3; at('front', pick(['#5a5347', '#6b4a30']), (r() - .5) * w, sill - .05 - sh / 2, .222, .012 + r() * .03, sh, .002) }
        if (r() < .4) {
          const side = r() < .5 ? -1 : 1, leaf = w / panes, open = .5 + r() * .5, hx = x + side * w / 2
          const cx = hx - side * Math.cos(open) * leaf / 2, cz = wall - .06 - Math.sin(open) * leaf / 2
          put('front', '#4d6068', cx, y + sill + h / 2, cz, leaf - .03, h - .06, .008, 0, -side * open)
          for (const py of [.02, h / 2, h - .02]) put('front', frame, cx, y + sill + py, cz, leaf, .03, .028, 0, -side * open)
          for (const e of [-1, 1]) put('front', frame, cx + e * Math.cos(open) * leaf / 2, y + sill + h / 2, cz + e * side * -side * Math.sin(open) * leaf / 2 * side, .028, h, .028, 0, -side * open)
        }
      }
      const panel = pick(['#93bdae', '#93bdae', '#93bdae', '#93bdae', '#a8603c', '#c2b7a0', '#8f9a92', '#b6a06a'])
      // A painted steel sheet: rust bleeds up from its foot and down from the sill, seams and screw heads show.
      at(r() < .5 ? 'panel' : 'panel2', panel, 0, sill - .34, .05, w + .1, .56, .1)
      if (!low) {
        for (let i = 1; i < 4; i++) at('front', '#6a6a62', -w / 2 + i * w / 4, sill - .34, .102, .014, .56, .006)
        for (let i = 0; i <= 8; i++) for (const py of [-.1, -.59]) at('front', '#5c4434', -w / 2 + .02 + i * (w - .04) / 8, sill + py, .103, .016, .016, .008)
        at('front', '#8d877a', 0, sill - .06, .075, w + .16, .05, .15)
      }
      at('front', '#8d877a', 0, sill + h + .12, .11, w + .2, .06, .22)
      if (r() < .22) {
        at('front', '#a89466', 0, sill - .1, .34, w * .9, .022, .022)
        for (const s of [-.42, .42]) at('front', '#4a3a2c', s * w, sill - .1, .22, .025, .025, .26)
        for (let i = 0, n = 3 + Math.floor(r() * 5); i < n; i++) { const ch = .3 + r() * .45; put('cloth', pick(cloths), x + (r() - .5) * (w * .84), y + sill - .11 - ch / 2, wall - .35, .15 + r() * .2, ch, 1, 0, (r() - .5) * .4) }
      }
      return
    }
    if (!door) {
      for (let i = 0; i < 2; i++) window((i - .5) * width * .46 + (r() - .5) * .14, .85 + r() * .15, .75 + r() * .4, 1.05 + r() * .35, i === 1 && cut)
      if (r() < .3) {
        const ax = (r() - .5) * width * .5
        at('front', '#a4a393', ax, .5, .15, .62, .38, .3)
        for (let j = 0; j < 4; j++) at('front', '#5a5c51', ax, .39 + j * .07, .305, .52, .016, .012)
      }
      return
    }
    // The door the balcony is walked out through, its sill level with the slab.
    const dw = cut ? .7 + r() * .4 : .84, dh = cut ? 1.8 + r() * .3 : 2.02, dx = doorAt * (width / 2 - dw / 2 - .12), floor = .12
    const type = pick(['panel', 'panel', 'open', 'open', 'gate', 'board'])
    const kind: Kind = cut ? 'cut' : 'front'
    if (cut) {
      for (let i = 0; i < (low ? 6 : 14); i++) at('rubble', pick(['#77705f', '#9a9283', '#7d4a38', render]), dx + (i % 2 ? 1 : -1) * (dw / 2 + .06) + (r() - .5) * .08, floor + r() * dh, .014, .1 + r() * .14, .14 + r() * .22, .03, (r() - .5) * .4)
      at('cut', '#8d8a80', dx - .04, floor + dh + .1, .03, dw + .32, .13, .06)
    }
    const trim = cut ? pick(['#8c5a3c', '#c6bfae', '#4a6a58']) : '#8a8672'
    for (const s of [-1, 1]) at(kind, trim, dx + s * (dw / 2 + .035), floor + dh / 2, .03, .07, dh, .06)
    at(kind, trim, dx, floor + dh + .035, .03, dw + .14, .07, .06)
    if (type === 'panel') {
      const c = pick(doors)
      at(kind, c, dx, floor + dh / 2, .018, dw, dh, .03)
      for (const [py, ph] of [[.45, .55], [1.18, .62], [1.76, .34]]) if (py < dh - .2) at(kind, '#2e3f42', dx, floor + py, .036, dw - .24, ph, .006)
      for (const [py, ph] of [[.45, .47], [1.18, .54], [1.76, .26]]) if (py < dh - .2) at(kind, c, dx, floor + py, .042, dw - .32, ph, .006)
      at(kind, '#b8a870', dx + dw * .32, floor + 1, .06, .05, .05, .04)
    } else {
      at(kind, '#121513', dx, floor + dh / 2, .012, dw, dh, .02)
      if (type === 'open') {
        at(kind, pick(doors), dx - dw / 2 + .07, floor + dh / 2, .09, .05, dh - .04, .16)
        if (r() < .5) at('cloth', pick(cloths), dx + .1, floor + dh * .62, .05, dw * .62, dh * .7, 1)
      } else if (type === 'gate') {
        for (let i = 0; i <= (low ? 4 : 8); i++) at(kind, '#8a8676', dx - dw / 2 + i * dw / (low ? 4 : 8), floor + dh / 2, .05, .022, dh, .016)
        for (const py of [.1, .9, dh - .1]) at(kind, '#8a8676', dx, floor + py, .06, dw, .035, .016)
      } else {
        // a leaf knocked together from whatever came to hand
        let h = 0
        while (h < dh - .08) { const step = Math.min(dh - h, .22 + r() * .34); at(kind, pick(boards), dx + (r() - .5) * .05, floor + h + step / 2, .03 + r() * .014, dw - .04 - r() * .1, step - .012, .02, (r() - .5) * .05); h += step }
        at(kind, '#5a4630', dx, floor + dh * .5, .062, .06, dh * .92, .012, .5)
      }
    }
    // a window beside the door, in whatever wall is left
    const free = width - dw - .5
    if (free > .7) {
      const w = Math.min(1.3, free - .25), side = doorAt > 0 ? -1 : 1
      window(dx + side * (dw / 2 + .2 + w / 2), .95 + r() * .2, w, .9 + r() * .3, r() < .2)
    }
  }

  /** A cat asleep on a ledge, seen along the front. */
  function cat(x: number, y: number, z: number, seed: number) {
    const { r, pick } = kit(seed)
    const coat = pick(['#c98d4e', '#4a4540', '#8d877c', '#d8d2c4']), way = r() < .5 ? -1 : 1
    // Clear the heaped tins (.14 deep) from where the cat lies, so none stands through or in front of it.
    const spot = new T.Vector3(x, y, z).applyMatrix4(turned), at = new T.Vector3(), deep = new T.Vector3()
    lists.set('iron', (lists.get('iron') ?? []).filter(({ matrix }) => {
      at.setFromMatrixPosition(matrix).sub(spot)
      return Math.abs(deep.setFromMatrixColumn(matrix, 2).length() - .14) > .001 || Math.hypot(at.x, at.z) > .36 || Math.abs(at.y) > .4
    }))
    put('cat', coat, x, y + .005, z, 1, 1, 1, 0, way * .2)
  }

  /** Pipes and cables run up one edge of a bay, the same places on every floor. */
  // The strip left clear of cages at a building's edge: a cast-iron stack and the thinner runs added beside it.
  // Call once a floor with the same seed so the runs carry on up; `below` is the wall face of the floor beneath.
  function pipes(x: number, y: number, wall: number, height: number, seed: number, below = wall) {
    const { r, pick } = kit(seed), own = random(seed * 31 + Math.round(y * 100))
    const run = (kind: Kind, c: string, px: number, py: number, out: number, thick: number, long: number, rz = 0, rx = 0) =>
      put(kind, c, px, py, wall - out, thick, long, thick, rx, 0, rz)
    const step = wall - below
    const stack = pick(['#77786c', '#8a5a3e', '#4f6a62', '#9a968a']), stackX = x + .02
    run('pipe', stack, stackX, y + height / 2, .1, .12, height)
    for (const at of [.5, 1.9]) {
      // A socket joint and the strap that holds it off the wall.
      run('pipe', stack, stackX, y + at, .1, .155, .11)
      run('pipe', '#4a3426', stackX, y + at - .075, .1, .135, .03)
      put('clamp', '#3a2c22', stackX, y + at - .08, wall - .05, .2, .03, .09)
      for (const e of [-.085, .085]) put('clamp', '#2a241e', stackX + e, y + at - .08, wall - .012, .024, .075, .016)
    }
    if (step) {
      // The wall steps in or out here; the stack is taken across with two bends.
      put('pipe', stack, stackX, y, wall - .1 - step / 2, .12, Math.abs(step), .12, Math.PI / 2)
      for (const z of [wall - .1, below - .1]) put('elbow', stack, stackX, y, z, .14, .14, .14)
    }
    for (let i = 0, n = low ? 1 : 2 + Math.floor(r() * 3); i < n; i++) {
      const px = x + .13 + i * .052 + r() * .012, thick = .026 + r() * .03, out = .045 + r() * .06
      const c = pick(['#a9a596', '#6b4f3c', '#8a8e86', '#3c3d39', '#5d7a70', '#94603c'])
      run('pipe', c, px, y + height / 2, out, thick, height)
      if (step) put('pipe', c, px, y, wall - out - step / 2, thick, Math.abs(step), thick, Math.PI / 2)
      if (!low) for (const at of [.25, 1.45]) { run('pipe', '#4a3a2c', px, y + at + i * .11, out, thick * 1.5, .045); put('clamp', '#2a241e', px, y + at + i * .11, wall - out / 2, .018, .014, out) }
    }
    if (low) return
    // Each flat tees off the stack and takes a branch along the wall into its own room.
    const ay = y + .35 + own() * (height - .7), arm = .3 + own() * .2
    run('pipe', stack, stackX, ay, .1, .155, .15)
    run('pipe', stack, stackX + arm / 2, ay + arm * .1, .1, .075, Math.hypot(arm, arm * .2), -Math.atan2(arm, arm * .2))
    put('elbow', stack, stackX + arm, ay + arm * .2, wall - .1, .095, .095, .095)
    run('pipe', stack, stackX + arm, ay + arm * .2, .05, .075, .11, 0, Math.PI / 2)
    // A thin water line that climbs crooked past the rest, and sometimes a meter box.
    let px = x + .1 + own() * .2, py = y
    for (let k = 1; k <= 4; k++) {
      const nx = x + .08 + own() * .26, ny = y + height * k / 4
      run('pipe', '#b0a890', (px + nx) / 2, (py + ny) / 2, .15, .02, Math.hypot(nx - px, ny - py), -Math.atan2(nx - px, ny - py))
      put('elbow', '#8a7a5c', nx, ny, wall - .15, .032, .032, .032)
      px = nx; py = ny
    }
    if (own() < .45) {
      const by = y + .4 + own() * 1.6
      put('clamp', '#8e928a', x + .22, by, wall - .14, .15, .2, .09)
      put('clamp', '#23241f', x + .22, by + .02, wall - .188, .09, .09, .006)
    }
    // Rust and damp where the joints have wept down the wall.
    for (let i = 0; i < 5; i++) {
      const long = .15 + own() * .7
      put('clamp', pick(['#5a3c28', '#6e4426', '#3a322b']), x + own() * .3, y + own() * (height - long) + long / 2, wall - .003 - own() * .002, .02 + own() * .045, long, .002)
    }
  }

  /** A sagging line across a narrow gap, with what somebody pegged on it. */
  function strung(a: [number, number, number], b: [number, number, number], seed: number, bare = false) {
    const { r, pick } = kit(seed)
    const across = Math.abs(b[2] - a[2]) > Math.abs(b[0] - a[0]) ? Math.PI / 2 : 0
    const point = (t: number) => new T.Vector3(...a).lerp(new T.Vector3(...b), t).setY(a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * .22)
    for (let i = 0; i < 12; i++) {
      const from = point(i / 12), to = point((i + 1) / 12)
      dummy.position.copy(from).add(to).multiplyScalar(.5); dummy.scale.set(.012, .012, from.distanceTo(to)); dummy.lookAt(to); dummy.updateMatrix()
      let list = lists.get('line')
      if (!list) lists.set('line', list = [])
      list.push({ matrix: turned.clone().multiply(dummy.matrix), color: new T.Color(bare ? '#25241f' : '#4a463c') })
    }
    // Pegged close, shoulder to shoulder, with the odd gap where something has been taken in.
    const long = Math.hypot(b[0] - a[0], b[2] - a[2])
    for (let at = .2; !bare && at < long - .2;) {
      const cw = .34 + r() * .24, h = .42 + r() * .42
      if (at + cw > long - .06) break
      const p = point((at + cw / 2) / long), turn = across + (r() - .5) * .3
      at += cw + (r() < .2 ? .25 : .03)
      const cut = low ? 'strung-cloth' : pick(['strung-cloth', 'strung-shirt', 'strung-shirt', 'strung-trousers'] as const)
      put(cut, pick(cloths), p.x, p.y - h / 2 - .012, p.z, cw, h, 1, 0, turn)
      if (!low) for (const e of [-.2, .2]) put('iron', '#b59860', p.x + Math.cos(turn) * e * cw, p.y - .012, p.z - Math.sin(turn) * e * cw, .016, .065, .026, 0, turn)
    }
  }

  /** A washing pole on brackets, pushed out from a side wall into a gap. `way` is +1 or -1 along x. */
  function bracket(x: number, y: number, z: number, way: number, seed: number) {
    const { r, pick } = kit(seed)
    const reach = .5 + r() * .35
    put('iron', '#4a3a2c', x + way * reach / 2, y, z, reach, .022, .022)
    put('iron', '#4a3a2c', x + way * reach * .3, y - .16, z, reach * .7, .02, .02, 0, 0, way * .5)
    for (let d = .1; d < reach - .08; d += .2 + r() * .1) {
      const h = .26 + r() * .4
      put(low ? 'cloth' : pick(['cloth', 'shirt', 'trousers'] as const), pick(cloths), x + way * d, y - h / 2 - .01, z, .2, h, 1, 0, (r() - .5) * .3)
      if (!low) put('iron', '#b59860', x + way * d, y - .008, z, .014, .05, .022)
    }
  }

  /** The roof edge: a rail, leaning aerials, plants and now and then a room built on top. */
  function roof(x: number, y: number, wall: number, width: number, seed: number) {
    const { r, pick } = kit(seed)
    const bar = (dx: number, dy: number, back: number, w: number, h: number, d: number, c: string, rz = 0) => put('iron', c, x + dx, y + dy, wall + back, w, h, d, 0, 0, rz)
    for (const at of [.5, .9]) bar(0, at, .06, width, .03, .03, '#4f5049')
    for (let dx = -width / 2 + .08; dx < width / 2; dx += low ? .8 : .36) bar(dx, .45, .06, .025, .9, .025, '#4f5049')
    for (let i = 0, n = low ? 1 : 3 + Math.floor(r() * 3); i < n; i++) {
      const dx = (r() - .5) * (width - .9), h = 1 + r() * 2.2, lean = (r() - .5) * .25, back = .2 + r() * 1.2
      bar(dx, h / 2, back, .025, h, .025, '#3a372f', lean)
      for (let k = 0; k < (low ? 2 : 5); k++) bar(dx - Math.sin(lean) * (h / 2 - k * .14), h - k * .14, back, .62 - k * .06, .016, .016, '#3a372f', lean)
    }
    if (r() < .35) {
      const w = width * (.4 + r() * .3), dx = (r() - .5) * (width - w)
      bar(dx, .85, .9, w, 1.7, 1, pick(walls)); bar(dx, 1.76, .84, w + .14, .07, 1.2, pick(['#6f6a5c', '#7a5e48', '#566a66']), .03)
      bar(dx + w * .18, .72, .39, .46, 1.3, .02, '#232a2a'); bar(dx - w * .22, 1.02, .39, .4, .42, .02, '#33403f')
    }
    if (!low && r() < .6) for (let i = 0, n = 2 + Math.floor(r() * 5); i < n; i++) {
      const dx = -width / 2 + .2 + r() * (width - .4)
      put('pot', '#a86448', x + dx, y + .12, wall + .2, .24, .24, .24)
      for (let k = 0; k < 5; k++) put('leaf', pick(['#4f6b3a', '#5c7a40', '#3f5b34', '#6b8545']), x + dx + (r() - .5) * .3, y + .32 + r() * .4, wall + .2 + (r() - .5) * .25, .12 + r() * .16, .18 + r() * .28, .12, r(), r() * 3, r() - .5)
    }
  }

  /** One household's cage, welded on later. `from` and `to` are its ends across the front. */
  function cage(from: number, to: number, y: number, wall: number, seed: number, maxDepth = .72, height?: number) {
    const { r, pick } = kit(seed)
    const w = to - from, mid = (from + to) / 2
    const depth = Math.min(maxDepth, .48 + r() * .3), spread = r(), tall = height ?? 2.14 + spread * .22, floor = y + .12
    const age = Math.min(1, rust + r() * .55 - .1)
    const paint = new T.Color(pick(paints)), corroded = new T.Color('#6e4530')
    const tone = () => paint.clone().lerp(corroded, Math.max(0, age * r() * 1.3 - .25))
    const iron = (dx: number, dy: number, out: number, sx: number, sy: number, sz: number, c: T.Color | string = tone(), rx = 0, rz = 0) => put('iron', c, mid + dx, floor + dy, wall - out, sx, sy, sz, rx, 0, rz)
    // Rust and damp have run down the wall under the slab.
    if (!low) for (let i = 0, n = 10 + Math.floor(r() * 10); i < n; i++) { const sh = .1 + r() * r() * .7; iron((r() - .5) * w, -.12 - sh / 2, .004 + r() * .002, .025 + r() * r() * .12, sh, .002, pick(['#5a3c28', '#3a322b', '#6e4426', '#2c2925'])) }
    if (!low) {
      // Behind the brackets the render stays black with damp, run down in tongues from under the slab. Drawn from its
      // own seed, so the rest of the cage stays as it was.
      const q = random(seed * 71 + 3), drop = .6 + q() * .5
      put('stain', '#ffffff', mid + (q() - .5) * .1, floor - .11 - drop / 2, wall - .0045, (w + .14) * (q() < .5 ? -1 : 1), drop, 1, 0, Math.PI)
    }
    // Dark slab on steel angles and raking brackets.
    iron(0, -.06, depth / 2, w, .11, depth, '#4a423a')
    iron(0, -.06, depth + .005, w + .03, .13, .03, '#33281f')
    for (let i = 0, n = Math.max(2, Math.round(w / 1.1)); i <= n; i++) {
      const dx = -w / 2 + .05 + i * (w - .1) / n
      iron(dx, -.14, depth / 2, .05, .05, depth - .02, '#2c2520')
      iron(dx, -.34, depth * .42, .035, .035, Math.hypot(depth * .8, .42), '#2c2520', Math.atan2(.42, depth * .8))
    }
    const bar = (dx: number, dy: number, out: number, size: number, high: number, c: T.Color | string = tone()) => put('bar', c, mid + dx, floor + dy, wall - out, size, high, size)
    // Front and ends: posts, rails and upright bars.
    const gap = (low ? .27 : .135) * (.9 + r() * .3), front = depth - .015
    for (let i = 0, n = Math.round(w / gap); i <= n; i++) bar(-w / 2 + i * w / n, tall / 2, front, .019, tall)
    for (let i = 0, n = Math.max(1, Math.round(w / .95)); i <= n; i++) iron(-w / 2 + i * w / n, tall / 2, front + .006, .042, tall, .042)
    const lower = Math.min(.58 + r() * .2, tall * .42), upper = tall - .5
    for (const at of [.02, lower, upper, tall]) {
      iron(0, at, front + .008, w + .04, .04, .03)
      // Weld beads and rust where the rails meet the uprights.
      if (!low) for (let i = 0, n = Math.round(w / gap); i <= n; i++) put('bar', '#5a3820', mid - w / 2 + i * w / n, floor + at, wall - front - .024, .022, .012, .022, Math.PI / 2)
    }
    for (const s of [-1, 1]) {
      for (let j = 1; j <= (low ? 1 : 3); j++) bar(s * w / 2, tall / 2, j * front / (low ? 2 : 4), .019, tall)
      for (const at of [.02, lower, upper, tall]) iron(s * w / 2, at, front / 2, .03, .035, front)
    }
    // Hearts and scrolls in the lower and upper bands.
    const scrolls = !low && r() < .82
    if (scrolls) for (const [at, high] of [[lower / 2, lower], [upper + .25, .5]]) {
      const s = Math.min(.3, gap * 2)
      for (let i = 0, n = Math.floor(w / s); i < n; i++) {
        const c = tone()
        for (const side of [-1, 1]) put('scroll', c, mid - w / 2 + (i + .5) * w / n, floor + at, wall - front - .014, side * w / n / 2, high * .86, 1)
      }
    }
    // The thin corrugated strip each household puts over its own cage.
    const roof = pick(['#8a8678', '#6f6a5c', '#7a5e48', '#9a9a8e', '#566a66']), reach = depth + .1 + r() * .14
    iron(0, tall + .12, reach / 2, w + .08, .018, reach, roof, .16)
    for (let i = 0, n = Math.round(w / (low ? .4 : .13)); i <= n; i++) iron(-w / 2 + i * w / n, tall + .14, reach / 2, .045, .022, reach, roof, .16)
    // Screens, boards and furniture along the bars and the ends.
    for (let i = 0, n = (low ? 0 : 2) + Math.floor(r() * 4); i < n; i++) {
      const bw = .3 + r() * .55, bh = Math.min(.45 + r() * .7, tall * .55)
      iron((r() - .5) * (w - bw), bh / 2 + (r() < .3 ? .3 : 0), front - .05 - r() * .1, bw, bh, .025, pick(boards), 0, (r() - .5) * .07)
    }
    // The bundle rests on the box under it.
    if (r() < .6) { const bw = .4 + r() * .4, bx = (r() - .5) * (w - bw); iron(bx, .32, .2, bw, .64, .3, pick(boards)); iron(bx + (r() - .5) * (bw - .3), .7, .18, .3, .12, .24, pick(cloths)) }
    // Basins and trays leant on the bars, things on shelves along the back and more hung overhead.
    if (!low) {
      for (let i = 0, n = Math.floor(r() * 4); i < n; i++) { const d = .26 + r() * .24; put('pot', pick(['#d0662c', '#b5332a', '#3d6ea0', '#c9c6b8', '#8c6a46']), mid + (r() - .5) * (w - d), floor + d / 2 + r() * .5, wall - front + .08, d, .05, d, Math.PI / 2, 0, (r() - .5) * .2) }
      for (let i = 0, n = 5 + Math.floor(r() * 9); i < n; i++) { const bw = .12 + r() * .26, bh = .1 + r() * .3; // Each rests on the floor or the back shelf; the extra draw keeps the rest of the cage as it was.
        iron((r() - .5) * (w - bw), (r() < .5 ? 0 : .892) + bh / 2 + r() * 0, .12 + r() * .12, bw, bh, .18, pick([...boards, ...cloths])) }
      iron(0, .88, .15, w - .1, .025, .24, '#5a4630')
      for (let i = 0, n = 3 + Math.floor(r() * 5); i < n; i++) { const cw = .14 + r() * .2, ch = .2 + r() * .4; put('cloth', pick(cloths), mid + (r() - .5) * (w - cw), floor + tall + .12 - ch / 2, wall - depth * (.25 + r() * .6), cw, ch, 1, 0, (r() - .5) * .9) }
    }
    if (r() < .35) put('pot', '#c02a22', mid + (r() - .5) * (w - .6), floor + .07, wall - depth * .55, .4, .14, .4)
    // Washing on a pole inside, and sometimes pushed out beyond the bars.
    const hang = (out: number, height: number, count: number) => {
      iron(0, height, out, w * .94, .022, .022, '#a89466')
      for (let i = 0; i < count; i++) {
        const cw = .2 + r() * .24, ch = .34 + r() * .56
        put(low ? 'cloth' : pick(['cloth', 'shirt', 'shirt', 'trousers'] as const), pick(cloths), mid + (r() - .5) * (w - cw - .1), floor + height - ch / 2 - .01, wall - out, cw * 1.15, ch, 1, 0, (r() - .5) * .3)
      }
    }
    hang(depth * .55, tall - .34, low ? 2 : 5 + Math.floor(r() * 6))
    if (r() < .75) hang(depth + .2, lower + .75 + r() * .4, low ? 2 : 3 + Math.floor(r() * 6))
    if (r() < .22) { const cw = Math.min(w * .5, .8 + r() * 1.1); put(r() < .6 ? 'stripe' : 'cloth', pick(['#dfe4e4', '#8fb0c8', '#c9b89a', '#6d665c', '#3c4250']), mid + (r() - .5) * (w - cw), floor + lower + .4, wall - depth - .09, cw, Math.min(1.1 + r() * .6, tall * .68), 1, 0, (r() - .5) * .08) }
    if (!low) {
      // The back of the cage lies in shadow under the floor above.
      iron(0, tall - .26, .015, w - .06, .54, .008, '#171410')
      for (let i = 0, n = 4 + Math.floor(r() * 4); i < n; i++) { const bw = .24 + r() * .4; iron((r() - .5) * (w - bw), .62 + r() * .5, .02, bw, .5 + r() * .8, .01, pick(['#1c1915', '#2a251e', '#171a1c'])) }
      // Rags, bags and crumpled cloth caught along the rails.
      for (let i = 0, n = 8 + Math.floor(r() * 10); i < n; i++) { const cw = .08 + r() * .2, ch = .08 + r() * r() * .34, at = pick([lower, upper, upper, tall - .06]); put('cloth', pick([...cloths, '#4a4640', '#6b6358', '#2c2a28']), mid + (r() - .5) * (w - cw), floor + at - ch / 2, wall - depth - .03 - r() * .03, cw, ch, 1, 0, (r() - .5) * 1.1) }
      // Tins, boxes and bundles heaped on the floor behind the lower bars.
      for (let i = 0, n = 9 + Math.floor(r() * 9); i < n; i++) { const bw = .1 + r() * .24, bh = .08 + r() * r() * .4; iron((r() - .5) * (w - bw), bh / 2 + .02, depth - .1 - r() * .18, bw, bh, .14, pick([...boards, ...cloths, '#2c2a28']), 0, (r() - .5) * .3) }
      // Torn tarpaulin and sacking sag from the edge of the roof strip.
      for (let dx = -w / 2 + .1; dx < w / 2 - .1; dx += .2 + r() * .45) { const cw = .2 + r() * .34, ch = .1 + r() * r() * .34; put('cloth', pick(['#5c574c', '#454038', '#77705f', '#3c3a36', '#8a8270']), mid + dx, floor + tall + .11 - ch / 2, wall - depth - .14 - r() * .05, cw, ch, 1, 0, (r() - .5) * .7) }
      // Sheets of the roof strip hang over the edge at odd lengths.
      for (let dx = -w / 2; dx < w / 2; dx += .16 + r() * .18) iron(dx, tall + .1 - r() * .03, depth + .16 + r() * .08, .09 + r() * .14, .014, .1 + r() * .16, pick(['#57534a', '#7a5e48', '#8a8678']), .3 + r() * .3, (r() - .5) * .15)
    }
    if (!low && r() < .22) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
      const at = mid + (r() - .5) * (w - .3), size = .15 + r() * .12, drop = .1 + r() * .35
      put('line', '#4a463c', at, floor + upper - drop / 2, wall - depth - .02, .01, drop, .01)
      put('bag', pick(['#c9c3b0', '#8a6c48', '#a8432f', '#3f5878', '#d8d4c4']), at, floor + upper - drop - size * .55, wall - depth - .02, size, size * 1.25, size * .8, r() * .4, r() * 3)
    }
    if (r() < .12) cat(mid + (r() - .5) * (w - .7), floor + .025, wall - depth + .16, seed + 41)
    if (!low) {
      // Wire netting wired over a stretch of the upper bars, against cats and falling pegs.
      if (r() < .75) {
        const mw = w * (.3 + r() * .5), mx = (r() - .5) * (w - mw), mh = tall - upper + r() * .45, wireTone = '#6c6a5c'
        for (let dx = 0; dx <= mw; dx += .055) iron(mx - mw / 2 + dx, tall - mh / 2, depth + .012, .005, mh, .005, wireTone)
        for (let dy = 0; dy <= mh; dy += .07) iron(mx, tall - dy, depth + .014, mw, .005, .005, wireTone)
      }
      // A crowded top shelf of pots, tins and odds and ends behind the upper bars.
      if (r() < .85) {
        const sw = w * (.45 + r() * .5), sx = (r() - .5) * (w - sw)
        iron(sx, upper - .02, depth - .13, sw, .025, .2, '#2e2a24')
        for (let dx = .07; dx < sw - .06; dx += .11 + r() * .08) {
          const px = mid + sx - sw / 2 + dx, size = .07 + r() * .12
          put('pot', pick(['#a86448', '#b98478', '#4a6a52', '#c9c6b8', '#3d6ea0', '#8c8c80', '#b5332a']), px, floor + upper + size / 2, wall - depth + .13, size * .8, size, size * .8)
          if (r() < .45) for (let k = 0; k < 3; k++) put('leaf', pick(['#4f6b3a', '#5c7a40', '#6b8545']), px + (r() - .5) * .1, floor + upper + size + .05 + r() * .14, wall - depth + .13, .05 + r() * .08, .1 + r() * .18, .05, r(), r() * 3, r() - .5)
        }
      }
    }
    if (!low) {
      // Drawn from its own seed, so the rest of the cage stays as it was.
      const own = random(seed * 53 + 7)
      // Rust tears below the front slab edge and a trailing creeper from a forgotten pot.
      for (let i = 0; i < 12; i++) { const sh = .05 + own() * own() * .3; iron((own() - .5) * w, -.11 - sh / 2, depth + .022, .012 + own() * .02, sh, .002, own() < .5 ? '#7a4524' : '#4a2e1e') }
      if (own() < .45) {
        let px = mid + (own() - .5) * (w - .3), py = floor + lower
        for (let i = 0; i < 26; i++) {
          px += (own() - .5) * .07; py -= .025 + own() * .025
          put('leaf', ['#4f6b3a', '#5c7a40', '#3f5b34'][i % 3], px, py, wall - depth - .05 - own() * .03, .05 + own() * .05, .06 + own() * .06, .03, own(), own() * 3, own() - .5)
        }
      }
      if (own() < .3) {
        // A bamboo bird cage hung outside the bars.
        const bx = mid + (own() - .5) * (w - .4), by = floor + upper + .05, out = wall - depth - .2
        put('iron', '#3a2c20', bx, by + .27, out + .08, .012, .012, .2)
        put('iron', '#3a2c20', bx, by + .23, out, .006, .08, .006)
        for (const y of [0, .17]) put('pot', '#8a6838', bx, by + y, out, .23, .014, .23)
        put('pot', '#8a6838', bx, by + .19, out, .12, .04, .12)
        for (let k = 0; k < 12; k++) put('iron', '#b08c50', bx + Math.cos(k * .524) * .105, by + .09, out + Math.sin(k * .524) * .105, .007, .17, .007)
      }
    }
    // A small shelf outside the bars, with pots.
    if (r() < .68) {
      const sw = Math.min(w - .2, .8 + r() * 1.2), sx = (r() - .5) * (w - sw), sy = lower + .04
      iron(sx, sy, depth + .11, sw, .025, .2, '#2e2a24')
      iron(sx, sy + .13, depth + .205, sw, .018, .018, '#2e2a24')
      for (let i = 0; i <= 6; i++) iron(sx - sw / 2 + i * sw / 6, sy + .07, depth + .205, .012, .14, .012, '#2e2a24')
      for (let i = 0, n = Math.floor(sw / .24); i < n; i++) {
        if (r() < .25) continue
        const px = mid + sx - sw / 2 + .12 + i * .24, size = .11 + r() * .08
        put('pot', pick(['#a86448', '#b98478', '#4a6a52', '#8c8c80']), px, floor + sy + .012 + size / 2, wall - depth - .11, size, size, size)
        for (let k = 0; k < (low ? 1 : 4); k++) put('leaf', pick(['#4f6b3a', '#5c7a40', '#3f5b34', '#6b8545']), px + (r() - .5) * .12, floor + sy + size + .04 + r() * .14, wall - depth - .11 + (r() - .5) * .1, .05 + r() * .08, .08 + r() * .15, .05 + r() * .07, r(), r() * 3, r() - .5)
      }
    }
  }

  /** A short roofed link between two buildings, well above head height. */
  function link(x: number, y: number, wall: number, width: number, seed: number) {
    const { pick } = kit(seed)
    const wallTone = pick(walls)
    put('cut', wallTone, x, y + 1.05, wall - .24, width, 1.9, .46)
    put('cut', '#4a423a', x, y + .06, wall - .3, width + .12, .12, .62)
    put('cut', '#6f6a5c', x, y + 2.08, wall - .31, width + .18, .05, .66, -.14)
    for (const dx of [-.24, .24]) { put('cut', '#8c5a3c', x + dx * width, y + 1.2, wall - .475, width * .3, .72, .012); put('cut', '#1c2122', x + dx * width, y + 1.2, wall - .485, width * .24, .62, .012) }
  }

  function build() {
    const group = new T.Group()
    group.userData.live = true
    const r = random(97)
    const grime = canvasMap(128, 128, c => {
      c.fillStyle = '#e4e2dc'; c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(70,52,36,.2)' : 'rgba(255,252,240,.3)'; c.fillRect(r() * 128, r() * 128, 1 + r() * r() * 12, 1 + r() * r() * 30) }
    })
    // Old window glass: sky caught across the head, a slanting sheen, dust in the corners and rain runs.
    const glazing = canvasMap(128, 128, c => {
      const sky = c.createLinearGradient(0, 0, 40, 128)
      sky.addColorStop(0, '#ffffff'); sky.addColorStop(.3, '#c4c8cc'); sky.addColorStop(.34, '#8c9094'); sky.addColorStop(.7, '#a8a8a6'); sky.addColorStop(1, '#6c665c')
      c.fillStyle = sky; c.fillRect(0, 0, 128, 128)
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(20, 128); c.lineTo(78, 0); c.lineTo(102, 0); c.lineTo(44, 128); c.fill()
      for (let i = 0; i < 70; i++) { c.fillStyle = i % 4 ? 'rgba(46,38,26,.22)' : 'rgba(230,232,224,.25)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 4 + r() * r() * 50) }
      c.lineWidth = 12; c.strokeStyle = 'rgba(48,40,28,.4)'; c.strokeRect(0, 0, 128, 128)
    })
    const sheeting = (seed: number) => canvasMap(512, 96, c => {
      const q = random(seed)
      c.fillStyle = '#f0eee8'; c.fillRect(0, 0, 512, 96)
      for (let i = 0; i < 150; i++) { const x = q() * 512, y = q() * 96, R = 4 + q() * q() * 34, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(84,92,80,.2)' : 'rgba(255,255,250,.5)'); g.addColorStop(1, 'rgba(200,200,190,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
      // Each bloom is a crust of fine flakes, thickest along the foot, with a stain running off it.
      for (let i = 0; i < 46; i++) {
        const foot = i < 30, x = q() * 512, y = foot ? 96 - q() * q() * 24 : q() * 60, R = 2 + q() * q() * (foot ? 16 : 9)
        const run = c.createLinearGradient(0, y, 0, y + 14 + q() * 46); run.addColorStop(0, 'rgba(150,82,36,.55)'); run.addColorStop(1, 'rgba(150,82,36,0)'); c.fillStyle = run; c.fillRect(x, y, 1 + q() * 4, 60)
        for (let k = 0; k < R * 18; k++) { const a = q() * 6.3, d = q() * R * (1 + .6 * Math.sin(a * 3 + i)); c.fillStyle = ['rgba(150,78,32,.75)', 'rgba(94,48,26,.75)', 'rgba(184,112,52,.5)'][k % 3]; c.fillRect(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * .7, 1 + q() * 2, 1 + q() * 2) }
      }
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(60,56,46,.3)'; c.fillRect(q() * 512, q() * 40, 1 + q() * 2, 8 + q() * 40) }
    })
    const hood = new T.PlaneGeometry(1, 1, low ? 44 : 176, 3)
    {
      const at = hood.attributes.position, q = random(58), ragged = Array.from({ length: 30 }, () => q())
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i), down = .5 - at.getY(i), eaten = down > .99 ? ragged[Math.floor((x + .5) * 29)] * .3 + q() * .08 : 0, run = down - eaten
        at.setXYZ(i, x, -run + Math.cos(x * 44 * Math.PI * 2) * .07, -run)
      }
      hood.computeVertexNormals()
    }
    const stripes = canvasMap(128, 64, c => { c.fillStyle = '#e8e6de'; c.fillRect(0, 0, 128, 64); c.fillStyle = 'rgba(60,88,130,.55)'; for (let x = 0; x < 128; x += 16) c.fillRect(x, 0, 7, 64) })
    const paint = (map: T.Texture | null, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ map, roughness: .82, ...extra })
    const cube = new T.BoxGeometry(1, 1, 1)
    // Washing gathers at the pegs and falls in deeper folds toward a ragged hem.
    const drape = (x: number, y: number) => {
      const fall = .5 - y
      return Math.sin(x * 13 + Math.sin(y * 5) * 1.2) * (.008 + fall * .03) + Math.sin(x * 29 - y * 9) * .004 + fall * fall * .025
    }
    const sheet = new T.PlaneGeometry(1, 1, low ? 4 : 12, low ? 4 : 6)
    const p = sheet.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), fall = .5 - y
      p.setXYZ(i, x * (1 - .14 * Math.sin(Math.min(1, fall * 2.4) * Math.PI)), y - (y > .49 ? Math.abs(Math.sin(x * Math.PI * 2)) * .035 : 0) + (y < -.49 ? Math.sin(x * 13) * .025 : 0), drape(x, y))
    }
    sheet.computeVertexNormals()
    // Half a heart: down the middle, out and round into a curl, in a unit box.
    const curl = new T.TubeGeometry(new T.CatmullRomCurve3([[0, -.5], [.08, -.2], [.42, .1], [.6, .34], [.44, .48], [.2, .4], [.24, .24], [.36, .3]].map(([a, b]) => new T.Vector3(a, b, 0))), 18, .042, low ? 3 : 6)
    // Shirts with sleeves and trousers with two legs, in the same unit box as a cloth.
    // Each outline is cut into small faces so it can fold, with its seams and collar shaded in.
    const garment = (outline: [number, number][], seams: (x: number, y: number) => number) => {
      let flat: T.BufferGeometry = new T.ShapeGeometry(new T.Shape(outline.map(([a, b]) => new T.Vector2(a, b)))).toNonIndexed()
      for (let pass = 0; pass < (low ? 0 : 3); pass++) {
        const from = flat.attributes.position, points: number[] = []
        for (let i = 0; i < from.count; i += 3) {
          const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(from, i + k))
          const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5)
          for (const v of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) points.push(v.x, v.y, v.z)
        }
        flat = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
      }
      const at = flat.attributes.position, shades: number[] = [], uvs: number[] = []
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i), y = at.getY(i), shade = seams(x, y)
        at.setZ(i, drape(x, y))
        shades.push(shade, shade, shade)
        uvs.push(x + .5, y + .5)
      }
      flat.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
      flat.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
      flat.computeVertexNormals()
      return flat
    }
    const shirt = garment([[-.16, .5], [-.08, .5], [0, .42], [.08, .5], [.16, .5], [.5, .32], [.42, .12], [.25, .2], [.28, -.5], [-.26, -.46], [-.25, .2], [-.42, .12], [-.5, .32]],
      (x, y) => y > .4 && Math.abs(x) < .13 ? .62 : Math.abs(x) < .02 ? .7 : Math.abs(Math.abs(x) - .25) < .025 && y < .3 ? .72 : y < -.42 ? .78 : 1)
    const trousers = garment([[-.3, .5], [.3, .5], [.36, -.5], [.11, -.5], [.02, .18], [-.1, -.46], [-.36, -.48]],
      (x, y) => y > .42 ? .64 : Math.abs(x) < .025 ? .7 : y < -.42 ? .76 : 1)
    // A pot turned with a rolled rim and dark soil, and a sprig of bent leaves on stems.
    const pot = new T.LatheGeometry([[0, -.5], [.34, -.5], [.37, -.46], [.45, .3], [.52, .34], [.53, .48], [.46, .5], [.42, .46], [.41, .34], [0, .36]].map(([x, y]) => new T.Vector2(x, y)), low ? 7 : 14)
    const soil = new Float32Array(pot.attributes.position.count * 3).fill(1)
    for (let i = 0; i < pot.attributes.position.count; i++) if (Math.hypot(pot.attributes.position.getX(i), pot.attributes.position.getZ(i)) < .415 && pot.attributes.position.getY(i) < .47) soil.set([.16, .12, .08], i * 3)
    pot.setAttribute('color', new T.BufferAttribute(soil, 3))
    const sprig = () => {
      const r = random(31), points: number[] = [], shades: number[] = []
      const tri = (shade: number, ...corners: T.Vector3[]) => { for (const c of corners) { points.push(c.x, c.y, c.z); shades.push(shade, shade, shade) } }
      for (let i = 0; i < (low ? 5 : 16); i++) {
        const turn = i * 2.4, lift = -.4 + .85 * (i / (low ? 5 : 16)) + r() * .15
        const out = new T.Vector3(Math.cos(turn), 0, Math.sin(turn)), side = new T.Vector3(-out.z, 0, out.x)
        const root = out.clone().multiplyScalar(.08).setY(lift)
        const mid = out.clone().multiplyScalar(.36 + r() * .1).setY(lift + .12 + r() * .1)
        const tip = out.clone().multiplyScalar(.62 + r() * .14).setY(lift + r() * .08 - .02)
        const wide = .17 + r() * .06, left = mid.clone().addScaledVector(side, wide), right = mid.clone().addScaledVector(side, -wide)
        const tone = .72 + r() * .28
        tri(tone, root, left, tip)
        tri(tone * .72, root, tip, right)
        tri(tone * .5, new T.Vector3(0, -.55, 0), root.clone().addScaledVector(side, .025), root.clone().addScaledVector(side, -.025))
      }
      const leaves = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
      leaves.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
      leaves.computeVertexNormals()
      return leaves
    }
    const damp = canvasMap(256, 256, c => {
      const q = random(83)
      const soak = c.createLinearGradient(0, 0, 0, 120)
      soak.addColorStop(0, 'rgba(24,19,14,.82)'); soak.addColorStop(.4, 'rgba(30,24,17,.45)'); soak.addColorStop(1, 'rgba(30,24,17,0)')
      c.fillStyle = soak; c.fillRect(8, 0, 240, 120)
      for (let i = 0; i < 70; i++) {
        const x = 10 + q() * 232, long = 30 + q() * q() * 220, run = c.createLinearGradient(0, 0, 0, long)
        // Black damp, with rust off the brackets and pale lime washed out of the render between.
        const tone = i % 4 === 0 ? '138,78,36' : i % 7 === 1 ? '168,162,138' : '26,22,16'
        run.addColorStop(0, 'rgba(' + tone + ',.72)'); run.addColorStop(1, 'rgba(' + tone + ',0)')
        c.fillStyle = run
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2 + q() * q() * 16, 0); c.lineTo(x + 1.5, long); c.lineTo(x, long); c.fill()
      }
      for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(22,18,12,' + q() * .4 + ')'; const y = q() * q() * 200; c.fillRect(10 + q() * 236, y, 1 + q() * 4, 1 + q() * 4) }
    })
    const shapes: Record<Kind, [T.BufferGeometry, T.Material, string]> = {
      stain: [new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), 'road-balcony-cage'],
      iron: [cube, paint(grime, { metalness: .2 }), 'road-balcony-cage'],
      bar: [new T.CylinderGeometry(.5, .5, 1, low ? 4 : 6), paint(grime, { metalness: .35, roughness: .6 }), 'road-balcony-cage'],
      scroll: [curl, paint(null, { metalness: .2, side: T.DoubleSide }), 'road-balcony-cage'],
      front: [cube, paint(grime), 'road-upper-windows'],
      pane: [cube, paint(glazing, { roughness: .22, metalness: .15 }), 'road-upper-windows'],
      panel: [cube, paint(sheeting(441), { roughness: .6, metalness: .15 }), 'road-upper-windows'],
      panel2: [cube, paint(sheeting(442), { roughness: .6, metalness: .15 }), 'road-upper-windows'],
      hood: [hood, paint(grime, { side: T.DoubleSide, roughness: .6, metalness: .35 }), 'road-upper-windows'],
      cut: [cube, paint(grime), 'road-knocked-opening'],
      rubble: [brokenEdge(low), paint(grime), 'road-knocked-opening'],
      cloth: [sheet, paint(grime, { side: T.DoubleSide }), 'road-balcony-laundry'],
      shirt: [shirt, paint(grime, { side: T.DoubleSide, vertexColors: true }), 'road-balcony-laundry'],
      trousers: [trousers, paint(grime, { side: T.DoubleSide, vertexColors: true }), 'road-balcony-laundry'],
      // What hangs on the lines across the gap is named for the line.
      'strung-shirt': [shirt, paint(grime, { side: T.DoubleSide, vertexColors: true }), 'road-strung-washing'],
      'strung-trousers': [trousers, paint(grime, { side: T.DoubleSide, vertexColors: true }), 'road-strung-washing'],
      'strung-cloth': [sheet, paint(grime, { side: T.DoubleSide }), 'road-strung-washing'],
      stripe: [sheet, paint(stripes, { side: T.DoubleSide }), 'road-balcony-laundry'],
      pot: [pot, paint(grime, { vertexColors: true }), 'road-balcony-plants'],
      leaf: [sprig(), paint(null, { side: T.DoubleSide, vertexColors: true }), 'road-balcony-plants'],
      pipe: [new T.CylinderGeometry(.5, .5, 1, low ? 5 : 10), paint(grime, { metalness: .25, roughness: .6 }), 'road-wall-pipes'],
      elbow: [new T.SphereGeometry(.5, low ? 6 : 10, low ? 4 : 8), paint(grime, { metalness: .25, roughness: .6 }), 'road-wall-pipes'],
      clamp: [cube, paint(grime, { metalness: .2 }), 'road-wall-pipes'],
      cat: [sleepingCat(low), paint(grime, { vertexColors: true, roughness: .95 }), 'road-ledge-cat'],
      bag: [hungBag(low), paint(grime, { roughness: .27, side: T.DoubleSide }), 'road-hung-bags'],
      line: [cube, paint(null), 'road-strung-washing'],
    }
    for (const [kind, list] of lists) {
      const [geometry, material, doc] = shapes[kind]
      const mesh = new T.InstancedMesh(geometry, material, list.length)
      list.forEach((item, i) => { mesh.setMatrixAt(i, item.matrix); mesh.setColorAt(i, item.color) })
      mesh.computeBoundingSphere()
      mesh.userData.doc = doc
      mesh.userData.live = true
      mesh.castShadow = (kind === 'iron' || kind === 'bar') && !low
      mesh.receiveShadow = !low
      group.add(mesh)
    }
    return group
  }

  return { turn, facade, cage, link, pipes, strung, bracket, roof, cat, build }
}
