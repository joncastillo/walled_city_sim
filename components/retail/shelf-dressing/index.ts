import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { box, random } from '../../../engine/objects'

// An open plank cabinet after years of use: boards sagged under their loads, end boards bowed, rubbed round
// on their front arrises and split at the foot, a back of separate planks that have shrunk apart, newsprint
// over each shelf edge, a nosing rubbed pale, cleats, nail heads with rust runs, and shade in the corners.
// The cabinet's front is -X, its back planks' faces at x = .183, its end boards' inner faces at z = +-.405
// before they bow. Every size here is inferred; none is a recorded measurement.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Half the clear width between the end boards, and the board thickness.
const INNER = .405, THICK = .039

let paper: T.Material | undefined, worn: T.Material | undefined, nail: T.Material | undefined
let shade: T.Material | undefined, rust: T.Material | undefined, gap: T.Material | undefined

function materials() {
  if (!paper) {
    const map = bakedMap(maps, 'shelf-newsprint', true)
    map.wrapS = T.RepeatWrapping
    paper = new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide })
  }
  worn ??= new T.MeshStandardMaterial({ color: '#7c5a38', roughness: .5 })
  nail ??= new T.MeshStandardMaterial({ color: '#3a302a', roughness: .5, metalness: .6 })
  // The inside of a split or an open joint.
  gap ??= new T.MeshLambertMaterial({ color: '#1c120b' })
  // Dark at the top edge of the picture, fading to nothing, broken up by settled dirt.
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 64, c => {
    const fade = c.createLinearGradient(0, 0, 0, 64)
    fade.addColorStop(0, 'rgba(8,4,0,.78)'); fade.addColorStop(.35, 'rgba(8,4,0,.36)'); fade.addColorStop(1, 'rgba(8,4,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 64)
    const r = random(4091)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(22,13,5,${.08 + r() * .3})`
      c.beginPath()
      c.ellipse(r() * 128, r() ** 2.4 * 44, .6 + r() * 3.5, .5 + r() * 1.8, 0, 0, 7)
      c.fill()
    }
  }) })
  rust ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(32, 128, c => {
    const run = c.createLinearGradient(0, 0, 0, 128)
    run.addColorStop(0, 'rgba(96,48,22,.6)'); run.addColorStop(1, 'rgba(96,48,22,0)')
    c.fillStyle = run
    c.beginPath(); c.moveTo(9, 0); c.lineTo(23, 0); c.lineTo(17, 128); c.lineTo(14, 80); c.fill()
  }) })
}

// Move every vertex of a geometry, then light it by its new shape.
function reshape(geometry: T.BufferGeometry, move: (at: T.Vector3) => void) {
  const position = geometry.attributes.position, point = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    move(point.fromBufferAttribute(position, i))
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
}

// A box cut finely enough to bend, with the timber's grain along each face's longer side at true scale.
function timber(size: [number, number, number], cuts: [number, number, number], wood: T.Material, shift: number) {
  const geometry = new T.BoxGeometry(...size, ...cuts)
  const { position, normal, uv } = geometry.attributes, tile: number = wood.userData.grain ?? 1
  for (let i = 0; i < uv.count; i++) {
    const face = [normal.getX(i), normal.getY(i), normal.getZ(i)].findIndex(v => Math.abs(v) > .5)
    const [long, short] = [0, 1, 2].filter(axis => axis !== face).sort((a, b) => size[b] - size[a])
    const point = [position.getX(i), position.getY(i), position.getZ(i)]
    uv.setXY(i, point[long] / tile + shift, point[short] / tile + shift * 3)
  }
  return new T.Mesh(geometry, wood)
}

function sheet(parent: T.Object3D, w: number, h: number, material: T.Material, at: [number, number, number], turn: [number, number, number], cuts = 1) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h, cuts, 1), material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn, 'YXZ')
  parent.add(mesh)
  return mesh
}

// A sheet laid in the cabinet's own frame, so that it can follow a bent board.
function skin(parent: T.Object3D, w: number, h: number, material: T.Material, at: [number, number, number], turn: [number, number, number], follow: (at: T.Vector3) => void) {
  const geometry = new T.PlaneGeometry(w, h, 24, 2)
  geometry.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at),
    new T.Quaternion().setFromEuler(new T.Euler(...turn, 'YXZ')), new T.Vector3(1, 1, 1)))
  reshape(geometry, follow)
  const mesh = new T.Mesh(geometry, material)
  parent.add(mesh)
  return mesh
}

// Carry what was just put on a board down onto its sagged top.
function seat(cabinet: T.Object3D, pieces: T.Object3D[], dip: (z: number) => number) {
  cabinet.updateWorldMatrix(true, false)
  const bounds = new T.Box3(), centre = new T.Vector3()
  for (const piece of pieces) {
    // A loose set gathered in a group at the origin is seated piece by piece.
    if ((piece as T.Group).isGroup && piece.position.lengthSq() === 0) {
      piece.updateWorldMatrix(false, false)
      seat(cabinet, piece.children, dip)
      continue
    }
    if (bounds.setFromObject(piece).isEmpty()) continue
    piece.position.y -= dip(cabinet.worldToLocal(bounds.getCenter(centre)).z)
  }
}

// An end board, .42 deep and .05 thick, standing on the floor. `bow` is how far it has sprung outward.
function endBoard(cabinet: T.Object3D, side: number, height: number, bow: (y: number) => number, seed: number, wood: T.Material) {
  const r = random(seed), board = timber([.42, height, .05], [2, 48, 4], wood, r())
  const chips = Array.from({ length: 49 }, () => r() ** 5)
  const slant = (r() - .5) * .08
  reshape(board.geometry, p => {
    const y = p.y + height / 2, front = p.x < -.209, arris = Math.abs(p.z) > .024
    if (front && arris) {
      // Hands and sacks round the front corners; kicks and mop water take more off the foot.
      const bite = .003 + .009 * chips[Math.round(y / height * 48)] + .007 * Math.max(0, 1 - y / .12)
      p.x += bite
      p.z -= Math.sign(p.z) * bite * .45
    }
    // The sawn top is a little out of square.
    if (y > height - .001) p.y -= Math.max(0, p.z * slant)
    p.y += height / 2
    p.z += side * (INNER + .025 + bow(y))
  })
  cabinet.add(board)
  // A split running up the grain from the foot, widest at the floor.
  const long = .07 + r() * .17, lean = (r() - .5) * .012, z = side * (INNER + .025 + (r() - .5) * .012)
  const split = new T.PlaneGeometry(1, long, 1, 10)
  const kinks = Array.from({ length: 11 }, () => (r() - .5) * .0035)
  reshape(split, p => {
    const up = p.y / long + .5, edge = Math.sign(p.x)
    const y = up * long, across = z + lean * up + kinks[Math.round(up * 10)] * up + edge * .002 * (1 - up)
    // The plane's width turns to run along z, facing out of the front.
    p.set(-.2104, y + .001, across + side * bow(y))
  })
  split.computeVertexNormals()
  cabinet.add(new T.Mesh(split, gap!))
}

// Build the carcass of a cabinet `height` tall. Call `shelf` for each board from the bottom up, put the goods
// on it at its flat height, and call `settle` after the last so that they all rest on the sagged boards.
export function openCabinet(cabinet: T.Object3D, height: number, seed: number, wood: T.Material) {
  materials()
  const r = random(seed * 613 + 41)
  const bows = [-1, 1].map(() => .0015 + r() * .0045)
  const bow = (side: number) => (y: number) => bows[side < 0 ? 0 : 1] * Math.sin(Math.PI * T.MathUtils.clamp(y / height, 0, 1))
  // Where the inner face of an end board stands at height y.
  const inner = (side: number, y: number) => side * (INNER + bow(side)(y))

  for (const side of [-1, 1]) {
    endBoard(cabinet, side, height, bow(side), seed * 131 + side + 7, wood)
    // Floor grime splashed up the front.
    sheet(cabinet, .044, .24, shade!, [-.2108, .12, side * .43], [0, -Math.PI / 2, 0]).rotateZ(Math.PI)
  }

  // Five back planks of uneven width, shrunk apart, with darkness in the joints.
  const widths = Array.from({ length: 5 }, () => .8 + r() * .4), whole = widths.reduce((a, b) => a + b)
  let from = -INNER
  for (const [i, share] of widths.entries()) {
    const wide = share / whole * INNER * 2, joint = .0015 + r() * .003
    const proud = r() * .002
    box(cabinet, [.196 + proud, height / 2 - r() * .004, from + wide / 2], [.026, height - .012, wide - joint], wood)
    if (i) box(cabinet, [.203, height / 2, from], [.004, height - .03, .007], gap!)
    from += wide
  }

  // One board across the cabinet, sagged between the end boards it is nailed to.
  function board(y: number, thick: number, chance: () => number) {
    const depth = .003 + chance() ** 2 * .006, skew = (chance() - .5) * .35
    const dip = (z: number) => {
      const t = T.MathUtils.clamp(z / INNER, -1, 1)
      return depth * (1 - t * t) * (1 + skew * t)
    }
    const plank = timber([.36, thick, INNER * 2], [3, 1, 32], wood, chance())
    reshape(plank.geometry, p => {
      // Stretch the ends to meet the bowed boards, leaving no daylight.
      p.z *= (INNER + bow(Math.sign(p.z))(y)) / INNER
      p.y += y - dip(p.z)
    })
    cabinet.add(plank)
    return dip
  }
  board(height - .02, .04, r)

  let loaded: { from: number, dip: (z: number) => number } | undefined
  function settle() {
    if (loaded) seat(cabinet, cabinet.children.slice(loaded.from), loaded.dip)
    loaded = undefined
  }

  // One shelf whose flat height is y at its centre line.
  function shelf(y: number, seed: number) {
    settle()
    const r = random(seed), top = y + THICK / 2, under = y - THICK / 2
    const dip = board(y, THICK, r)
    const bend = (p: T.Vector3) => { p.y -= dip(p.z) }
    // The liner is one length of newsprint a board, shifted so no two shelves repeat, and hanging a little askew.
    const slip = (r() - .5) * .01
    const skirt = skin(cabinet, .8, .05, paper!, [-.1815, y - .024, 0], [0, -Math.PI / 2, 0], p => {
      p.y -= dip(p.z) - p.z * slip - .0012 * Math.sin(p.z * 37 + seed)
      p.x -= .0012 * (1 + Math.sin(p.z * 61 + seed)) * T.MathUtils.clamp((y - p.y) / .05, 0, 1)
    })
    const uv = skirt.geometry.attributes.uv, shift = r()
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + shift)

    // The nosing follows the sag, with shallow hollows where goods are dragged out.
    const hollows = [r(), r()].map(at => (at - .5) * .6)
    const edge = new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => {
      const z = -.4 + i / 30
      const hollow = hollows.reduce((sum, at) => sum + Math.exp(-(((z - at) / .045) ** 2)), 0) * .0022
      return new T.Vector3(-.1795 + hollow * .5, top - .005 - dip(z) - hollow, z)
    }))
    cabinet.add(new T.Mesh(new T.TubeGeometry(edge, 32, .0052, 8), worn!))

    for (const side of [-1, 1]) {
      const wall = inner(side, y), cleat = inner(side, under)
      box(cabinet, [.01, under - .009, cleat - side * .007], [.33, .018, .014], worn!)
      // Two nails through the end board into the shelf, one of them weeping rust.
      for (const x of [-.196, -.165]) {
        const head = new T.Mesh(new T.SphereGeometry(.0034, 7, 4), nail!)
        head.position.set(x - .0145, y + (r() - .5) * .007, wall + side * .025)
        head.scale.x = .5
        cabinet.add(head)
      }
      if (r() < .6) {
        const long = .05 + r() * .06
        sheet(cabinet, .012, long, rust!, [-.2106, y - long / 2, wall + side * (.025 + (r() - .5) * .004)], [0, -Math.PI / 2, 0])
      }
    }

    // Shade: at the back of the board, on the back planks under it, against both ends, and in the corners under it.
    skin(cabinet, .81, .13, shade!, [.117, top + .0006, 0], [-Math.PI / 2, -Math.PI / 2, 0], bend)
    skin(cabinet, .81, .17, shade!, [.1822, under - .085, 0], [0, -Math.PI / 2, 0], bend)
    for (const side of [-1, 1]) {
      skin(cabinet, .33, .06, shade!, [.015, top + .0008, side * .375], [-Math.PI / 2, side < 0 ? 0 : Math.PI, 0], p => {
        p.z += inner(side, top) - side * INNER
        p.y -= dip(p.z)
      })
      sheet(cabinet, .36, .1, shade!, [.003, under - .05, inner(side, under - .05) - side * .0008], [0, side < 0 ? 0 : Math.PI, 0])
    }
    loaded = { from: cabinet.children.length, dip }
  }

  return { shelf, settle }
}
