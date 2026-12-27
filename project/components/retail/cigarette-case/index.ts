import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { pbrFinish } from '../../../materials/pbr/maps'
import { caseFittings } from './fittings'
import { packet } from './pack'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

const brands = [['\u{91d1}\u{7345}', '#b3271e', '#f4e3ae'], ['\u{6d77}\u{71d5}', '#e9e2d0', '#1d4c86'], ['\u{7d05}\u{68c9}', '#e8dfc9', '#b02a22'], ['\u{7fe0}\u{7389}', '#2c6a4b', '#eddcaa'], ['\u{96d9}\u{9db4}', '#c9a03a', '#5f1d16']]

let signMaterial: T.Material | undefined
function printed(name: string) {
  if (!signMaterial) {
    const file = name + '.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    signMaterial = new T.MeshStandardMaterial({ map, roughness: .6 })
  }
  return signMaterial
}

// Two panes sliding in an alloy track, smeared where fingers push them, the front one left a little open.
let smeared: T.Material | undefined, alloy: T.Material | undefined
function slidingGlass(g: T.Group, width: number, height: number, depth: number) {
  alloy ??= new T.MeshStandardMaterial({ color: '#8d8f88', roughness: .45, metalness: .7 })
  smeared ??= new T.MeshPhongMaterial({ transparent: true, depthWrite: false, shininess: 90, specular: '#8a9490', map: canvasMap(256, 512, c => {
    const r = random(4409)
    c.fillStyle = 'rgba(207,224,220,.07)'
    c.fillRect(0, 0, 256, 512)
    // Fingerprints by the pull, faint wiping streaks, and dust settled along the foot.
    for (let i = 0; i < 45; i++) {
      c.fillStyle = `rgba(225,222,205,${.025 + r() * .05})`
      c.beginPath(); c.ellipse(205 + (r() - .5) * r() * 90, 250 + (r() - .5) * 130, 2 + r() * 3, 3 + r() * 5, r(), 0, 7); c.fill()
    }
    c.lineWidth = 2
    for (let i = 0; i < 26; i++) {
      const x = r() * 220, y = r() * 440
      c.strokeStyle = `rgba(230,236,230,${.025 + r() * .04})`
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 30, y - 6 - r() * 14, x + 40 + r() * 50, y + r() * 10); c.stroke()
    }
    const dust = c.createLinearGradient(0, 430, 0, 512)
    dust.addColorStop(0, 'rgba(150,132,100,0)')
    dust.addColorStop(1, 'rgba(150,132,100,.4)')
    c.fillStyle = dust
    c.fillRect(0, 430, 256, 82)
  }) })
  const wide = width / 2 + .014, foot = .027
  for (const [x, z] of [[-width / 4, depth - .009], [width / 4 - .045, depth - .002]]) {
    box(g, [x, foot + height / 2, z], [wide, height, .003], smeared)
    for (const y of [foot + .004, foot + height - .004]) box(g, [x, y, z], [wide, .008, .006], alloy)
    for (const s of [-1, 1]) box(g, [x + s * (wide / 2 - .002), foot + height / 2, z], [.004, height, .006], alloy)
  }
  // The finger pull on the front pane.
  box(g, [width / 4 - .045 - wide / 2 + .022, foot + height * .5, depth + .002], [.008, .07, .006], alloy)
  for (const y of [foot - .002, foot + height + .002]) box(g, [0, y, depth - .005], [width, .006, .018], alloy)
}

// A glazed counter cabinet of cigarettes with invented brands. Base at the origin, front faces +Z.
export function cigaretteCase(width = .64, height = .92, seed = 88) {
  const g = new T.Group(), r = random(seed), frame = aged('#a9aaa3'), depth = .19
  // The sides, rails and back are stepped by about a millimetre, so no two of their faces share a plane.
  box(g, [0, height / 2 + .0008, .008], [width, height, .016], '#d8d4c4')
  for (const s of [-1, 1]) box(g, [s * (width / 2 - .0112), height / 2, depth / 2], [.024, height, depth], frame)
  for (const y of [.014, height - .205, height - .012]) box(g, [0, y, depth / 2 - .0012], [width, .026, depth], frame)
  const sign = new T.Mesh(new T.PlaneGeometry(width - .05, .168), printed('prop-cigarette-sign'))
  sign.position.set(0, height - .108, depth - .004)
  g.add(sign)
  const packs = brands.map((_, i) => pbrFinish(maps, 'prop-cigarette-pack-' + i, { normalFrom: 'prop-cigarette-pack', roughFrom: 'prop-cigarette-pack', envMapIntensity: .5 }))
  const rows = 6, gap = (height - .24) / rows
  for (let row = 0; row < rows; row++) {
    const y = .03 + row * gap
    box(g, [0, y, depth / 2], [width - .05, .006, depth - .03], '#bfc0b8')
    let brand = Math.floor(r() * brands.length)
    const missing = Math.floor(r() * 9)
    const opened = (missing + 2 + Math.floor(r() * 6)) % 9
    for (let i = 0; i < 9; i++) {
      if (r() < .3) brand = (brand + 1) % brands.length
      const x = (i - 4) * .063 + (r() - .5) * .003
      if (i === missing && row % 3 !== 0) continue
      if (i === opened && row % 2 === 0) {
        // A short pile on its back. Each pack rests on the one beneath.
        const count = 1 + Math.floor(r() * 3)
        for (let j = 0; j < count; j++) {
          const pack = packet(packs[brand])
          g.add(pack)
          pack.position.set(x, y + .014 + j * .022, .108 + .018 * (r() - .5))
          pack.rotation.set(-Math.PI/2, (r() - .5) * .10, 0, 'YXZ')
        }
        continue
      }
      const retreat = i === missing || r() < .21 ? .055 : 0
      const lean = r() ** 3 * .22
      const lift = .044 * Math.cos(lean) + .011 * Math.sin(lean)
      const pack = packet(packs[brand])
      g.add(pack)
      pack.position.set(x, y + .003 + lift, .135 - retreat + .028 * (r() - .5))
      pack.rotation.set(-lean, (r() - .5) * .24, 0, 'YXZ')
    }
  }
  slidingGlass(g, width - .05, height - .23, depth)
  caseFittings(g, width, height, depth, Array.from({ length: rows }, (_, row) => .03 + row * gap))
  return g
}
