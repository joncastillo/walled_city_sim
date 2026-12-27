import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'

// A pump-up dentist's chair of the 1950s and 60s, after cutout clinic-1 (P17): cream enamel pedestal, cracked black
// vinyl seat, back, leg rest and headrest, padded arms and a ribbed foot plate. Metres; stands on y = 0, facing -z.
// Seat top is at .75.

function texture(draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  draw(c.getContext('2d')!, random(seed))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
function blotches(g: CanvasRenderingContext2D, r: () => number, n: number, size: number, tone: string, strength: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * 512, y = r() * 512, s = 2 + r() * r() * size, fade = g.createRadialGradient(x, y, 0, x, y, s)
    fade.addColorStop(0, `rgba(${tone},${r() * strength})`); fade.addColorStop(1, `rgba(${tone},0)`)
    g.fillStyle = fade; g.fillRect(x - s, y - s, s * 2, s * 2)
  }
}
let maps: { enamel: T.Texture, vinyl: T.Texture } | undefined
function skins() {
  return maps ??= {
    // Yellowed enamel: soft handling stains and a few chips through to the iron.
    enamel: texture((g, r) => {
      g.fillStyle = '#d6cfba'; g.fillRect(0, 0, 512, 512)
      blotches(g, r, 260, 70, '122,92,44', .12)
      blotches(g, r, 90, 40, '245,242,228', .2)
      for (let i = 0; i < 46; i++) {
        const x = r() * 512, y = r() * 512, s = 1 + r() * r() * 7
        g.fillStyle = '#8a6a40'; g.beginPath(); g.ellipse(x, y, s, s * (.4 + r() * .6), r() * 3, 0, 7); g.fill()
        g.fillStyle = '#2e241a'; g.beginPath(); g.ellipse(x, y, s * .5, s * .3, r() * 3, 0, 7); g.fill()
      }
    }, 1701),
    // Black vinyl gone grey where bodies rub it, with creases and short splits showing the weave.
    vinyl: texture((g, r) => {
      g.fillStyle = '#1b1918'; g.fillRect(0, 0, 512, 512)
      blotches(g, r, 70, 150, '120,108,96', .22)
      blotches(g, r, 500, 12, '0,0,0', .4)
      for (let i = 0; i < 260; i++) {
        let x = r() * 512, y = r() * 512, a = r() * 7
        const split = i < 6
        g.strokeStyle = split ? 'rgba(140,118,92,.6)' : `rgba(150,140,128,${.06 + r() * .14})`
        g.lineWidth = split ? 1.8 : 1
        g.beginPath(); g.moveTo(x, y)
        for (let k = 0; k < (split ? 5 : 8); k++) { a += (r() - .5) * .9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y) }
        g.stroke()
      }
    }, 1702),
  }
}

// A stuffed pad: a rounded box pinched at the seams and swelling on its +y face.
function pad(w: number, h: number, d: number, swell: number, waist = 0) {
  const g = new RoundedBoxGeometry(w, h, d, 8, h * .48), at = g.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / (w / 2), v = at.getZ(i) / (d / 2), y = at.getY(i)
    const dome = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v)
    at.setY(i, y > 0 ? y + dome * swell : y)
    at.setX(i, at.getX(i) * (1 - waist * (1 - v * v) + waist * .3 * v))
  }
  g.computeVertexNormals()
  return g
}
// The welt sewn round a pad's top edge.
function welt(w: number, d: number, y: number, radius = .04) {
  const points: T.Vector3[] = [], x = w / 2 - .006, z = d / 2 - .006
  for (const [cx, cz, from] of [[x - radius, z - radius, 0], [-x + radius, z - radius, 1], [-x + radius, -z + radius, 2], [x - radius, -z + radius, 3]])
    for (let k = 0; k <= 5; k++) { const a = (from + k / 5) * Math.PI / 2; points.push(new T.Vector3(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius)) }
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, true, 'catmullrom', .2), 120, .0048, 6, true)
}
const tube = (points: number[][], radius: number, parts = 32) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p as [number, number, number]))), parts, radius, 10)
const lathe = (profile: number[][], seg = 48) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), seg)
const block = (w: number, h: number, d: number, round = .012) => new RoundedBoxGeometry(w, h, d, 3, round)

