// Surface grain and small fittings for the pieces in the 8/F and 9/F rooms of Mei's building. Make, wear and placing
// are inferred: there is no close photograph of these rooms. Each block is keyed by the name a room module uses.
import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { draftProps } from '../../../components/household/home-props/drafts'
import { contactShadow } from '../../../components/vehicles/contact-shadow'

type Grain = 'wood' | 'cloth' | 'rush' | 'wear'
const maps = new Map<Grain, T.Texture>()
// Near-white grain, so that a piece keeps its own colour and gains a surface.
function grain(kind: Grain) {
  let map = maps.get(kind)
  if (map) return map
  map = canvasMap(256, 256, c => {
    const r = random(kind.length * 977 + kind.charCodeAt(0))
    c.fillStyle = '#eeeae2'; c.fillRect(0, 0, 256, 256)
    if (kind === 'wood') for (let i = 0; i < 170; i++) {
      const x = r() * 256
      c.strokeStyle = r() < .7 ? 'rgba(74,42,18,' + (.12 + r() * .34) + ')' : 'rgba(255,244,214,.4)'
      c.lineWidth = .6 + r() * 2.4
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 14 - 7, 80, x + r() * 14 - 7, 170, x, 256); c.stroke()
    }
    if (kind === 'cloth' || kind === 'rush') {
      const step = kind === 'rush' ? 9 : 4
      for (let n = 0; n < 256; n += step) {
        c.fillStyle = 'rgba(60,44,28,' + (.14 + r() * .2) + ')'; c.fillRect(0, n, 256, step * .35)
        c.fillStyle = 'rgba(60,44,28,' + (.06 + r() * .14) + ')'; c.fillRect(n, 0, step * .35, 256)
      }
    }
    // Handling, damp and dust on everything.
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, d = 5 + r() * r() * 44, g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, 'rgba(74,60,40,' + (.06 + r() * .2) + ')'); g.addColorStop(1, 'rgba(74,60,40,0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .6 ? 'rgba(40,30,18,.3)' : 'rgba(255,250,232,.5)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  maps.set(kind, map)
  return map
}

const soft = /^(mat|settee|mei-hungbed|tubebunk|scrolls|hungwall|shrinealtar)$/
const finished = new Map<string, T.Material>()
// Gives each plain painted part a grain to suit its colour. Glowing, clear and already mapped parts are left alone.
function surface(piece: T.Object3D, kind: string) {
  piece.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (o as T.SkinnedMesh).isSkinnedMesh || Array.isArray(mesh.material) || !mesh.geometry.attributes.uv) return
    const m = mesh.material as T.MeshStandardMaterial
    if (!m.color || m.map || m.transparent || (m as unknown as T.MeshBasicMaterial).isMeshBasicMaterial || m.emissive?.getHex()) return
    const hsl = m.color.getHSL({ h: 0, s: 0, l: 0 }, T.SRGBColorSpace)
    const type: Grain = hsl.h > .03 && hsl.h < .11 && hsl.s > .25 && hsl.l < .42 ? 'wood'
      : kind === 'mat' && hsl.l > .5 ? 'rush' : soft.test(kind) && hsl.s > .2 ? 'cloth' : 'wear'
    const key = m.uuid + type
    let made = finished.get(key)
    if (!made) {
      const copy = m.clone()
      copy.map = grain(type)
      finished.set(key, made = copy)
    }
    mesh.material = made
  })
}

const brass = () => paint('#9c7f3e'), iron = () => paint('#4a4640'), wood = () => paint('#5a3a22'), cloth = () => paint('#d8d2c0')

// The modelled table's plain dark frame (its first part, under .71 m) gives way to the drafted one, shaped apron and legs.
function draftedTable(piece: T.Object3D) {
  const body = draftProps.get('longtable-body')
  let old: T.Mesh | undefined
  piece.updateMatrixWorld(true)
  piece.traverse(o => {
    const mesh = o as T.Mesh
    if (!old && mesh.isMesh && new T.Box3().setFromObject(mesh).max.y < .71) old = mesh
  })
  if (!body || !old) return
  const material = old.material
  old.removeFromParent()
  body.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh) return
    const made = new T.Mesh(mesh.geometry.clone(), material)
    piece.add(made)
  })
}

