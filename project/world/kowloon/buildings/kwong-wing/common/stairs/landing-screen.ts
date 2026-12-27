import grilleSteel from './grille-steel.webp'
import * as T from 'three'
import { box, random, rod, type XYZ } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'
import { tag } from '../../../../../../../engine/tag'
import { scan } from '../../../../../../materials/scans'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { landingHood } from '../../plan'

// P38, viewed from the stair turn. The opening and paper share the
// narrower left leaf. The enclosure behind the screen is inferred.
// Metres above the landing, with the backing wall at local z = 0.
export function landingScreen(clearance: number, notice: T.Material) {
  const g = new T.Group()
  g.rotation.y = -Math.PI / 2
  const sill = .105, head = clearance - .064, height = head - sill
  const half = .418, split = -.026
  const mid = sill + height * .5, transom = sill + height * .754
  const upright = .022, rail = .018

  // The sheet sits behind the lips of the frame. Butt the cross rails
  // into each upright and leave the ledge in contact with the wall.
  const cover = screenEnamel(g, 2 * half + upright, split, sill, height)
  box(g, [0, sill - .021, .038], [2 * half + .048, .042, .076], '#b4ad99')
  for (const x of [-half, half])
    cover([x, sill + height / 2, .027], [upright, height, .054])
  cover([split, (sill + transom) / 2, .027], [upright, transom - sill, .054])

  const panel = grille(g)
  panel(0, transom, 2 * half - upright, head - transom, true)
  cover([0, head - rail / 2, .037], [2 * half - upright, rail, .026])
  cover([0, transom + rail / 2, .037], [2 * half - upright, rail, .026])
  for (const [start, end] of [[-half, split], [split, half]]) {
    const x = (start + end) / 2, width = end - start - upright
    const top = start < split ? mid : transom
    cover([x, (sill + top) / 2, .012], [width, top - sill, .024])
    if (start < split) panel(x, mid, width, transom - mid, false)
    for (const y of [sill + rail / 2, sill + height * .25, mid]) {
      cover([x, y, .037], [width, rail, .026])
      cover([x, y + rail / 2 - .002, .052], [width, .004, .004])
    }
  }
  // A narrow glazing bead closes the reveal below the transom rail.
  cover([(split - half) / 2, transom - .0055, .027], [split + half - upright, .011, .006])
  tag(box(g, [-.18, mid - .1, .0243], [.19, .175, .0006], notice), 'wing-stair-notice').rotation.z = -.028
  topHood(g, head, transom)
  pastedPaper(g, mid)
  return g
}

