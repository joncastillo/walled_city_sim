import { lightGraphics } from '../../../../../engine/quality'
import { onceLoaded } from '../../../../../materials/painted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { litter } from './lane-bin-litter'

// Heights of the pressed hoops, as shares of the wall.
const hoops = [.16, .5, .84]

// Galvanised skin: soft spangle, a painted word, dirt run down from the rim, splashes and rust rising from the floor.
function zincSkin(seed: number) {
  const r = random(seed)
  const zinc = canvasMap(1024, 512, c => {
    c.fillStyle = '#8b918a'
    c.fillRect(0, 0, 1024, 512)
    // Broad dull patches where the zinc has oxidised.
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = r() * 512, size = 20 + r() * 90, s = c.createRadialGradient(x, y, 0, x, y, size)
      const tone = r() < .55 ? '52,58,50' : '196,202,190'
      s.addColorStop(0, `rgba(${tone},${.1 + r() * .16})`); s.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // Drips of kitchen slop from the rim.
    for (let i = 0; i < 46; i++) {
      const x = r() * 1024, long = 30 + r() ** 2 * 300, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(58,40,18,.55)'); run.addColorStop(1, 'rgba(58,40,18,0)')
      c.fillStyle = run; c.fillRect(x, 0, 2 + r() * 9, long)
    }
    const grime = c.createLinearGradient(0, 330, 0, 512)
    grime.addColorStop(0, '#2a241a00'); grime.addColorStop(1, '#2a241ae0')
    c.fillStyle = grime; c.fillRect(0, 330, 1024, 182)
    // Muck lies on the top of each pressed hoop, and rust weeps from the crease under it.
    for (const at of hoops) {
      const y = (1 - at) * 512
      c.fillStyle = 'rgba(44,36,22,.45)'; c.fillRect(0, y - 17, 1024, 5)
      c.fillStyle = 'rgba(214,218,206,.3)'; c.fillRect(0, y - 4, 1024, 4)
      for (let i = 0; i < 90; i++) {
        // Each run is wide at the crease and thins to nothing.
        const x = r() * 1024, top = y + 10 + r() * 4, wide = 1 + r() * 4, long = 4 + r() ** 3 * 40
        const run = c.createLinearGradient(0, top, 0, top + long), tone = `${92 + r() * 40},${48 + r() * 20},22`
        run.addColorStop(0, `rgba(${tone},${.3 + r() * .4})`); run.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = run
        c.beginPath(); c.moveTo(x - wide, top); c.lineTo(x + wide, top); c.lineTo(x + (r() - .5) * 3, top + long); c.fill()
        c.beginPath(); c.ellipse(x, top, wide * 1.3, 1.5 + r() * 2, 0, 0, 7); c.fill()
      }
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(${110 + r() * 50},${52 + r() * 30},22,${.25 + r() * .6})`
      c.beginPath(); c.ellipse(r() * 1024, 512 - r() ** 3 * 96, 1 + r() * 9, 1 + r() * 6, 0, 0, 7); c.fill()
    }
    // Scrapes down to bright metal where it is dragged and knocked.
    for (let i = 0; i < 130; i++) {
      c.strokeStyle = 'rgba(226,230,220,' + (.15 + r() * .35) + ')'; c.lineWidth = .6 + r() * 1.6
      const x = r() * 1024, y = 90 + r() * 380
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 70 - 35, y + r() * 14 - 7); c.stroke()
    }
    // The word is brushed on in red house paint, at the middle of the sheet, and has worn through.
    const word = [...(seed % 2 ? '\u5783\u573e' : '\u5ee2\u7269')]
    c.fillStyle = 'rgba(128,30,22,.92)'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 104px "KaiTi","Noto Serif CJK TC",serif'
    word.forEach((ch, i) => c.fillText(ch, 512, 178 + i * 112))
    for (let i = 0; i < 500; i++) {
      c.fillStyle = 'rgba(139,145,138,' + r() * .75 + ')'
      c.fillRect(452 + r() * 120, 120 + r() * 232, 1 + r() * 8, 1 + r() * 4)
    }
  })
  // Painted zinc spangle, faint, under the grime and lettering.
  onceLoaded('galvtin', image => {
    const canvas = zinc.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'soft-light'
    c.globalAlpha = .4
    for (let x = 0; x < 4; x++) for (let y = 0; y < 2; y++)
      c.drawImage(image, x * canvas.width / 4, y * canvas.height / 2, canvas.width / 4, canvas.height / 2)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    zinc.needsUpdate = true
  })
  return zinc
}

// How the skin takes the light, read off its own paint: rust, muck and red lettering are dull, bare scrapes are bright.
// Roughness goes in green and metalness in blue, as the standard material reads them.
function zincResponse(skin: T.Texture) {
  const map = canvasMap(512, 256, c => {
    c.drawImage(skin.image as HTMLCanvasElement, 0, 0, 512, 256)
    const picture = c.getImageData(0, 0, 512, 256), d = picture.data
    const share = (v: number) => Math.min(1, Math.max(0, v))
    for (let i = 0; i < d.length; i += 4) {
      const light = (d[i] + d[i + 1] + d[i + 2]) / 3
      const warm = share((d[i] - d[i + 2] - 12) / 45), dark = share((110 - light) / 70), bright = share((light - 160) / 60)
      d[i + 1] = 255 * share(.46 + .4 * warm + .25 * dark - .16 * bright)
      d[i + 2] = 255 * share(.64 - .5 * warm - .3 * dark + .2 * bright)
    }
    c.putImageData(picture, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// The foot ring stands in the wet: rust scale and dark pits, with a little zinc left along its upper edge.
let rusted: T.MeshStandardMaterial | undefined
function footRust() {
  return rusted ??= new T.MeshStandardMaterial({ roughness: .84, metalness: .25, map: canvasMap(1024, 32, c => {
    const r = random(5531)
    // About a millimetre to the pixel both ways, so scale and pits stay round on the band.
    c.fillStyle = '#5e3d29'; c.fillRect(0, 0, 1024, 32)
    for (let i = 0; i < 1300; i++) {
      const tone = r()
      c.fillStyle = tone < .4 ? 'rgba(40,24,14,.6)' : tone < .8 ? 'rgba(148,78,32,.55)' : 'rgba(176,112,56,.4)'
      c.beginPath(); c.ellipse(r() * 1024, r() * 32, 1 + r() * 4, 1 + r() * 3, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(128,134,126,${.2 + r() * .4})`
      c.beginPath(); c.ellipse(r() * 1024, r() ** 2 * 11, 2 + r() * 12, 1 + r() * 2.5, 0, 0, 7); c.fill()
    }
  }) })
}

