import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded, paintedMap } from '../../../materials/painted'

// Materials and a part collector for the podium shop row. Everything of one material becomes one mesh.

// Shaded walls under a canopy still read, as they do in the street photographs: a little of their own light.
const lit = (map: T.Texture, glow = .12, color = '#ffffff') => new T.MeshLambertMaterial({ map, color, emissive: '#fff0d8', emissiveMap: map, emissiveIntensity: glow })

function speckle(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) { c.fillStyle = r() < .5 ? 'rgba(45,36,24,.2)' : 'rgba(255,248,230,.12)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
}

// A roller shutter's paint: grime under each slat, rust from the guides, hand marks and kicked road dirt at the foot.
function shutterMap(seed: number, base: string) {
  return canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 15.4) { c.fillStyle = 'rgba(30,28,22,.3)'; c.fillRect(0, y, 512, 3); c.fillStyle = 'rgba(255,255,250,.16)'; c.fillRect(0, y + 7, 512, 3) }
    for (let i = 0; i < 90; i++) {
      const x = r() < .4 ? (r() < .5 ? r() * 40 : 512 - r() * 40) : r() * 512, y = r() * 300, long = 40 + r() * 220
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, r() < .5 ? 'rgba(110,62,28,.5)' : 'rgba(46,40,30,.35)'); run.addColorStop(1, 'rgba(90,60,30,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * r() * 9, long)
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = 330 + r() * 180, s = 10 + r() * 46, patch = c.createRadialGradient(x, y, 0, x, y, s)
      patch.addColorStop(0, r() < .6 ? 'rgba(58,46,30,.45)' : 'rgba(128,70,30,.45)'); patch.addColorStop(1, 'rgba(80,60,36,0)')
      c.fillStyle = patch; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    const foot = c.createLinearGradient(0, 512, 0, 420)
    foot.addColorStop(0, 'rgba(62,48,30,.75)'); foot.addColorStop(1, 'rgba(62,48,30,0)')
    c.fillStyle = foot; c.fillRect(0, 420, 512, 92)
    speckle(c, r, 512, 512, 2600)
  })
}

