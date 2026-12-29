import * as T from 'three'
import { jarLid } from './lid'
import { random } from '../../../../engine/objects'
import { shopReflection } from '../../../materials/shop-reflection'

// A square-shouldered clear plastic shop jar under a wide red screw lid, after cutout goods-1 (P15): clouded and
// scratched sides, a faded paper slip stuck off centre and whatever it holds. Metres; stands on y = 0, facing -z.

const serif = '"PMingLiU", "Noto Serif TC", serif'
function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  return map
}

// How far a rounded square of half width 1 reaches in direction a.
const square = (a: number, sharp: number) => (Math.abs(Math.cos(a)) ** sharp + Math.abs(Math.sin(a)) ** sharp) ** (-1 / sharp)
// Turn a lathed shape into a rounded square; sharp 2 leaves it round.
function squared(g: T.BufferGeometry, sharp: (y: number) => number) {
  const at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), k = square(Math.atan2(z, x), sharp(at.getY(i)))
    at.setXYZ(i, x * k, at.getY(i), z * k)
  }
  g.computeVertexNormals()
  return g
}

let skin: T.CanvasTexture | undefined
// Alpha carries the clouding: a greasy haze, dust settled low, scratches and two soft reflections.
function clouding() {
  return skin ??= texture(1024, 512, g => {
    const r = random(1511)
    g.fillStyle = 'rgba(176,160,122,.24)'; g.fillRect(0, 0, 1024, 512)
    const low = g.createLinearGradient(0, 512, 0, 300)
    low.addColorStop(0, 'rgba(108,86,52,.62)'); low.addColorStop(1, 'rgba(120,100,66,0)')
    g.fillStyle = low; g.fillRect(0, 300, 1024, 212)
    for (let i = 0; i < 520; i++) {
      g.fillStyle = r() < .55 ? `rgba(96,74,44,${r() * .12})` : `rgba(236,232,214,${r() * .1})`
      g.beginPath(); g.ellipse(r() * 1024, r() * 512, 2 + r() * r() * 30, 2 + r() * r() * 22, r() * 3, 0, 7); g.fill()
    }
    g.lineWidth = 1.2
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 512, a = (r() - .5) * 1.4, n = 6 + r() * r() * 70
      g.strokeStyle = `rgba(255,252,240,${.1 + r() * .25})`
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * n, y + Math.sin(a) * n); g.stroke()
    }
    // Corners of the square catch the light.
    for (let k = 0; k < 4; k++) {
      const x = (k + .5) * 256, band = g.createLinearGradient(x - 26, 0, x + 26, 0)
      band.addColorStop(0, 'rgba(255,255,250,0)'); band.addColorStop(.5, `rgba(255,255,250,${k % 2 ? .18 : .3})`); band.addColorStop(1, 'rgba(255,255,250,0)')
      g.fillStyle = band; g.fillRect(x - 26, 40, 52, 430)
    }
  })
}