// A tapered wall in rings at the given heights, its radius free to vary for hoops and dents.
// The sheet's texture starts `slide` of the way round.
function drum(rings: number[], height: number, radius: (a: number, y: number) => number, slide: number) {
  const around = 72, position: number[] = [], uv: number[] = [], index: number[] = []
  for (const y of rings) for (let i = 0; i <= around; i++) {
    const a = Math.PI / 2 - i / around * Math.PI * 2, k = radius(a, y)
    position.push(Math.cos(a) * k, (y - .5) * height, Math.sin(a) * k)
    uv.push(i / around + slide, y)
  }
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + around + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  // The first and last columns are one line on the bin: light them as one.
  const n = shape.attributes.normal
  for (let j = 0; j < rings.length; j++) {
    const a = j * (around + 1), b = a + around
    const join = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize()
    for (const i of [a, b]) n.setXYZ(i, join.x, join.y, join.z)
  }
  return shape
}

// A soft wet ring: darkest under the foot, feathered into the paving with no hard edge.
let damp: T.MeshBasicMaterial | undefined
function dampRing() {
  return damp ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 256, c => {
    const r = random(771)
    const blot = (x: number, y: number, size: number, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, `rgba(10,8,5,${alpha})`); s.addColorStop(.55, `rgba(10,8,5,${alpha * .7})`); s.addColorStop(1, 'rgba(10,8,5,0)')
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    blot(128, 128, 104, .72)
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 44 + r() * 50; blot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 8 + r() * 24, .3) }
    // Broken arcs of rust left on the paving just outside the foot.
    c.lineCap = 'round'
    for (let i = 0; i < 22; i++) {
      const a = r() * 6.28
      c.strokeStyle = `rgba(112,54,18,${.18 + r() * .34})`; c.lineWidth = 2 + r() * 4
      c.beginPath(); c.arc(128, 128, 68 + r() * 6, a, a + .1 + r() * .5); c.stroke()
    }
  }) })
}

