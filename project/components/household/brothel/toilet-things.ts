// What makes the chest with the round mirror and the stand with the tall glass read as used: old silvered glass and
// the toiletries left on the tops. Built over the Blender parts in their coordinates. The drawing shows neither
// reflection nor bottles this small, so both are inferred.
import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'

type XYZ = [number, number, number]
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
// The brothel's painted surfaces take the rose lamp light; these come from the caller so both match.
export type Paints = {
  picture: (seed: number, draw: Draw) => T.CanvasTexture
  plain: (color: string, lit?: number) => T.Material
}

const glasses = new Map<string, T.Material>()
// The room seen in old glass: papered wall, the timber post, the window and the lantern, with the silvering gone
// brown at the edge and foxed in spots. 'wide' is the glass's width over its height, so round things stay round.
function silvered(paints: Paints, wide: number) {
  const key = wide.toFixed(2)
  if (!glasses.has(key)) {
    const map = paints.picture(Math.round(wide * 100), (c, r) => {
      const w = 512 * wide, sx = 512 / w
      c.scale(sx, 1)
      // Old glass gives the room back a little soft.
      c.filter = 'blur(4px)'
      const wall = c.createLinearGradient(0, 0, w, 512)
      wall.addColorStop(0, '#a85a6a')
      wall.addColorStop(.6, '#7a3446')
      wall.addColorStop(1, '#4a1c2a')
      c.fillStyle = wall
      c.fillRect(0, 0, w, 512)
      for (let x = 14; x < w; x += 46) { c.fillStyle = 'rgba(60,14,28,.3)'; c.fillRect(x, 0, 12, 512) }
      for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(235,185,185,.3)'; c.beginPath(); c.arc(r() * w, r() * 420, 5 + r() * 3, 0, 7); c.fill() }
      // The small-paned window across the room, and the post beside it.
      c.fillStyle = 'rgba(236,150,156,.75)'
      c.fillRect(w * .08, 70, w * .34, 190)
      c.fillStyle = '#35101a'
      for (let i = 0; i <= 3; i++) c.fillRect(w * (.08 + i * .34 / 3) - 3, 70, 6, 190)
      for (let j = 0; j <= 4; j++) c.fillRect(w * .08, 68 + j * 47, w * .34, 5)
      c.fillRect(w * .72, 0, w * .08, 512)
      const glow = c.createRadialGradient(w * .62, 130, 4, w * .62, 130, 120)
      glow.addColorStop(0, 'rgba(255,120,90,.95)')
      glow.addColorStop(.35, 'rgba(225,40,40,.8)')
      glow.addColorStop(1, 'rgba(200,30,40,0)')
      c.fillStyle = glow
      c.fillRect(w * .62 - 120, 10, 240, 240)
      // The quilt and the iron bed end low down.
      c.fillStyle = '#6e1a28'
      c.beginPath(); c.moveTo(0, 410); c.bezierCurveTo(w * .3, 350, w * .6, 420, w, 385); c.lineTo(w, 512); c.lineTo(0, 512); c.fill()
      c.fillStyle = '#b4707c'
      c.beginPath(); c.ellipse(w * .2, 405, w * .16, 30, -.12, 0, 7); c.fill()
      // Two long streaks of light on the glass.
      c.fillStyle = 'rgba(255,232,232,.09)'
      for (const [x, broad] of [[.18, .12], [.38, .035]]) {
        c.beginPath(); c.moveTo(w * x, 512); c.lineTo(w * (x + .42), 0); c.lineTo(w * (x + .42 + broad), 0); c.lineTo(w * (x + broad), 512); c.fill()
      }
      // Failed silvering: a brown-black edge and clusters of spots, thickest at the foot.
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.filter = 'none'
      for (let i = 0; i < 520; i++) {
        const edge = r() < .75, a = r() * 6.283, q = edge ? .44 + r() * .12 : r() * .5
        const x = 256 + Math.cos(a) * q * 512, y = edge && i % 3 === 0 ? 512 - r() * r() * 90 : 256 + Math.sin(a) * q * 512
        c.fillStyle = r() < .3 ? 'rgba(190,160,120,.35)' : `rgba(24,10,8,${.2 + r() * .45})`
        c.beginPath(); c.ellipse(x, y, (.6 + r() * r() * 7) * sx * .7, .6 + r() * r() * 5, 0, 0, 7); c.fill()
      }
    })
    // The Blender parts' coordinates run the other way up from a canvas.
    map.flipY = false
    glasses.set(key, new T.MeshLambertMaterial({ color: '#555555', map, emissive: '#7a6468', emissiveMap: map }))
  }
  return glasses.get(key)!
}

let water: T.Material | undefined
// The green label of the toilet water sold everywhere in Hong Kong. No maker's name is shown.
function waterLabel(paints: Paints) {
  if (!water) {
    const map = paints.picture(89, c => {
      c.fillStyle = '#d9d2b4'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#2f6a4a'
      c.fillRect(0, 0, 512, 70)
      c.fillRect(0, 442, 512, 70)
      c.textAlign = 'center'
      c.font = 'bold 118px serif'
      // Twice round the bottle, so one shows from any side.
      for (const x of [128, 384]) Array.from(String.fromCharCode(0x82b1, 0x9732, 0x6c34)).forEach((word, i) => {
        c.fillStyle = '#8c2430'
        c.fillText(word, x, 180 + i * 116)
      })
    })
    water = new T.MeshLambertMaterial({ map, emissive: '#6a2030', emissiveMap: map })
  }
  return water
}