// The thin hood over the top rail is held up by the slanted strip
// visible against the mesh. Its depth and fixings are inferred.
function topHood(g: T.Group, head: number, transom: number) {
  const finish = canvasMap(512, 512, c => {
    const rand = random(3789)
    c.fillStyle = '#cdcfc8'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 790; i++) {
      const x = rand() * 512, y = rand() * 512, r = 2 + rand() ** 3 * 30
      const spot = c.createRadialGradient(x, y, 0, x, y, r)
      spot.addColorStop(0, i % 2 ? '#58493927' : '#fffde967')
      spot.addColorStop(1, '#9f968400')
      c.fillStyle = spot
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 5600; i++) {
      const x = rand() * 512, y = rand() * 512
      c.fillStyle = i % 4 ? '#fffce95a' : '#4932208c'
      c.fillRect(x, y, 1 + rand() ** 3 * 3, .4 + rand() ** 3 * 1.3)
    }
    for (const y of [48, 464]) {
      const x = y === 48 ? 255 : 259
      const rust = c.createRadialGradient(x, y, 6, x - 2, y + 3, y === 48 ? 25 : 16)
      rust.addColorStop(0, '#592d13f2')
      rust.addColorStop(.5, '#82421198')
      rust.addColorStop(1, '#64382100')
      c.fillStyle = rust
      c.fillRect(x - 28, y - 24, 56, 56)
      for (let i = 0; i < 42; i++) {
        c.fillStyle = '#5c32151e'
        c.fillRect(x - 10 + rand() * 20, y, 1 + rand() * 3, rand() ** 2 * (y === 48 ? 90 : 24))
      }
    }
  })
  const zinc = new T.MeshStandardMaterial({
    ...scan('rusty_metal_02', finish), color: '#b3bab7', roughness: 1, metalness: .25,
    normalScale: new T.Vector2(.39, .39), userData: { grain: .216 },
  })
  const { width, depth } = landingHood
  box(g, [0, head + .002, depth / 2], [width, .004, depth], zinc)
  box(g, [0, head - .007, depth - .001], [width, .014, .002], zinc)
  // The folded hem finishes behind the drip edge.
  box(g, [0, head - .013, depth - .005], [width, .002, .006], zinc)
  const foot = new T.Vector3(-.248, transom + .016, .0515)
  const top = new T.Vector3(-.298, head - .013, depth + .0015)
  const mid = foot.clone().lerp(top, .5)
  // Shear the strip to keep its cuts flush with the two flat tabs.
  const rise = top.y - foot.y
  const strip = box(g, mid.toArray(), [.031, rise, .003], zinc)
  const { position, uv: face, normal } = strip.geometry.attributes
  const scale = 416 / (512 * (rise + .014))
  for (let i = 0; i < position.count; i++) {
    const t = position.getY(i) / rise
    // The centre of the tile spans the two bolts, including the folded tabs.
    if (normal.getZ(i)) face.setXY(i, .5 + position.getX(i) / .32, .5 + position.getY(i) * scale)
    position.setX(i, position.getX(i) + t * (top.x - foot.x))
    position.setZ(i, position.getZ(i) + t * (top.z - foot.z))
  }
  strip.geometry.computeVertexNormals()
  // Fold both ends flat so the fixings pass through the strap and its support.
  for (const [p, offset] of [[foot, -.007], [top, .007]] as const) {
    const { x, z } = p, y = p.y + offset
    const tab = box(g, [x, y, z], [.031, .014, .003], zinc)
    const { uv, position: point, normal: side } = tab.geometry.attributes
    for (let i = 0; i < uv.count; i++)
      if (side.getZ(i)) uv.setXY(i, .5 + point.getX(i) / .32, (offset > 0 ? 464 : 48) / 512 + point.getY(i) * scale)
    rod(g, [x, y, z - .004], [x, y, z + .0025], .0058, '#63442d', 12)
    rod(g, [x, y, z + .0025], [x, y, z + .005], .0038, '#796d60', 12)
    box(g, [x, y, z + .0051], [.006, .0007, .0002], '#32271e').rotation.z = offset > 0 ? .52 : -.9
  }
}

// P38 shows an older sheet behind the paper. Its wording cannot be
// verified. Keep the same inferred stair notice, in traditional script.
function pastedPaper(g: T.Group, mid: number) {
  const rand = random(3149)
  const paper = canvasMap(384, 304, c => {
    c.fillStyle = '#ddc699'
    c.fillRect(0, 0, 384, 304)
    c.fillStyle = '#503f2e'
    c.font = '32px "KaiTi", "DFKai-SB", serif'
    const lines = [
      '\u5404\u4f4d\u4f4f\u6236\u8acb\u6ce8\u610f', '\u8acb\u4fdd\u6301\u6a13\u68af\u6e05\u6f54',
      '\u5207\u52ff\u5728\u6a13\u68af\u5806\u653e\u96dc\u7269', '\u8acb\u52ff\u96a8\u5730\u4e1f\u68c4\u5783\u573e',
      '\u51fa\u5165\u8acb\u96a8\u624b\u95dc\u9580', '\u591a\u8b1d\u5404\u4f4d\u5408\u4f5c',
    ]
    for (const [i, line] of lines.entries()) {
      for (const [j, ch] of [...line].entries()) {
        c.save()
        c.translate(24 + j * 39 + rand() * 6, 42 + i * 46 + rand() * 5)
        c.rotate((rand() - .5) * .16)
        c.globalAlpha = .52 + rand() * .44
        c.fillText(ch, 0, 0)
        c.restore()
      }
    }
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = i % 2 ? '#60442636' : '#fff9d347'
      c.fillRect(rand() * 384, rand() * 304, 1 + rand() * 4, 1.5)
    }
  })
  const shape = new T.PlaneGeometry(.264, .196, 18, 12)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    const curl = Math.max(0, .25 - u - v)
    const edge = Math.min(u, 1 - u, v, 1 - v) < .01
    position.setY(i, position.getY(i) + (edge ? .003 * (rand() - .5) : 0))
    position.setZ(i, .0011 + .12 * curl * curl + .0004 * Math.sin(18 * u + 5 * v))
  }
  shape.computeVertexNormals()
  const sheet = new T.Mesh(shape, new T.MeshStandardMaterial({ map: paper, roughness: .94, side: T.DoubleSide }))
  sheet.position.set(-.196, mid - .128, .024)
  sheet.rotation.z = .029
  g.add(tag(sheet, 'wing-stair-paper'))
}

