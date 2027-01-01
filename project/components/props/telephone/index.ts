import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { clearDial, cradleFork, handsetGrip } from './fine'

// Polished black bakelite, a little lifted from black so its shoulders catch the light.
let bakelite: T.Material, chrome: T.Material, dialCard: T.Material, rubber: T.Material
function finishes() {
  bakelite ??= new T.MeshStandardMaterial({ color: '#3c423e', roughness: .26, metalness: .2, envMapIntensity: 1.1 })
  chrome ??= new T.MeshStandardMaterial({ color: '#b9b6a8', roughness: .3, metalness: .8 })
  rubber ??= new T.MeshStandardMaterial({ color: '#171512', roughness: .85 })
  dialCard ??= printedCard(false)
}

let usedCard: T.Material
function wornCard() {
  return usedCard ??= printedCard(true)
}

function printedCard(worn: boolean) {
  const size = worn ? 512 : 256
  return new T.MeshStandardMaterial({ roughness: worn ? .78 : .55, map: canvasMap(size, size, c => {
    c.scale(size / 256, size / 256)
    c.fillStyle = '#d9cfae'
    c.fillRect(0, 0, 256, 256)
    if (worn) {
      // Paper under the lens fades differently from the enamel around the wheel.
      const shade = c.createRadialGradient(128, 128, 0, 128, 128, 128)
      shade.addColorStop(0, '#ece0bf')
      shade.addColorStop(.36, '#e4d2a9')
      shade.addColorStop(.44, '#89734c')
      shade.addColorStop(.49, '#594a33')
      shade.addColorStop(.55, '#bbaa88')
      shade.addColorStop(.73, '#d6caab')
      shade.addColorStop(.91, '#ccbc97')
      shade.addColorStop(1, '#78674d')
      c.fillStyle = shade
      c.fillRect(0, 0, 256, 256)
      const r = random(418)
      for (let i = 0; i < 14500; i++) {
        c.fillStyle = r() < .5 ? '#fff8db32' : '#54391827'
        c.fillRect(r() * 256, r() * 256, .3 + r() * .8, .5)
      }
    }
    c.fillStyle = '#211c14'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 26px sans-serif'
    // The dial is read from the front, where the foot of this picture lies: every line is turned to suit.
    const upright = (text: string, x: number, y: number) => {
      c.save(); c.translate(x, y); c.rotate(Math.PI); c.fillText(text, 0, 0); c.restore()
    }
    for (let i = 0; i < 10; i++) {
      const a = .35 + i * .5
      upright(String((i + 1) % 10), 128 - Math.cos(a) * 95, 128 + Math.sin(a) * 95)
    }
    c.strokeStyle = '#7a2418'
    c.lineWidth = worn ? 1.6 : 3
    c.beginPath(); c.arc(128, 128, 46, 0, 7); c.stroke()
    c.font = '20px sans-serif'
    upright('3-821', 128, 138)
    upright('457', 128, 114)
  }) })
}

const moulded = new Map<string, T.Material>()
// A set moulded in a colour of its own, as the telephone company also lent them out. These show years of
// use: uneven yellowing, fly specks and fine scratches, and a darker patch where `handled` hands grip it.
function plastic(color: string, handled = false) {
  const key = color + handled
  let material = moulded.get(key)
  if (!material) {
    const r = random(handled ? 2207 : 2206)
    const map = canvasMap(256, 256, c => {
      c.fillStyle = '#fbf8ee'
      c.fillRect(0, 0, 256, 256)
      const blot = (x: number, y: number, rad: number, rgb: string, a: number) => {
        const fade = c.createRadialGradient(x, y, 0, x, y, rad)
        fade.addColorStop(0, `rgba(${rgb},${a})`)
        fade.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = fade
        c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
      }
      for (let i = 0; i < 40; i++) blot(r() * 256, r() * 256, 14 + r() * 44, '168,128,54', .08 + r() * .1)
      if (handled) for (let i = 0; i < 30; i++) blot(128 + (r() - .5) * 90, r() * 256, 12 + r() * 24, '92,66,34', .16)
      for (let i = 0; i < 220; i++) {
        c.fillStyle = `rgba(66,48,26,${.15 + r() * .4})`
        c.fillRect(r() * 256, r() * 256, 1 + r() * 1.4, 1 + r() * 1.4)
      }
      for (let i = 0; i < 46; i++) {
        const x = r() * 256, y = r() * 256
        c.strokeStyle = r() < .5 ? 'rgba(255,255,250,.7)' : 'rgba(96,76,46,.3)'
        c.lineWidth = .8
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 34, y + (r() - .5) * 14); c.stroke()
      }
    })
    moulded.set(key, material = new T.MeshStandardMaterial({ color, map, roughness: .34, envMapIntensity: .8 }))
  }
  return material
}