// Distempered plaster with a painted dado, stains, a calendar and a few pasted price slips.
function wallMap(seed: number, upper: string, dado: string) {
  return canvasMap(512, 384, c => {
    const r = random(seed)
    c.fillStyle = upper; c.fillRect(0, 0, 512, 384)
    c.fillStyle = dado; c.fillRect(0, 238, 512, 146)
    c.fillStyle = 'rgba(30,22,14,.6)'; c.fillRect(0, 235, 512, 5)
    for (let i = 0; i < 80; i++) {
      const x = r() * 512, y = r() * 384, s = 8 + r() * r() * 70, stain = c.createRadialGradient(x, y, 0, x, y, s)
      stain.addColorStop(0, 'rgba(70,50,26,.22)'); stain.addColorStop(1, 'rgba(70,50,26,0)')
      c.fillStyle = stain; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    const cx = 60 + r() * 340
    c.fillStyle = '#e9e2cc'; c.fillRect(cx, 56, 54, 80); c.fillStyle = '#a82a20'; c.fillRect(cx, 56, 54, 22)
    c.fillStyle = '#2a241c'; for (let y = 86; y < 130; y += 9) for (let x = cx + 6; x < cx + 50; x += 7.5) c.fillRect(x, y, 3, 4)
    for (let i = 0; i < 3; i++) {
      const x = 20 + r() * 450, y = 40 + r() * 130, red = r() < .6
      c.fillStyle = red ? '#9c3428' : '#d8ceb0'; c.fillRect(x, y, 24, 70)
      c.fillStyle = red ? '#e2c46e' : '#221c14'; c.font = '700 17px "KaiTi", "Noto Serif CJK TC", serif'; c.textAlign = 'center'
      ;[...(r() < .5 ? '\u73fe\u6c23\u8cb7\u8ce3' : '\u8ca8\u771f\u50f9\u5be6')].forEach((ch, k) => c.fillText(ch, x + 12, y + 18 + k * 16))
    }
    speckle(c, r, 512, 384, 1200)
    // The shade that gathers under the ceiling, along the floor and in the corners of a shallow room.
    for (const [x0, y0, x1, y1, a] of [[0, 0, 0, 150, .62], [0, 384, 0, 320, .5], [0, 0, 70, 0, .45], [512, 0, 442, 0, .45]]) {
      const shade = c.createLinearGradient(x0, y0, x1, y1)
      shade.addColorStop(0, 'rgba(14,10,6,' + a + ')'); shade.addColorStop(1, 'rgba(14,10,6,0)')
      c.fillStyle = shade; c.fillRect(0, 0, 512, 384)
    }
  })
}

// Sixteen kinds of packaged goods on one sheet: cartons, tins, jars, sacks, rolls of cloth and paper parcels.
export const GOODS = 16
function goodsMap() {
  const colours = ['#a8885a', '#b3362a', '#2f5f8a', '#d9d0b4', '#4f7a4e', '#c99a2e', '#8a6a44', '#d8d3c4', '#7a2f4a', '#3f7f80', '#b9aa88', '#5a4a38', '#c4643a', '#e3d9bc', '#33456a', '#9c9a8c']
  const words = ['\u751f\u62bd', '\u767d\u7cd6', '\u7c73', '\u9999\u7cbd', '\u8336\u8449', '\u9eb5', '\u7682', '\u91ac']
  return canvasMap(512, 512, c => {
    const r = random(771)
    colours.forEach((colour, i) => {
      const x = (i % 4) * 128, y = Math.floor(i / 4) * 128
      c.fillStyle = colour; c.fillRect(x, y, 128, 128)
      if (i === 6 || i === 10) {
        for (let k = 0; k < 128; k += 4) { c.fillStyle = 'rgba(60,40,18,.25)'; c.fillRect(x + k, y, 1.5, 128); c.fillRect(x, y + k, 128, 1.5) }
      } else {
        const paper = i % 3 ? '#e9e0c6' : '#a3261d'
        c.fillStyle = paper
        if (i % 4 === 0) {
          c.beginPath()
          c.ellipse(x + 64, y + 63, 52, 40, 0, 0, Math.PI * 2)
          c.fill()
        } else if (i % 4 === 1) {
          c.fillRect(x, y + 31, 128, 67)
          for (const v of [24, 102]) c.fillRect(x, y + v, 128, 3)
        } else {
          c.fillRect(x + 14, y + 34, 100, 62)
          c.strokeStyle = paper
          c.lineWidth = 2
          c.strokeRect(x + 10, y + 30, 108, 70)
        }
        c.fillStyle = i % 3 ? '#a3261d' : '#f2ead2'; c.font = '900 34px "DFKai-SB", "KaiTi", "Noto Serif CJK TC", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillText(words[i % words.length], x + 64, y + 58)
        c.fillStyle = 'rgba(40,30,20,.7)'; c.fillRect(x + 26, y + 80, 76, 5); c.fillRect(x + 38, y + 89, 52, 3)
      }
      c.fillStyle = 'rgba(25,18,10,.35)'; c.fillRect(x, y + 118, 128, 10); c.fillRect(x, y, 3, 128)
    })
    speckle(c, r, 512, 512, 2200)
  })
}

export function materials() {
  const steel = (color: string, rough = .7, metal = .3) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map: canvasMap(512, 512, c => {
    const r = random(color.charCodeAt(2) * 13 + color.charCodeAt(5))
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .3 ? 'rgba(130,70,30,.35)' : 'rgba(30,26,20,.18)'
      c.beginPath(); c.ellipse(r() * 512, r() * 512, 1 + r() * r() * 9, .8 + r() * 3, r() * 3, 0, 7); c.fill()
    }
  }) })
  const concrete = paintedMap('estateconcrete', 'color')
  return {
    shutters: [shutterMap(11, '#8d918d'), shutterMap(23, '#6f8476'), shutterMap(37, '#8b8a7c')].map(map =>
      new T.MeshStandardMaterial({ map, roughness: .52, metalness: .35, side: T.DoubleSide, emissive: '#fff0d8', emissiveMap: map, emissiveIntensity: .05 })),
    // Inside a unit the daylight falls off, so these are held well below the street's paint.
    walls: [wallMap(3, '#b9b49a', '#4f6e5c'), wallMap(8, '#c3b592', '#6e4634'), wallMap(14, '#a8b4ac', '#3f5a66')].map(map => lit(map, .13, '#77746c')),
    stairwell: lit(concrete, .04, '#6e6a5e'),
    concrete: lit(concrete, .06, '#cfc7ae'),
    floor: lit(concrete, .03, '#524c42'),
    wood: lit(paintedMap('wornenamel', 'color'), .03, '#38230f'),
    goods: lit(goodsMap(), .1, '#8e897e'),
    steel: steel('#8b8d86', .5, .5), iron: steel('#46463f', .65, .5), rubber: steel('#232322', .9, 0), enamel: steel('#d8d5c6', .35, .1),
    tube: new T.MeshBasicMaterial({ color: '#f4f6e4' }),
    mirror: new T.MeshStandardMaterial({ color: '#8fa0a4', roughness: .08, metalness: .9 }),
  }
}
export type Materials = ReturnType<typeof materials>