// Fittings, in the piece's own frame: feet at y 0, its back to -Z.
export function dressRoomPiece(piece: T.Object3D, kind: string) {
  if (kind === 'longtable') draftedTable(piece)
  surface(piece, kind)
  piece.updateMatrixWorld(true)
  const b = new T.Box3().setFromObject(piece)
  if (b.isEmpty()) return
  const { min, max } = b, w = max.x - min.x, d = max.z - min.z, cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2
  const r = random(kind.length * 131 + 7)
  if (kind === 'hungwall') {
    // A tear-off calendar and a feather duster on nails at the free end.
    const x = min.x + .1, z = min.z + .07
    box(piece, [x, 1.22, z], [.16, .2, .008], cloth()); box(piece, [x, 1.34, z + .004], [.18, .055, .012], paint('#a32a20'))
    box(piece, [x, 1.2, z + .006], [.06, .08, .004], paint('#2a2622'))
    rod(piece, [max.x - .08, 1.3, z], [max.x - .08, .98, z + .01], .009, wood(), 6)
    for (let i = 0; i < 26; i++) rod(piece, [max.x - .08, 1.0, z + .01], [max.x - .08 + (r() - .5) * .11, .84 + r() * .07, z + .01 + (r() - .5) * .05], .005, paint(i % 3 ? '#6e4a2a' : '#c9b48a'), 4)
  }
  if (kind === 'longtable') {
    // A fringed red front cloth and a brass incense holder with three sticks.
    box(piece, [cx, .55, max.z + .006], [w * .92, .24, .006], paint('#96231b'))
    box(piece, [cx, .64, max.z + .01], [w * .914, .025, .004], brass())
    for (let i = 0; i < 24; i++) box(piece, [cx - w * .44 + i * w * .0383, .41, max.z + .007], [.008, .045, .003], brass())
  }
  if (kind === 'mat') {
    // A folded quilt at the foot, bound edges, and slippers left beside.
    for (let k = 0; k < 3; k++) box(piece, [max.x - .2, max.y + .022 + k * .036, cz], [.34 - k * .02, .034, d * .86], paint(['#7a3b33', '#c9bfa4', '#4f6476'][k]))
    for (const s of [-1, 1]) box(piece, [cx, .124, cz + s * (d / 2 - .012)], [w, .012, .026], paint('#4f6476'))
    for (const s of [-1, 1]) box(piece, [min.x + .3 + s * .07, .016, max.z + .09], [.09, .028, .22], paint('#3f5a48')).rotation.y = s * .12
  }
  if (kind === 'mei-drawers') {
    box(piece, [cx, max.y + .004, cz], [w * .9, .006, d * .9], cloth())
    for (const [dx, h, tone] of [[-.09, .13, '#a5402f'], [0, .08, '#54707c'], [.08, .1, '#b59a5c']] as const) rod(piece, [cx + dx, max.y, cz], [cx + dx, max.y + h, cz], .028, paint(tone), 10)
  }
  if (kind === 'mei-hungbed') {
    // A rolled quilt tied with tape at one end of the platform.
    const y = min.y + (max.y - min.y) * .3, x = min.x + .17
    rod(piece, [x, y, min.z + .14], [x, y, max.z - .14], .085, paint('#8c4a3c'), 14)
    for (const t of [-.2, .2]) rod(piece, [x, y, cz + t - .012], [x, y, cz + t + .012], .089, cloth(), 14)
  }
  if (kind === 'paperdoor') {
    // A timber frame, two butt hinges and a ring pull on its plate.
    for (const s of [-1, 1]) box(piece, [s * .445, 1.01, .035], [.07, 2.02, .08], wood())
    box(piece, [0, 2.035, .035], [.96, .07, .08], wood())
    for (const y of [.35, 1.6]) { box(piece, [-.4, y, .064], [.05, .11, .012], iron()); rod(piece, [-.412, y - .065, .068], [-.412, y + .065, .068], .009, iron(), 8) }
    box(piece, [.3, .95, .068], [.06, .11, .012], brass())
    const ring = new T.Mesh(new T.TorusGeometry(.03, .006, 6, 18), brass()); ring.position.set(.3, .925, .085); piece.add(ring)
  }
  if (kind === 'scrolls') {
    // Turned rollers at head and foot, with their end knobs and the hanging cord.
    for (const y of [min.y - .006, max.y + .006]) {
      rod(piece, [min.x - .03, y, cz], [max.x + .03, y, cz], .012, wood(), 8)
      for (const x of [min.x - .035, max.x + .035]) rod(piece, [x - .012, y, cz], [x + .012, y, cz], .02, brass(), 8)
    }
    wire(piece, [[min.x, max.y + .01, cz], [cx, max.y + .11, cz], [max.x, max.y + .01, cz]], .003, '#2e2418')
  }
  if (kind === 'settee') {
    // Two bolsters against the arms and a folded newspaper on the seat.
    const y = min.y + (max.y - min.y) * .53
    for (const s of [-1, 1]) {
      const x = cx + s * (w / 2 - .14)
      rod(piece, [x, y, cz - .14], [x, y, cz + .2], .07, paint('#b8a67c'), 14)
      rod(piece, [x, y, cz + .2], [x, y, cz + .212], .045, paint('#8c2a1c'), 14)
    }
    box(piece, [cx - .12, y - .062, cz + .14], [.26, .008, .19], paint('#cfc8b4')).rotation.y = .3
  }
  if (kind === 'shrinealtar') {
    // Ash heaped in a brass burner before the images, with sticks and drifting stubs, and a pair of oil cups.
    const y = max.y * .42, z = max.z + .02
    box(piece, [cx, y - .012, z - .02], [.44, .016, .14], wood())
    rod(piece, [cx, y, z], [cx, y + .07, z], .055, brass(), 16)
    rod(piece, [cx, y + .07, z], [cx, y + .074, z], .05, paint('#a8a49a'), 16)
    for (let i = 0; i < 7; i++) { const dx = (r() - .5) * .05; rod(piece, [cx + dx, y + .07, z], [cx + dx * 2.4, y + .2 + r() * .05, z + (r() - .5) * .04], .0022, paint('#9a3a28'), 4) }
    for (const s of [-1, 1]) rod(piece, [cx + s * .15, y - .004, z], [cx + s * .15, y + .045, z], .022, brass(), 12)
  }
  if (kind === 'stool' && d > .1) {
    // Stretchers between the crossed legs and a flat rush pad tied on the seat.
    rod(piece, [min.x + .05, max.y * .3, cz], [max.x - .05, max.y * .3, cz], .011, wood(), 8)
    const pad = new T.Mesh(new T.CylinderGeometry(w * .4, w * .42, .022, 24), new T.MeshStandardMaterial({ color: '#b59a62', map: grain('rush'), roughness: .9 }))
    pad.position.set(cx, max.y + .01, cz); piece.add(pad)
  }
  if (kind === 'table') {
    rod(piece, [cx - w * .28, .2, cz], [cx + w * .28, .2, cz], .012, iron(), 8)
    // Melon seed husks and a newspaper under the edge.
    for (let i = 0; i < 40; i++) box(piece, [cx + (r() - .5) * w, .003, cz + (r() - .5) * d], [.012, .004, .007], paint('#b9a67a')).rotation.y = r() * 3
  }
  if (kind === 'tubebunk') {
    // The mosquito net gathered and tied at a corner post, rubber feet under all four.
    for (const x of [min.x + .03, max.x - .03]) for (const z of [min.z + .03, max.z - .03]) rod(piece, [x, 0, z], [x, .045, z], .03, paint('#1e1c19'), 10)
    const net = new T.MeshStandardMaterial({ color: '#c9cbbd', map: grain('cloth'), roughness: .95 })
    const bundle = new T.Mesh(new T.LatheGeometry([[.008, -.34], [.04, -.26], [.065, -.08], [.03, .02], [.075, .14], [.05, .3], [.01, .34]].map(([x, y]) => new T.Vector2(x, y)), 12), net)
    bundle.position.set(max.x - .05, max.y - .42, max.z - .05); piece.add(bundle)
    rod(piece, [max.x - .05, max.y - .41, max.z - .05], [max.x - .05, max.y - .385, max.z - .05], .036, paint('#8c2a1c'), 10)
  }
  if (kind === 'tubelight') {
    // End caps, two hanging chains and a pull cord with its bead. They sit on the batten (2.38 up, on the piece's
    // back line): the piece's bounds take in its flex and cord, and caps that tall read as black boards.
    const y = 2.38
    for (const x of [min.x + .02, max.x - .02]) {
      box(piece, [x, y, 0], [.02, .078, .058], iron())
      for (let k = 0; k < 5; k++) { const link = new T.Mesh(new T.TorusGeometry(.011, .0028, 4, 8).scale(1, 1.5, 1), iron()); link.position.set(x, y + .05 + k * .027, 0); link.rotation.y = k % 2 ? Math.PI / 2 : 0; piece.add(link) }
    }
    rod(piece, [max.x - .07, y - .03, 0], [max.x - .07, y - .45, 0], .0022, cloth(), 4)
    rod(piece, [max.x - .07, y - .47, 0], [max.x - .07, y - .45, 0], .009, paint('#a32a20'), 8)
  }
  if (kind === 'tvcabinet' || kind === 'tvchest') {
    // A crocheted runner hanging over the front edge below the set, and brass drop pulls.
    const top = kind === 'tvchest' ? max.y * .62 : max.y * .5
    for (let i = 0; i < 11; i++) box(piece, [cx - w * .3 + i * w * .06, top - .022 - (i % 2) * .012, max.z + .004], [w * .056, .044 + (i % 2) * .024, .003], cloth())
    for (const s of [-1, 1]) { const ring = new T.Mesh(new T.TorusGeometry(.018, .004, 5, 14), brass()); ring.position.set(cx + s * w * .12, top * .55, max.z + .006); piece.add(ring) }
  }
  if (kind === 'wallclock') {
    // A brass bezel and a short pendulum case below.
    const y = (min.y + max.y) / 2, radius = Math.min(w, max.y - min.y) / 2
    const bezel = new T.Mesh(new T.TorusGeometry(radius * .9, radius * .09, 8, 32), brass()); bezel.position.set(cx, y, max.z); piece.add(bezel)
    box(piece, [cx, min.y - .085, min.z + .03], [radius * 1.1, .17, .05], wood())
    rod(piece, [cx, min.y - .01, min.z + .058], [cx, min.y - .11, min.z + .058], .004, brass(), 6)
    rod(piece, [cx, min.y - .12, min.z + .055], [cx, min.y - .12, min.z + .064], .026, brass(), 16)
  }
  if (kind === 'blankshelf') {
    // Angle brackets under the shelves and a chalked stock card on each.
    for (const y of [min.y, min.y + (max.y - min.y) * .5]) {
      for (const x of [min.x + .08, max.x - .08]) {
        box(piece, [x, y - .07, min.z + .008], [.022, .14, .012], iron())
        rod(piece, [x, y - .13, min.z + .012], [x, y - .006, min.z + d * .75], .007, iron(), 6)
      }
      box(piece, [cx, y - .03, max.z + .002], [.11, .055, .004], cloth())
    }
  }
  if (kind === 'bristlebin') {
    // Two iron hoops round the pail and bristles spilt round its foot.
    for (const t of [.18, .55]) { const hoop = new T.Mesh(new T.TorusGeometry(w * .44, .007, 6, 28).rotateX(Math.PI / 2), iron()); hoop.position.set(cx, max.y * t, cz); piece.add(hoop) }
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.3, far = w * .5 + r() * .09, x = cx + Math.cos(a) * far, z = cz + Math.sin(a) * far, turn = r() * 6.3
      rod(piece, [x, .004, z], [x + Math.cos(turn) * .05, .004, z + Math.sin(turn) * .05], .0016, paint(i % 3 ? '#b99a5a' : '#6a4a2a'), 3)
    }
  }
  if (kind === 'brushrail') {
    // S hooks over the rail and the ceiling straps that carry it.
    const y = max.y
    for (const x of [min.x + .04, max.x - .04]) box(piece, [x, y + .09, cz], [.022, .2, .006], iron())
    for (let x = min.x + .12; x < max.x - .08; x += .17) { const hook = new T.Mesh(new T.TorusGeometry(.019, .0035, 4, 12, 4.4), iron()); hook.position.set(x, y - .012, cz); hook.rotation.y = Math.PI / 2; piece.add(hook) }
  }
  if (kind === 'brushtable') {
    // A glue pot on a ring, offcuts and curls of shaving on the floor, and a sacking apron hung off the end.
    const x = min.x + .14, y = max.y - .02
    if (w > .8) { rod(piece, [x, y - .06, cz], [x, y + .04, cz], .05, paint('#2e2c28'), 14); rod(piece, [x, y + .04, cz], [x + .09, y + .11, cz], .007, wood(), 6) }
    for (let i = 0; i < 34; i++) {
      const curl = new T.Mesh(new T.TorusGeometry(.012 + r() * .014, .0025, 3, 10, 4 + r() * 2), paint(i % 2 ? '#c9a66a' : '#a8824a'))
      curl.position.set(cx + (r() - .5) * w * .9, .008, cz + (r() - .5) * d); curl.rotation.set(-Math.PI / 2, r(), r() * 6); piece.add(curl)
    }
    box(piece, [max.x - .1, max.y * .66, max.z + .006], [.17, .34, .008], new T.MeshStandardMaterial({ color: '#8a7652', map: grain('cloth'), roughness: .95 }))
  }
}