// The rounded box arrives with every triangle separate, which shades its curves as flat bands once reshaped.
// Average the face normals, weighted by area, wherever corners meet.
function smooth(geometry: T.BufferGeometry) {
  const at = geometry.attributes.position, sums = new Map<string, T.Vector3>(), keys: string[] = []
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i); b.fromBufferAttribute(at, i + 1); c.fromBufferAttribute(at, i + 2)
    const face = new T.Vector3().subVectors(c, b).cross(new T.Vector3().subVectors(a, b))
    for (const [k, p] of [a, b, c].entries()) {
      const key = keys[i + k] = p.toArray().map(v => Math.round(v * 1e5)).join()
      const sum = sums.get(key)
      if (sum) sum.add(face)
      else sums.set(key, face.clone())
    }
  }
  const normals = keys.flatMap(key => sums.get(key)!.clone().normalize().toArray())
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
}

// Origin on the surface under the middle of the body. About 0.28 x 0.17 x 0.27 m with its cord. Black unless a colour is given.
// lead draws a short stub of line cord behind; pass false where the caller runs the line itself from (0, .03, .102).
// fine swaps in the close-up dial, handset, cradle and tighter cord (./fine.ts).
export function telephone(g: T.Group, x: number, y: number, z: number, keypad=false, color?: string, lead=true, fine: boolean | 'inset'=false) {
  finishes()
  const body = color ? plastic(color) : bakelite
  const base = new T.Group()
  g.add(base)
  base.position.set(x, y, z)
  base.rotation.y = Math.PI - .42
  const add = (geometry: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(px, py, pz)
    base.add(mesh)
    return mesh
  }
  // The body narrows towards the top and its front slopes down to the dial.
  const shell = new RoundedBoxGeometry(.205, .09, .209, 5, .026), at = shell.attributes.position
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / .09 + .5, pz = at.getZ(i)
    const front = Math.max(0, -pz / .1045)
    at.setXYZ(i, at.getX(i) * (1 - .17 * up), at.getY(i) - up * front * .026, pz * (1 - .1 * up))
  }
  smooth(shell)
  add(shell, body, 0, .052, 0)
  // The base plate shows as a dark seam under the shell, and both cords leave through rubber bushes.
  if (fine) {
    // Leave a narrow reveal below the shell at 7 mm. The feet finish just short of the plate.
    add(new RoundedBoxGeometry(.186, .0026, .19, 2, .001), rubber, 0, .0055, 0)
    const foot = new T.LatheGeometry([
      new T.Vector2(0, 0), new T.Vector2(.009, 0), new T.Vector2(.01, .0006),
      new T.Vector2(.011, .0033), new T.Vector2(.0105, .004), new T.Vector2(0, .004),
    ], 20)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(foot.clone(), rubber, sx * .08, 0, sz * .082)
  } else {
    add(new RoundedBoxGeometry(.186, .008, .19, 2, .003), rubber, 0, .0085, 0)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      rod(base, [sx * .08, 0, sz * .082], [sx * .08, .008, sz * .082], .011, '#171512', 10)
    }
  }
  rod(base, [.045, .03, .094], [.045, .03, .108], .0062, '#171512', 10)
  rod(base, [0, .03, .096], [0, .03, .11], .0062, '#171512', 10)
  const face = new T.Group()
  face.position.set(0, .0855, -.03)
  face.rotation.x = -.27
  base.add(face)
  // A moulded collar carries the dial plate down into the sloping front.
  if (!keypad) rod(face, [0, -.019, 0], [0, .001, 0], .07, body, 40)
  if (fine && !keypad) clearDial(face, fine === 'inset' ? wornCard() : dialCard, chrome, body, fine === 'inset')
  else if (keypad) {
    box(face, [0, .004, 0], [.11, .008, .12], chrome)
    for (let i = 0; i < 12; i++) {
      const key = new T.Mesh(new RoundedBoxGeometry(.022, .012, .02, 2, .004), dialCard)
      key.position.set((i % 3 - 1) * .029, .012, Math.floor(i / 3) * .027 - .04)
      face.add(key)
    }
  } else {
    rod(face, [0, 0, 0], [0, .006, 0], .072, chrome, 40)
    const card = new T.Mesh(new T.CircleGeometry(.067, 40).rotateX(-Math.PI / 2), dialCard)
    card.position.y = .0068
    face.add(card)
    // The finger wheel is a ring with ten holes, so the figures show through.
    const wheel = new T.Shape().absarc(0, 0, .064, 0, Math.PI * 2, false)
    wheel.holes.push(new T.Path().absarc(0, 0, .033, 0, Math.PI * 2, true))
    for (let i = 0; i < 10; i++) {
      const a = .35 + i * .5
      wheel.holes.push(new T.Path().absarc(-Math.cos(a) * .049, -Math.sin(a) * .049, .0105, 0, Math.PI * 2, true))
    }
    const plate = new T.ExtrudeGeometry(wheel, { depth: .004, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, curveSegments: 14 }).rotateX(-Math.PI / 2)
    const finger = new T.Mesh(plate, chrome)
    finger.position.y = .0095
    face.add(finger)
    // The finger stop sits in the gap between 1 and 0, at about four o'clock to the caller.
    rod(face, [-.059, .013, -.034], [-.038, .016, -.022], .0028, chrome, 8)
  }
  // A moulded cradle rises across the back: two saddles with horns hold the handset's neck.
  add(new RoundedBoxGeometry(.116, .028, .054, 3, .011), body, 0, .101, .064)
  for (const s of [-1, 1]) {
    if (fine) add(cradleFork(), body, s * .047, 0, .064)
    else {
      add(new RoundedBoxGeometry(.022, .033, .04, 3, .008), body, s * .047, .1255, .064)
      for (const k of [-1, 1]) add(new RoundedBoxGeometry(.018, .022, .008, 2, .0035), body, s * .047, .146, .064 + k * .0215)
    }
    const cup = new T.LatheGeometry([[0, 0], [.036, .001], [.04, .008], [.037, .018], [.024, .03], [.018, .046], [0, .05]].map(([a, b]) => new T.Vector2(a, b)), 28)
    add(cup, body, s * .1, .106, .066).rotation.z = s * .22
    // The joint where the cap screws on.
    const joint = new T.TorusGeometry(.0385, .0016, 6, 28).rotateX(Math.PI / 2).translate(0, .0135, 0)
    add(joint, body, s * .1, .106, .066).rotation.z = s * .22
  }
  // Ear and mouth pieces are screwed caps pierced with holes.
  for (const s of [-1, 1]) {
    const cap = new T.Group()
    cap.position.set(s * .1, .1058, .066)
    cap.rotation.z = s * .22
    base.add(cap)
    rod(cap, [0, -.0022, 0], [0, 0, 0], .0225, body, 24)
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2, out = i < 6 ? .012 : 0
      rod(cap, [Math.cos(a) * out, -.0026, Math.sin(a) * out], [Math.cos(a) * out, -.0021, Math.sin(a) * out], .0028, '#0d0c0b', 8)
    }
  }
  const bar = new T.CatmullRomCurve3([[-.102, .14, .066], [-.07, .156, .066], [0, .161, .066], [.07, .156, .066], [.102, .14, .066]].map(p => new T.Vector3(...p as [number, number, number])))
  const grip = color ? plastic(color, true) : body
  if (fine) add(handsetGrip(), grip, 0, 0, 0)
  else {
    add(new T.TubeGeometry(bar, 30, .018, 14), grip, 0, 0, 0)
    for (const s of [-1, 1]) add(new T.SphereGeometry(.0195, 14, 10), body, s * .102, .14, .066)
  }
  // Coiled handset cord, lying in a loop beside the body.
  const path = new T.CatmullRomCurve3([[.118, .132, .068], [.155, .07, .085], [.165, .012, .11], [.12, .009, .158], [.06, .009, .148], [.045, .03, .106]]
    .map(p => new T.Vector3(...p as [number, number, number])))
  const coil: [number, number, number][] = []
  const turns = fine ? 68 : 46, steps = turns * (fine ? 10 : 8)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, p = path.getPointAt(u), t = path.getTangentAt(u), a = u * turns * Math.PI * 2
    const side = new T.Vector3(0, 1, 0).cross(t).normalize(), up = t.clone().cross(side)
    const r = .0075 * Math.min(1, Math.min(u, 1 - u) * 14 + .25)
    p.addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r)
    coil.push([p.x, Math.max(.003, p.y), p.z])
  }
  const cord = new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(p => new T.Vector3(...p))), steps, .0021, 5)
  add(cord, body, 0, 0, 0)
  if (lead) wire(base, [[0, .03, .106], [-.02, .006, .14], [-.07, .004, .15]], .0035, '#231e1a')
  return base
}