const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) => {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const turned = (g: T.Object3D, at: XYZ, profile: [number, number][], material: T.Material) =>
  add(g, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 20), material, at)

function toiletWater(g: T.Object3D, paints: Paints, x: number, y: number, z: number) {
  turned(g, [x, y, z], [[0, 0], [.022, 0], [.025, .006], [.025, .098], [.012, .122], [.009, .14], [.011, .143], [0, .143]], paints.plain('#8fb4a0', .14))
  add(g, new T.CylinderGeometry(.0256, .0256, .062, 24, 1, true), waterLabel(paints), [x, y + .052, z])
  turned(g, [x, y + .142, z], [[0, 0], [.012, 0], [.012, .018], [0, .02]], paints.plain('#2f6a4a'))
}
// An open box of face powder, its puff left in it and the lid laid by.
function powder(g: T.Object3D, paints: Paints, x: number, y: number, z: number) {
  const card = paints.plain('#c9607a', .1)
  turned(g, [x, y, z], [[0, 0], [.034, 0], [.035, .022], [.031, .022], [.03, .012], [0, .012]], card)
  turned(g, [x, y + .012, z], [[.03, 0], [.02, .004], [0, .005]], paints.plain('#e8cdb8', .14))
  turned(g, [x + .006, y + .016, z - .004], [[0, 0], [.02, 0], [.022, .006], [.014, .012], [0, .013]], paints.plain('#e9a9b4', .14))
  add(g, new T.TorusGeometry(.009, .0022, 5, 12, Math.PI), paints.plain('#8c2430'), [x + .006, y + .029, z - .004])
  const lid = turned(g, [x - .052, y + .001, z + .026], [[0, 0], [.036, 0], [.036, .007], [0, .008]], card)
  lid.rotation.z = .04
}
function hairpins(g: T.Object3D, paints: Paints, x: number, y: number, z: number) {
  const steel = paints.plain('#2b2426', .06)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.3, u = x + Math.cos(i * 4.1) * .018, w = z + Math.sin(i * 2.9) * .012
    rod(g, [u, y + .002, w], [u + Math.cos(a) * .034, y + .002 + (i % 3) * .001, w + Math.sin(a) * .034], .0011, steel, 4)
  }
}
function lipstick(g: T.Object3D, paints: Paints, x: number, y: number, z: number) {
  rod(g, [x, y, z], [x, y + .034, z], .009, paints.plain('#c49a52', .1), 12)
  rod(g, [x, y + .034, z], [x, y + .048, z], .007, paints.plain('#a5101c', .2), 12)
  rod(g, [x - .03, y + .009, z + .012], [x + .006, y + .009, z + .03], .009, paints.plain('#c49a52', .1), 12)
}
// Grime that gathers round the feet, so the legs meet the boards.
function seat(g: T.Object3D, width: number, depth: number, z: number) {
  const patch = contactShadow(width, depth, .011)
  patch.position.z = z
  g.add(patch)
}
function reglaze(g: T.Object3D, material: T.Material) {
  g.traverse(o => { if (o instanceof T.Mesh && (o.material as T.Material).name === 'br-glass') o.material = material })
}

export function onDresser(g: T.Object3D, paints: Paints) {
  reglaze(g, silvered(paints, 1))
  const top = .706
  toiletWater(g, paints, -.235, top, -.085)
  powder(g, paints, -.085, top, -.035)
  lipstick(g, paints, .235, top, .085)
  hairpins(g, paints, .085, top, .148)
  // A snapshot tucked into the rim of the mirror.
  const photo = new T.Group()
  add(photo, new T.PlaneGeometry(.052, .068), paints.plain('#d8cbb0', .14), [0, 0, 0])
  add(photo, new T.PlaneGeometry(.042, .05), paints.plain('#6a4a44', .14), [0, .004, .001])
  add(photo, new T.CircleGeometry(.009, 12), paints.plain('#c99a86', .14), [0, .012, .002])
  add(photo, new T.PlaneGeometry(.026, .022), paints.plain('#2e1c22', .14), [0, -.01, .002])
  photo.position.set(.092, .9, -.07)
  photo.rotation.z = -.22
  g.add(photo)
  seat(g, .76, .52, 0)
}

export function onStand(g: T.Object3D, paints: Paints) {
  reglaze(g, silvered(paints, .47))
  const top = .676
  toiletWater(g, paints, -.19, top, -.025)
  // A squat jar of vanishing cream with its tin lid.
  turned(g, [.0, top, -.02], [[0, 0], [.024, 0], [.028, .006], [.028, .03], [.022, .034], [0, .034]], paints.plain('#e4ded0', .12))
  turned(g, [.0, top + .034, -.02], [[0, 0], [.024, 0], [.024, .01], [0, .012]], paints.plain('#3f6a8c'))
  lipstick(g, paints, .19, top, .02)
  hairpins(g, paints, -.02, top, .14)
  seat(g, .62, .46, .03)
}