// The lit backing is recessed behind the mullions. Wires sit in front
// of those bars with one 13 mm pitch across the two openings.
function grille(g: T.Group) {
  // P-H3-Image seed 300 from a drawn guide for the oxidized wire and bars.
  const patina = new T.TextureLoader().load(grilleSteel)
  patina.colorSpace = T.SRGBColorSpace
  patina.anisotropy = 4
  patina.wrapS = patina.wrapT = T.RepeatWrapping
  const metal = new T.MeshStandardMaterial({ map: patina, roughness: .39, metalness: .43 })
  return (x: number, base: number, width: number, height: number, upper: boolean) => {
    const map = canvasMap(256, 128, c => {
      const rand = random(upper ? 91 : 13)
      c.fillStyle = upper ? '#cd9e71' : '#f9efdc'
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 24; i++) {
        const u = rand() * 256, v = rand() * 128
        const patch = c.createRadialGradient(u, v, 0, u, v, 57)
        patch.addColorStop(0, i % 2 ? '#66472b55' : '#fff8d86e')
        patch.addColorStop(1, '#b8805300')
        c.fillStyle = patch
        c.fillRect(u - 57, v - 57, 114, 114)
      }
      if (upper) {
        // P38 shows warm light breaking around indistinct shapes behind the mesh.
        const light = c.createLinearGradient(0, 0, 0, 128)
        light.addColorStop(0, '#241d17ef')
        light.addColorStop(.46, '#604a3a8b')
        light.addColorStop(.84, '#fff5e1cf')
        light.addColorStop(1, '#543421be')
        c.fillStyle = light
        c.fillRect(0, 0, 256, 128)
        c.save()
        c.filter = 'blur(2.3px)'
        c.fillStyle = '#372c23b9'
        c.rotate(-.036)
        c.fillRect(-4, 54, 267, 7)
        c.fillRect(170, 14, 22, 115)
        c.fillRect(34, 61, 13, 72)
        for (let i = 0; i < 14; i++) {
          const h = 21 + rand() ** 2 * 42
          const u = rand() * 256
          c.fillRect(u, 134 - h, 3 + rand() * 19, h)
          c.fillRect(u + 1, 127 - h, 3 + rand() * 4, 10)
        }
        c.restore()
      } else {
        // The lower opening catches a brighter shaft of light and a diagonal shadow.
        c.save()
        c.filter = 'blur(1.8px)'
        const shade = c.createLinearGradient(0, 0, 0, 24)
        shade.addColorStop(0, '#251908ff')
        shade.addColorStop(1, '#382f2300')
        c.fillStyle = shade
        c.fillRect(-8, -8, 272, 32)
        c.fillStyle = '#423b32b8'
        c.fillRect(162, -4, 19, 140)
        c.fillRect(216, 45, 50, 95)
        c.beginPath()
        c.moveTo(124, 132)
        c.lineTo(222, 50)
        c.lineTo(245, 132)
        c.fill()
        c.rotate(-.37)
        c.fillRect(-56, 118, 335, 6)
        c.restore()
      }
      for (let i = 0; i < (upper ? 89 : 53); i++) {
        const u = rand() * 256, h = rand() ** 2 * 72 + 3
        const drip = c.createLinearGradient(0, 8, 0, 8 + h)
        drip.addColorStop(0, i % 3 ? '#44342593' : '#f1dab870')
        drip.addColorStop(1, '#44342500')
        c.fillStyle = drip
        c.beginPath()
        c.moveTo(u, 3)
        c.lineTo(u + .45 + rand() * 1.6, 3)
        c.lineTo(u + Math.sin(i) * 1.2, 8 + h)
        c.fill()
      }
      const film = c.createLinearGradient(0, 0, 256, 0)
      film.addColorStop(0, '#2d2317d9')
      film.addColorStop(.07, '#2d231700')
      film.addColorStop(.91, '#2d231700')
      film.addColorStop(1, '#2d2317bc')
      c.fillStyle = film
      c.fillRect(0, 0, 256, 128)
      for (const u of upper ? [71, 175] : [145]) {
        const seal = c.createLinearGradient(u - 8, 0, u + 7, 0)
        seal.addColorStop(0, '#2c211400')
        seal.addColorStop(.55, '#281d10bd')
        seal.addColorStop(1, '#251a1300')
        c.fillStyle = seal
        c.fillRect(u - 8, 0, 15, 128)
      }
      if (!upper) {
        for (let i = 0; i < 650; i++) {
          const u = i % 3 ? rand() * 256 : i % 2 ? rand() * 33 : 256 - rand() * 33
          const v = 126 - rand() ** 3 * (11 + 7 * Math.cos(u * .08))
          c.fillStyle = i % 6 ? '#35281d44' : '#ad794690'
          c.beginPath()
          c.ellipse(u, v, .3 + rand() * 1.5, .24 + rand() * .8, 0, 0, 2 * Math.PI)
          c.fill()
        }
      }
      for (let i = 0; i < 2100; i++) {
        const x = rand() * 256
        const y = i % 3 ? 122 - rand() ** 3 * 52 : rand() * 128
        c.fillStyle = i % 4 ? '#43332573' : '#ead8aa56'
        c.fillRect(x, y, .16 + rand() ** 2 * .94, .24 + rand() ** 3 * 1.6)
      }
    })
    const y = base + height / 2
    const pane = new T.MeshStandardMaterial({
      map, color: '#676b66', emissiveMap: map, emissive: '#dfd9ce',
      roughness: upper ? .19 : .24, metalness: upper ? .13 : .08,
    })
    box(g, [x, y, .002], [width, height, .004], pane)
    const firstWire = g.children.length
    const brace = base + height * (upper ? .39 : .73)
    for (const at of upper ? [-.18, .152] : [x + .025])
      box(g, [at, y, .009], [.016, height, .01], metal)
    box(g, [x, brace, .016], [width, .015, .004], metal)

    const left = x - width / 2, right = x + width / 2, top = base + height
    // Retaining strips trap the cut wire ends against the frame.
    for (const edge of [left + .003, right - .003])
      box(g, [edge, y, .0234], [.006, height, .002], metal)
    const pitch = .013
    for (let u = left + pitch / 2; u < right; u += pitch)
      rod(g, [u, base, .0191], [u, top, .0191], .0011, metal, 6)
    for (let v = base + pitch / 2; v < top; v += pitch)
      rod(g, [left, v, .0213], [right, v, .0213], .0011, metal, 6)
    // Project corrosion across both wire directions so it crosses the welds.
    for (const child of g.children.slice(firstWire)) {
      const wire = child as T.Mesh
      const { position, uv } = wire.geometry.attributes
      const point = new T.Vector3()
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyQuaternion(wire.quaternion).add(wire.position)
        uv.setXY(i, (upper ? point.x - left : right - point.x) / width, (point.y - base) / height)
      }
    }
  }
}

