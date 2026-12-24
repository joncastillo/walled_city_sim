import { onceLoaded } from '../../../../../materials/painted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { litter } from './lane-bin-litter'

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
  }) })
}

// A dented galvanised refuse bin with swaged ribs, drop handles and a knobbed lid. `tip` lifts the lid on rubbish.
export function laneBin(g: T.Group, x: number, z: number, height: number, seed: number, tip = 0) {
  const r = random(seed)
  const skin = new T.MeshStandardMaterial({ map: zincSkin(seed), roughness: .48, metalness: .55 })
  const iron = new T.MeshStandardMaterial({ color: '#4c504a', roughness: .5, metalness: .7 })
  const body = new T.CylinderGeometry(.175, .155, height, 56, 40, true), p = body.attributes.position
  const dent = r() * 6, kick = r() * 6
  // How far the wall is pushed out or in at an angle and a height share, so hoops and handles sit on it.
  const shape = (a: number, y: number) => {
    const rib = 1 + [.16, .5, .84].reduce((sum, at) => sum + .034 * Math.max(0, 1 - Math.abs(y - at) / .032), 0)
    const knock = 1 - .11 * Math.max(0, Math.cos(a - dent)) ** 9 * Math.sin(Math.min(1, y * 1.6) * Math.PI)
    const low = 1 - .07 * Math.max(0, Math.cos(a - kick)) ** 24 * Math.max(0, 1 - Math.abs(y - .26) / .2)
    return rib * knock * low
  }
  for (let i = 0; i < p.count; i++) {
    const k = shape(Math.atan2(p.getZ(i), p.getX(i)), p.getY(i) / height + .5)
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
  }
  body.computeVertexNormals()
  const can = new T.Mesh(body, skin)
  can.position.set(x, height / 2 + .012, z)
  // The word is at the middle of the sheet, which the cylinder puts at its far side: slide the sheet round to the street.
  const uv = body.attributes.uv, slide = .5 + (r() - .5) * .12
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + slide)
  g.add(can)
  // Inside: the same wall seen from within, dark with old slop, and a floor.
  const inner = new T.MeshStandardMaterial({ color: '#2b2d26', roughness: .8, metalness: .25, side: T.BackSide })
  const lining = new T.Mesh(new T.CylinderGeometry(.168, .149, height, 32, 1, true), inner)
  lining.position.set(x, height / 2 + .012, z)
  g.add(lining)
  const bottom = new T.Mesh(new T.CircleGeometry(.155, 32), new T.MeshStandardMaterial({ color: '#17140e', roughness: .5 }))
  bottom.rotation.x = -Math.PI / 2
  bottom.position.set(x, .03, z)
  g.add(bottom)
  // Hoops and lid take their metal from beside the painted word.
  const plain = <G extends T.BufferGeometry>(geometry: G) => {
    const at = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) * .4)
    return geometry
  }
  const hoop = (radius: number, y: number, tube: number) => {
    const ring = new T.Mesh(plain(new T.TorusGeometry(radius, tube, 10, 56)), skin)
    ring.rotation.x = Math.PI / 2
    ring.position.set(x, y, z)
    g.add(ring)
  }
  hoop(.156, .016, .012)
  hoop(.175, height + .012, .009)
  for (const s of [-1, 1]) {
    wire(g, [[x + s * .175, height * .74, z - .045], [x + s * .212, height * .72, z - .04], [x + s * .214, height * .68, z], [x + s * .212, height * .72, z + .04], [x + s * .175, height * .74, z + .045]], .007, iron)
    // Each handle turns in a riveted strap.
    for (const dz of [-.045, .045]) {
      box(g, [x + s * .178, height * .74, z + dz], [.008, .034, .022], iron)
      for (const dy of [-.009, .009]) rod(g, [x + s * .178, height * .74 + dy, z + dz], [x + s * .186, height * .74 + dy, z + dz], .0038, iron, 8)
    }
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
  const ring = new T.Mesh(new T.PlaneGeometry(.62, .62), dampRing())
  ring.rotation.x = -Math.PI / 2
  ring.position.set(x, .007, z)
  g.add(ring)
  litter(g, x, z, tip ? height : 0, seed)
}
