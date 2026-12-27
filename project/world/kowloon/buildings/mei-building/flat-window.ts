// The glazing of a small flat's window: two casements in the painted frame, one left ajar on its stay, old glass filmed
// with soot and rain, a pane made good with card and another taped, lined reveals and the run-off below the sill.
// In the wall's own frame: x along it, y up, +z into the room. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

let glass: T.Material | undefined, card: T.Material | undefined, stain: T.Material | undefined, iron: T.Material | undefined

function materials() {
  glass ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .08, metalness: .2, side: T.DoubleSide,
    map: canvasMap(256, 256, c => {
      const r = random(404)
      c.fillStyle = '#9fb4ae2e'
      c.fillRect(0, 0, 256, 256)
      // Soot settled in the corners and along the bottom, streaked by rain.
      for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 280]]) {
        const f = c.createRadialGradient(x, y, 6, x, y, 130)
        f.addColorStop(0, '#2a2214b0'); f.addColorStop(1, '#2a221400')
        c.fillStyle = f
        c.fillRect(0, 0, 256, 256)
      }
      for (let i = 0; i < 40; i++) {
        c.fillStyle = r() < .5 ? '#e4e8dc22' : '#3a301c38'
        c.fillRect(r() * 256, r() * 120, 1 + r() * 3, 30 + r() * 150)
      }
    }) })
  card ??= new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide, map: canvasMap(128, 128, c => {
    const r = random(405)
    c.fillStyle = '#9c7c50'
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 7) { c.fillStyle = '#00000014'; c.fillRect(0, y, 128, 3) }
    for (let i = 0; i < 30; i++) { c.fillStyle = '#3a2a1430'; c.beginPath(); c.arc(r() * 128, r() * 128, 2 + r() * 14, 0, 7); c.fill() }
    c.fillStyle = '#d8c89ac0'
    for (const [x, y] of [[4, 4], [104, 6], [6, 110], [102, 108]]) c.fillRect(x, y, 22, 12)
  }) })
  stain ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(256, 256, c => {
    const r = random(406)
    for (let i = 0; i < 44; i++) {
      const x = 14 + r() * 228, long = 30 + r() ** 2 * 220, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#2c1c0a80'); run.addColorStop(1, '#2c1c0a00')
      c.fillStyle = run
      c.fillRect(x, 0, 1.5 + r() * 6, long)
    }
  }) })
  iron ??= new T.MeshStandardMaterial({ color: '#4a3626', roughness: .5, metalness: .65 })
  return { glass, card, stain, iron }
}

export function casements(w: T.Object3D, a: number, b: number, sill: number, head: number, paint: T.Material) {
  const skin = materials(), mid = (a + b) / 2, seed = Math.round(a * 100 + sill * 37)
  const add = (to: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    to.add(mesh)
    return mesh
  }
  const bit = (to: T.Object3D, x: number, y: number, z: number, size: [number, number, number], finish: T.Material = paint) =>
    add(to, new T.BoxGeometry(...size), finish, x, y, z)
  // The cut sides of the wall, lined and painted.
  const tall = head - sill
  for (const x of [a + .004, b - .004]) bit(w, x, (sill + head) / 2, -.07, [.008, tall, .14])
  bit(w, mid, head - .004, -.07, [b - a, .008, .14])
  bit(w, mid, sill + .003, -.07, [b - a, .006, .14])
  const wide = (b - a) / 2 - .034, high = tall - .05
  for (const [i, side] of [1, -1].entries()) {
    // Hung on its jamb: 'side' runs from the hinge toward the middle.
    const leaf = new T.Group()
    leaf.position.set(side > 0 ? a + .027 : b - .027, sill + .016, .002)
    // Only the leaf clear of the curtain stands ajar.
    if (i === 1 && seed % 3) leaf.rotation.y = .16
    w.add(leaf)
    const at = (u: number) => side * u
    for (const u of [.012, wide - .012]) bit(leaf, at(u), high / 2, 0, [.024, high, .018])
    for (const y of [.016, high * .56, high - .014]) bit(leaf, at(wide / 2), y, 0, [wide - .048, y < .02 ? .032 : .022, .016])
    for (const [k, [low, top]] of [[.032, high * .56 - .011], [high * .56 + .011, high - .028]].entries()) {
      const u = at(wide / 2), y = (low + top) / 2, pane = new T.PlaneGeometry(wide - .048, top - low)
      const patched = i === 0 && k === 1
      add(leaf, pane, patched ? skin.card : skin.glass, u, y, -.002)
      if (i !== 1 || k !== 0) continue
      // A crack held with two strips of gummed paper.
      for (const [turn, long] of [[.7, .9], [-.9, .55]]) {
        const tape = new T.PlaneGeometry(.014, (top - low) * long)
        tape.rotateZ(turn * .55)
        add(leaf, tape, skin.card, u, y, .001)
      }
    }
    for (const y of [high * .16, high * .84]) add(leaf, new T.CylinderGeometry(.006, .006, .05, 8), skin.iron, 0, y, .012)
  }
  const run = Math.min(.55, sill - .1)
  add(w, new T.PlaneGeometry(b - a, run), skin.stain, mid, sill - .066 - run / 2, .0065)
}