// What each seated or working figure has on the floor by them. Positions are the figures' own, in the world.
export function dressFigure(parent: T.Object3D, kind: string, x: number, y: number, z: number) {
  const r = random(Math.round(x * 97 + z * 41) + 1009)
  const at = new T.Group(); at.position.set(x, y, z); parent.add(at)
  const mat = (radius: number, tone: string) => {
    const m = new T.Mesh(new T.CylinderGeometry(radius, radius * 1.04, .016, 28), new T.MeshStandardMaterial({ color: tone, map: grain('rush'), roughness: .95 }))
    m.position.y = .01; at.add(m)
    for (const t of [.55, .9]) { const ring = new T.Mesh(new T.TorusGeometry(radius * t, .004, 4, 32).rotateX(Math.PI / 2), paint('#6a5230')); ring.position.y = .019; at.add(ring) }
    const shade = contactShadow(radius * 2.5, radius * 2.5, .004); at.add(shade)
  }
  if (kind.startsWith('worshipper')) mat(.24, ['#b59a62', '#9a3a28', '#a8884e'][Number(kind.slice(-1)) - 1])
  if (kind === 'homesit2') {
    mat(.27, '#8f7a52')
    for (const s of [-1, 1]) box(at, [-.32, .028, s * .07], [.22, .024, .085], paint('#4f6476'))
    rod(at, [-.3, .018, .26], [-.3, .11, .26], .035, paint('#d9d6ca'), 14)
  }
  if (kind.startsWith('brushmaker')) {
    const n = Number(kind.slice(-1))
    for (let i = 0; i < 46; i++) {
      const px = (r() - .5) * .55, pz = .12 + (r() - .5) * .4, turn = r() * 6.3
      rod(at, [px, .005, pz], [px + Math.cos(turn) * .06, .005, pz + Math.sin(turn) * .06], .0018, paint(i % 3 ? '#b99a5a' : '#4a3420'), 3)
    }
    // Each keeps something different by the feet: a mug, a tray of backs, a tin of wire, a flask or a rag.
    const sx = .3, sz = -.05
    if (n === 1) { rod(at, [sx, 0, sz], [sx, .1, sz], .04, paint('#d9d6ca'), 14); rod(at, [sx, .1, sz], [sx, .106, sz], .042, paint('#2f4a72'), 14) }
    if (n === 2) for (let k = 0; k < 4; k++) box(at, [sx, .012 + k * .024, sz], [.16, .022, .06], paint('#a8824a')).rotation.y = (r() - .5) * .5
    if (n === 3) { rod(at, [sx, 0, sz], [sx, .08, sz], .055, paint('#8b8c84'), 14); rod(at, [sx, .08, sz], [sx, .095, sz], .03, paint('#9a7a3a'), 14) }
    if (n === 4) { rod(at, [sx, 0, sz], [sx, .24, sz], .045, paint('#a5402f'), 14); rod(at, [sx, .24, sz], [sx, .29, sz], .026, paint('#b9bcb4'), 12) }
    if (n === 5) for (let k = 0; k < 3; k++) box(at, [sx + (r() - .5) * .06, .01 + k * .014, sz], [.13, .014, .1], paint(k % 2 ? '#54707c' : '#8a8478')).rotation.y = r()
    const shade = contactShadow(.6, .6, .004); at.add(shade)
  }
}