// Collects geometry by material; done() hands back one mesh for each.
export function parts(front: number, depth: number) {
  const lists = new Map<T.Material, T.BufferGeometry[]>()
  const add = (m: T.Material, g: T.BufferGeometry) => {
    const flat = g.index ? g.toNonIndexed() : g
    flat.clearGroups()
    let list = lists.get(m)
    if (!list) lists.set(m, list = [])
    list.push(flat)
  }
  // A box between two corners, its picture laid on in metres.
  const box = (m: T.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tile = 1.5) => {
    const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > .5 ? p.getZ(i) : p.getX(i)) / tile, (Math.abs(n.getY(i)) > .5 ? p.getZ(i) : p.getY(i)) / tile)
    add(m, g)
  }
  const rod = (m: T.Material, a: [number, number, number], b: [number, number, number], radius: number, sides = 6) => {
    const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from)
    const g = new T.CylinderGeometry(radius, radius, way.length(), sides).translate(0, way.length() / 2, 0)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate(...a)
    add(m, g)
  }
  // Point a shape's picture at one cell of the goods sheet.
  const packed = (g: T.BufferGeometry, cell: number) => {
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ((cell % 4) + .03 + uv.getX(i) * .94) / 4, (3 - Math.floor(cell / 4) + .03 + uv.getY(i) * .94) / 4)
    return g
  }
  const done = () => {
    const g = new T.Group()
    for (const [m, list] of lists) {
      const geometry = mergeGeometries(list)
      // Leave the fluorescent tubes at full brightness. The other finishes still take scene light.
      if (!(m instanceof T.MeshBasicMaterial)) {
        const at = geometry.attributes.position
        const shade = new Uint8Array(at.count * 3)
        for (let i = 0; i < at.count; i++) {
          const inset = T.MathUtils.clamp((front - at.getZ(i)) / depth, 0, 1)
          const high = T.MathUtils.smoothstep(at.getY(i), .25, 2.5)
          // Less sky reaches the back, especially just below the lintel.
          const light = 1 - inset * (.46 + .29 * high)
          shade.fill(Math.round(255 * light), i * 3, i * 3 + 3)
        }
        geometry.setAttribute('color', new T.BufferAttribute(shade, 3, true))
        m.vertexColors = true
      }
      g.add(new T.Mesh(geometry, m))
    }
    return g
  }
  return { add, box, rod, packed, done }
}
export type Parts = ReturnType<typeof parts>

/** Lay the hand-painted brush and weather picture over a name board once it arrives. */
export function weatherBoard(map: T.CanvasTexture) {
  onceLoaded('signpaint', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'multiply'
    c.drawImage(image, 0, 0, image.width, image.height * .3, 0, 0, canvas.width, canvas.height)
    c.globalCompositeOperation = 'source-over'
    map.needsUpdate = true
  })
}