// A single coat over both leaves. Small chips cluster beside the rails,
// leaving the large areas of olive paint intact as in P38.
function screenEnamel(g: T.Group, width: number, split: number, sill: number, height: number) {
  const size = tier === 'low' ? 256 : 512
  const surface = (relief: boolean) => canvasMap(size, size, c => {
    c.scale(size / 512, size / 512)
    const rand = random(3809)
    c.fillStyle = relief ? '#dfdfdf' : '#658675'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 72; i++) {
      const x = rand() * 512, y = rand() * 512, r = rand() * 87 + 14
      if (relief) continue
      const wash = c.createRadialGradient(x, y, 0, x, y, r)
      wash.addColorStop(0, i % 2 ? '#44382d32' : '#dedcc81a')
      wash.addColorStop(1, '#66724800')
      c.fillStyle = wash
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 4600; i++) {
      const across = rand() < .55
      const seam = across ? Math.floor(rand() * 5) * 128 : [5, 256 + split * 512 / width, 507][i % 3]
      const along = rand() * 512, offset = (rand() - .5) * 28
      const x = across ? along : seam + offset, y = across ? seam + offset : along
      const r = .4 + rand() ** 3 * 1.7
      c.fillStyle = relief ? '#60585291' : ['#4435279a', '#27302099', '#ebd9ae6d'][i % 3]
      c.fillRect(x, y, r * (across ? 2 : 1), r * (across ? 1 : 2))
    }
    if (!relief) {
      for (const y of [0, 126, 256, 384, 508]) {
        const shadow = c.createLinearGradient(0, y, 0, y + 18)
        shadow.addColorStop(0, '#16261cee')
        shadow.addColorStop(.3, '#243329bb')
        shadow.addColorStop(1, '#24332900')
        c.fillStyle = shadow
        c.fillRect(0, y, 512, 18)
        c.fillStyle = '#c7d3b680'
        c.fillRect(0, y - 4, 512, 1.4)
      }
      for (const x of [10, 256 + split * 512 / width, 502]) {
        c.fillStyle = '#13241974'
        c.fillRect(x + 5, 0, 3, 512)
      }
    }
    // Rain tracks below corroded joints.
    for (let i = 0; i < 84; i++) {
      const x = rand() * 512, y = Math.floor(rand() * 4) * 128
      const run = 9 + rand() ** 2 * 82
      const stain = c.createLinearGradient(x, y, x, y + run)
      stain.addColorStop(0, relief ? '#938c8555' : '#49382461')
      stain.addColorStop(1, '#49382400')
      c.fillStyle = stain
      c.fillRect(x, y, .5 + rand() * 3, run)
    }
    // Clusters of blisters break along the rails and on the lower leaves.
    // Use the same masks for the lifted paint and its broken, recessed edges.
    for (let i = 0; i < 432; i++) {
      const seam = Math.floor(rand() * 5) * 128
      let x = rand() * 512, y = i % 3 ? 185 + Math.sqrt(rand()) * 325 : seam + rand() ** 2 * 27
      const flakes = 2 + rand() ** 2 * 14
      c.globalAlpha = .26 + rand() * .74
      for (let j = 0; j < flakes; j++) {
        const h = .62 + rand() ** 2 * 2.9, w = (.5 + rand()) * h
        c.fillStyle = relief ? '#aaaaaabb' : '#352f2595'
        c.beginPath()
        c.ellipse(x, y, w * .75, h * .6, j, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = relief ? '#f9f9f9ca' : '#a6bf96bb'
        c.beginPath()
        c.ellipse(x - .2 * w, y - .23 * h, w * .65, h * .51, j, 0, Math.PI * 2)
        c.fill()
        x += (rand() - .45) * (3 + i % 8)
        y += (rand() - .5) * 6
      }
    }
    c.globalAlpha = 1
    const pixels = c.getImageData(0, 0, size, size)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const pit = rand() < .006
      const tone = (rand() - .5) * 17 - (pit ? 62 : 0)
      for (let k = i; k < i + 3; k++) pixels.data[k] += tone
    }
    c.putImageData(pixels, 0, 0)
  })
  const map = surface(false), wear = surface(true)
  wear.colorSpace = T.NoColorSpace
  const enamel = new T.MeshStandardMaterial({
    map, bumpMap: wear, bumpScale: .092, roughnessMap: wear, roughness: .41, metalness: .19,
  })
  return (at: XYZ, dimensions: XYZ) => {
    const { position, normal, uv } = box(g, at, dimensions, enamel).geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const z = position.getZ(i)
      const x = position.getX(i) + at[0] + normal.getX(i) * z
      const y = position.getY(i) + at[1] + normal.getY(i) * z
      uv.setXY(i, .5 + x / width, (y - sill) / height)
    }
  }
}