export function dentistChair() {
  const g = new T.Group(), { enamel, vinyl } = skins()
  const lit = (map: T.Texture, roughness: number, glow: number) => new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow })
  const materials = {
    paint: lit(enamel, .3, .06), hide: new T.MeshStandardMaterial({ map: vinyl, roughness: .36, bumpMap: vinyl, bumpScale: .6 }),
    chrome: new T.MeshStandardMaterial({ color: '#c6c7c2', roughness: .22, metalness: .9 }),
    rubber: new T.MeshStandardMaterial({ color: '#2a2724', roughness: .85 }),
  }
  const parts: Record<keyof typeof materials, T.BufferGeometry[]> = { paint: [], hide: [], chrome: [], rubber: [] }
  const add = (kind: keyof typeof materials, geometry: T.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    geometry.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)))
    parts[kind].push(geometry.index ? geometry.toNonIndexed() : geometry)
  }

  // Cast base: a stepped round foot on a rubber ring, with its bright skirting band and floor bolts.
  add('rubber', new T.TorusGeometry(.325, .012, 8, 64), 0, .012, 0, Math.PI / 2)
  add('paint', lathe([[0, .012], [.335, .012], [.338, .03], [.325, .052], [.27, .062], [.255, .09], [.17, .115], [.13, .17], [.115, .2], [0, .2]]))
  add('chrome', new T.TorusGeometry(.337, .0055, 8, 72), 0, .031, 0, Math.PI / 2)
  for (let i = 0; i < 4; i++) add('chrome', new T.CylinderGeometry(.012, .014, .012, 6), Math.cos(i * 1.57 + .8) * .295, .062, Math.sin(i * 1.57 + .8) * .295)
  // Column, collar and the polished ram it rises on.
  add('paint', lathe([[0, 0], [.118, 0], [.108, .04], [.1, .19], [.118, .2], [.118, .23], [.092, .24], [0, .24]]), 0, .19, 0)
  add('chrome', new T.CylinderGeometry(.058, .058, .14, 32), 0, .49, 0)
  for (const y of [.43, .555]) add('chrome', new T.TorusGeometry(.064, .008, 8, 40), 0, y, 0, Math.PI / 2)
  // Saddle casting under the seat.
  add('paint', block(.3, .07, .34, .03), 0, .575, .01)
  add('paint', block(.47, .055, .45, .022), 0, .628, 0)
  // Pump pedal at the side, and the recline lever with its knob.
  add('chrome', tube([[.09, .14, .02], [.24, .11, .02], [.37, .085, .02]], .014))
  add('rubber', block(.09, .024, .13), .41, .085, .02, 0, 0, -.12)
  add('chrome', tube([[-.2, .6, .1], [-.3, .57, .08], [-.335, .66, .02]], .009))
  add('rubber', new T.SphereGeometry(.024, 16, 12), -.336, .672, .016)

  // Seat.
  add('hide', pad(.49, .09, .47, -.014), 0, .7, -.005)
  add('hide', welt(.49, .47, 0), 0, .744, -.005)
  // Back: leaning away, on a painted shell with a spine bracket.
  const lean = .22, back = new T.Matrix4().makeTranslation(0, .76, .235).multiply(new T.Matrix4().makeRotationX(lean))
  const onBack = (kind: keyof typeof materials, geometry: T.BufferGeometry, x: number, y: number, z: number) => {
    geometry.translate(x, y, z).applyMatrix4(back)
    parts[kind].push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  onBack('hide', pad(.41, .085, .58, .022, .1).rotateX(-Math.PI / 2), 0, .33, 0)
  onBack('paint', block(.37, .52, .035, .016), 0, .33, .052)
  onBack('paint', block(.09, .4, .045, .018), 0, .16, .085)
  onBack('chrome', new T.CylinderGeometry(.022, .022, .035, 20).rotateX(Math.PI / 2), 0, .24, .115)
  // Headrest on two sliding rods.
  for (const x of [-.05, .05]) onBack('chrome', new T.CylinderGeometry(.009, .009, .22, 12), x, .68, .04)
  onBack('paint', block(.14, .05, .045), 0, .61, .045)
  onBack('hide', pad(.25, .08, .16, .02).rotateX(-Math.PI / 2), 0, .79, -.012)
  onBack('paint', block(.18, .1, .025), 0, .79, .037)
  onBack('chrome', new T.CylinderGeometry(.016, .016, .24, 16).rotateZ(Math.PI / 2), 0, .72, .045)

  // Arms: a bent enamel casting each side carrying a padded rest with a bright end cap.
  for (const s of [-1, 1]) {
    add('paint', tube([[s * .21, .62, .14], [s * .3, .66, .17], [s * .315, .8, .16], [s * .305, .9, .1]], .026))
    add('paint', tube([[s * .21, .62, -.12], [s * .28, .66, -.15], [s * .305, .8, -.14], [s * .305, .9, -.1]], .022))
    add('paint', block(.06, .028, .34), s * .305, .905, -.005)
    add('hide', pad(.085, .05, .33, .01), s * .305, .94, -.01)
    add('chrome', new T.SphereGeometry(.022, 16, 10), s * .305, .915, -.185)
  }
  // Leg rest falling to the foot plate on two struts.
  add('hide', pad(.36, .07, .34, .012), 0, .55, -.355, -1.05)
  add('paint', block(.32, .3, .025), 0, .53, -.318, .52)
  for (const s of [-1, 1]) add('chrome', tube([[s * .11, .6, -.16], [s * .15, .4, -.36], [s * .17, .24, -.5]], .015))
  add('paint', tube([[0, .22, -.1], [0, .15, -.3], [0, .17, -.52]], .034))
  // The foot plate, tipped up at the toe, with raised ribs and an upturned lip.
  const plate = (kind: keyof typeof materials, geometry: T.BufferGeometry, x: number, y: number, z: number) => {
    geometry.translate(x, y, z).applyMatrix4(new T.Matrix4().makeTranslation(0, .215, -.6).multiply(new T.Matrix4().makeRotationX(.2)))
    parts[kind].push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  plate('paint', block(.44, .03, .24), 0, 0, 0)
  plate('chrome', block(.38, .006, .19, .002), 0, .017, 0)
  for (let i = 0; i < 9; i++) plate('rubber', block(.008, .006, .16, .002), -.16 + i * .04, .022, 0)
  plate('chrome', block(.44, .035, .014, .005), 0, .022, -.12)

  for (const [kind, list] of Object.entries(parts) as [keyof typeof materials, T.BufferGeometry[]][]) {
    const mesh = new T.Mesh(mergeGeometries(list)!, materials[kind])
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  // A square of paper towel clipped over the headrest.
  const paper = new T.PlaneGeometry(.15, .17, 8, 10), at = paper.getAttribute('position'), r = random(1703)
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    at.setXYZ(i, at.getX(i) * (1 + (r() - .5) * .05), y - Math.max(0, y - .05) * .5, -Math.max(0, y - .05) * .9 + (r() - .5) * .004 + Math.abs(at.getX(i)) * .06)
  }
  paper.computeVertexNormals()
  paper.rotateY(Math.PI).translate(0, .775, -.078).applyMatrix4(back)
  g.add(new T.Mesh(paper, new T.MeshStandardMaterial({ color: '#e9e6da', roughness: .9, side: T.DoubleSide })))
  return g
}