function slip(name: string, seed: number) {
  return texture(160, 384, g => {
    const r = random(seed)
    // Cut by hand and worn: ragged edges, one corner gone.
    g.beginPath(); g.moveTo(8, 6)
    for (let x = 24; x <= 152; x += 16) g.lineTo(x, 4 + r() * 8)
    g.lineTo(152, 330 + r() * 16); g.lineTo(118, 378)
    for (let x = 102; x >= 6; x -= 16) g.lineTo(x, 372 + r() * 8)
    g.closePath(); g.clip()
    g.fillStyle = '#d3b463'; g.fillRect(0, 0, 160, 384)
    g.strokeStyle = '#8f2014'; g.lineWidth = 6; g.strokeRect(18, 18, 124, 346)
    g.fillStyle = '#86160e'; g.font = `700 82px ${serif}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    ;[...name].forEach((ch, i) => g.fillText(ch, 80, 100 + i * 100))
    g.font = `700 30px ${serif}`; g.fillText('\u{6bcf}\u{5169}\u{516b}\u{6beb}', 80, 318, 112)
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() < .6 ? `rgba(84,50,18,${r() * .22})` : `rgba(238,230,205,${r() * .2})`
      g.beginPath(); g.ellipse(r() * 160, r() * r() * 384, 1 + r() * r() * 16, 1 + r() * r() * 26, r() * 3, 0, 7); g.fill()
    }
  })
}

// tint browns the plastic of an old jar; a new one is left white.
export function preserveJar({ half, height, contents, name, seed, tint = '#ffffff' }: { half: number, height: number, contents: T.Mesh, name: string, seed: number, tint?: string }) {
  const g = new T.Group(), r = random(seed)
  // Form the beads in the wall itself. Keep the neck inside the lip of the lid.
  const shoulder = height * .76
  const points = [
    [0, .006], [half * .8, .003], [half * .93, 0], [half, .011],
    [half + .0012, .013], [half + .0012, .014], [half, .016],
    [half, shoulder - .002], [half + .0012, shoulder], [half, shoulder + .002],
    [half * .96, height * .84], [half * .8, height * .92], [half * .72, height * .945],
    [half * .74, height * .955], [half * .72, height * .965], [half * .72, height],
  ].map(([x, y]) => new T.Vector2(x, y))
  const sharp = (y: number) => y < height * .8 ? 5 : 5 - 3 * Math.min(1, (y - height * .8) / (height * .14))
  // Fit the actual heap, including tilted fruit and the raised ends of the peel.
  const fill = contents.geometry
  fill.computeBoundingBox()
  const { min, max } = fill.boundingBox!
  const floor = .0063
  const rise = Math.min(1, (shoulder - floor) / (max.y - min.y))
  contents.position.y += floor - min.y * rise
  fill.scale(.97, rise, .97)
  const at = fill.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    const reach = (half - .0035) * square(Math.atan2(z, x), 5)
    const d = Math.hypot(x, z)
    if (d > reach) {
      at.setX(i, x * reach / d)
      at.setZ(i, z * reach / d)
    }
  }
  fill.computeBoundingBox()
  fill.computeBoundingSphere()
  contents.castShadow = contents.receiveShadow = true
  ;(contents.material as T.MeshStandardMaterial).color.set('#a8988a')
  // A trace of their own glow keeps a shop's lift light from washing the dark fruit out to grey.
  ;(contents.material as T.MeshStandardMaterial).emissive.set('#0c0502')
  g.add(contents)
  const plastic = new T.MeshStandardMaterial({ map: clouding(), color: tint, transparent: true, depthWrite: false, roughness: .08, metalness: .05, envMapIntensity: 1.6, emissive: '#d8d0b0', emissiveIntensity: .012 })
  const body = squared(new T.LatheGeometry(points, 64), sharp)
  // Extra rows at the beads must not stretch the dust up the sides.
  const uv = body.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setY(i, body.getAttribute('position').getY(i) / height)
  g.add(new T.Mesh(body, plastic))
  // Keep the reflection skin just outside the moulded wall.
  const shine = new T.MeshStandardMaterial({ color: '#000000', roughness: .09, envMap: shopReflection(), envMapIntensity: 3.5,
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })
  g.add(new T.Mesh(squared(new T.LatheGeometry(points.slice(3), 64), sharp).scale(1.007, 1, 1.007), shine))
  const lid = jarLid(half, Math.floor(r() * 0xffffffff))
  lid.position.y = height - .008
  lid.rotation.y = r() * Math.PI * 2
  g.add(lid)
  // The paper slip follows the front face and wraps a little round one corner.
  const paper = new T.PlaneGeometry(half * 1.02, height * .6, 14, 1).rotateY(Math.PI)
  const p = paper.getAttribute('position')
  const shift = (r() < .5 ? -1 : 1) * half * .42
  paper.rotateZ((r() - .5) * .05)
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(-1, (p.getX(i) + shift) / half), k = square(a, 5) * (half + .0012)
    p.setXYZ(i, Math.cos(a) * k, p.getY(i), Math.sin(a) * k)
  }
  paper.computeVertexNormals()
  const map = slip(name, seed)
  const label = new T.Mesh(paper, new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05, side: T.DoubleSide }))
  label.position.y = height * .41
  g.add(label)
  return g
}