// A dented galvanised refuse bin with pressed hoops, a rusty foot ring, drop handles in wire ears and a lid. `tip` lifts the lid on rubbish.
export function laneBin(g: T.Group, x: number, z: number, height: number, seed: number, tip = 0) {
  const r = random(seed)
  const paint = zincSkin(seed), response = lightGraphics ? null : zincResponse(paint)
  const skin = new T.MeshStandardMaterial(response
    ? { map: paint, roughnessMap: response, metalnessMap: response, roughness: 1, metalness: 1 }
    : { map: paint, roughness: .48, metalness: .55 })
  const iron = new T.MeshStandardMaterial({ color: '#4c504a', roughness: .5, metalness: .7 })
  const dent = r() * 6, kick = r() * 6
  // How far the wall is pushed out or in at an angle and a height share, so hoops and handles sit on it.
  const shape = (a: number, y: number) => {
    const rib = 1 + hoops.reduce((sum, at) => sum + .04 * Math.max(0, 1 - ((y - at) / .03) ** 2) ** 1.5, 0)
    const knock = 1 - .11 * Math.max(0, Math.cos(a - dent)) ** 9 * Math.sin(Math.min(1, y * 1.6) * Math.PI)
    const low = 1 - .07 * Math.max(0, Math.cos(a - kick)) ** 24 * Math.max(0, 1 - Math.abs(y - .26) / .2)
    return rib * knock * low
  }
  const radius = (a: number, y: number) => (.155 + .02 * y) * shape(a, y)
  // Even rings for the dents, and close ones across each hoop so that its round section holds.
  const rings = [...new Set([
    ...Array.from({ length: 25 }, (_, i) => i / 24),
    ...hoops.flatMap(at => [-1, -.85, -.6, -.3, 0, .3, .6, .85, 1].map(d => at + d * .03)),
  ])].sort((a, b) => a - b)
  // The word is at the middle of the sheet: turn that to the street.
  const slide = .5 + (r() - .5) * .12
  const can = new T.Mesh(drum(rings, height, radius, slide), skin)
  can.position.set(x, height / 2 + .012, z)
  g.add(can)
  // Inside: the same wall seen from within, dents and all, dark with old slop, and a floor.
  const inner = new T.MeshStandardMaterial({ color: '#2b2d26', roughness: .8, metalness: .25, side: T.BackSide })
  const lining = new T.Mesh(drum(rings, height, (a, y) => radius(a, y) - .006, 0), inner)
  lining.position.set(x, height / 2 + .012, z)
  g.add(lining)
  const bottom = new T.Mesh(new T.CircleGeometry(.155, 32), new T.MeshStandardMaterial({ color: '#17140e', roughness: .5 }))
  bottom.rotation.x = -Math.PI / 2
  bottom.position.set(x, .03, z)
  g.add(bottom)
  // Rims, seam and lid take their metal from a strip of the sheet clear of the word and the floor's dirt.
  const plain = <G extends T.BufferGeometry>(geometry: G) => {
    const at = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) at.setXY(i, at.getX(i) * .4, .56 + at.getY(i) * .2)
    return geometry
  }
  const ring = (size: number, y: number, tube: number, material: T.Material) => {
    const shape = new T.TorusGeometry(size, tube, 10, 72)
    const mesh = new T.Mesh(material === skin ? plain(shape) : shape, material)
    mesh.rotation.x = Math.PI / 2
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  // The rolled rim at the mouth.
  ring(.175, height + .012, .009, skin)
  // The foot ring is a separate band that takes the knocks and the wet, rolled under to stand on.
  const rust = footRust()
  const foot = new T.Mesh(new T.CylinderGeometry(.1595, .1605, .028, 72, 1, true), rust)
  foot.position.set(x, .019, z)
  g.add(foot)
  // Its rolled edges are too thin to carry the picture: plain scale, worn a little brighter where it scrapes.
  ring(.1575, .006, .006, new T.MeshStandardMaterial({ color: '#4a2f20', roughness: .7, metalness: .35 }))
  ring(.1585, .033, .0032, new T.MeshStandardMaterial({ color: '#77503a', roughness: .55, metalness: .45 }))
  // The folded seam where the sheet was joined, round the back, riding over each hoop.
  const back = -Math.PI / 2 + .35
  const seam = new T.CatmullRomCurve3(rings.map(y =>
    new T.Vector3(x + Math.cos(back) * radius(back, y), .012 + y * height, z + Math.sin(back) * radius(back, y))))
  g.add(new T.Mesh(plain(new T.TubeGeometry(seam, rings.length * 2, .0035, 6)), skin))
  // A drop handle each side: a wire bail hung in two wire ears, each on a riveted patch.
  for (const s of [-1, 1]) {
    const y = height * .74, share = (y - .012) / height
    // A point on the dented wall, `dz` along from the middle of the handle and `out` proud of it.
    const on = (dz: number, up: number, out: number): [number, number, number] => {
      const near = radius(Math.atan2(dz, s * .17), share + up / height)
      return [x + s * (Math.sqrt(near * near - dz * dz) + out), y + up, z + dz]
    }
    for (const dz of [-.046, .046]) {
      const a = Math.atan2(dz, s * .17)
      box(g, on(dz, .004, .0015), [.004, .046, .026], iron).rotation.y = -a
      for (const up of [-.013, .021]) rod(g, on(dz, up, .002), on(dz, up, .0065), .0042, iron, 8)
      const ear = new T.Mesh(new T.TorusGeometry(.0095, .0032, 8, 20), iron)
      ear.position.set(...on(dz, 0, .011))
      g.add(ear)
    }
    // Bent in at the ends so it cannot slip out, and hanging against the wall.
    wire(g, [on(-.03, 0, .012), on(-.046, 0, .011), on(-.058, -.004, .013), on(-.052, -.038, .012), on(-.034, -.058, .01),
      on(0, -.062, .01), on(.034, -.058, .01), on(.052, -.038, .012), on(.058, -.004, .013), on(.046, 0, .011), on(.03, 0, .012)], .0055, iron)
  }
  const lid = new T.Group()
  // Turned from the edge inwards, so the faces look up and out.
  const dome = plain(new T.LatheGeometry([[.183, -.016], [.192, -.012], [.19, .012], [.178, .018], [.15, .03], [.12, .036], [.08, .051], [0, .058]].map(([a, b]) => new T.Vector2(a, b)), 48))
  lid.add(new T.Mesh(dome, skin))
  const under = new T.Mesh(dome, inner)
  under.position.y = -.003
  lid.add(under)
  for (const [radius, y] of [[.19, .013], [.12, .037], [.062, .054]]) {
    const bead = new T.Mesh(plain(new T.TorusGeometry(radius, .0045, 8, 48)), skin)
    bead.rotation.x = Math.PI / 2
    bead.position.y = y
    lid.add(bead)
  }
  wire(lid, [[-.045, .054, 0], [-.035, .088, 0], [.035, .088, 0], [.045, .054, 0]], .008, iron)
  lid.position.set(x + tip * .2, height + .026 + tip * .16, z)
  lid.rotation.set(0, r() * 3, -tip)
  g.add(lid)
  const wet = new T.Mesh(new T.PlaneGeometry(.62, .62), dampRing())
  wet.rotation.x = -Math.PI / 2
  wet.position.set(x, .007, z)
  g.add(wet)
  litter(g, x, z, tip ? height : 0, seed)
}
