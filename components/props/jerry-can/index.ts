import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A pressed steel fuel can of the three-handle pattern: welded round its middle, both faces stiffened with a
// pressed cross, a slanted filler with a clamp cap on a chain. Stands on y = 0, faces +z; 29 x 43 x 15 cm.
const W = .29, H = .375, D = .15

// Old red enamel: faded and rubbed, chipped to rust in clusters along the edges and the foot.
function enamel(seed: number) {
  const r = random(seed)
  return canvasMap(512, 768, c => {
    c.fillStyle = '#9d281b'; c.fillRect(0, 0, 512, 768)
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, y = r() * 768, size = 14 + r() * 90, s = c.createRadialGradient(x, y, 0, x, y, size)
      const tone = i % 3 ? '70,14,8' : '214,110,82'
      s.addColorStop(0, `rgba(${tone},${.08 + r() * .2})`); s.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // A ragged flake: pale primer round a rusty heart.
    const flake = (x: number, y: number, size: number) => {
      for (const [grow, colour] of [[1.5, '#b98a70'], [1, '#5e2a10'], [.45, '#2c1810']] as const) {
        c.fillStyle = colour; c.beginPath()
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * Math.PI * 2, d = size * grow * (.5 + r() * .8)
          c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d * .7)
        }
        c.fill()
      }
    }
    for (let i = 0; i < 52; i++) {
      const edge = i % 3, x = edge === 0 ? r() * 512 : edge === 1 ? (i % 2 ? r() * 34 : 512 - r() * 34) : 30 + r() * 450
      const y = edge === 0 ? 768 - r() ** 2 * 60 : r() * 768
      for (let k = 0; k < 1 + r() * 5; k++) flake(x + (r() - .5) * 30, y + (r() - .5) * 30, 2.5 + r() ** 3 * 13)
    }
    // Spilt fuel run down from the filler, and scratches.
    for (let i = 0; i < 16; i++) {
      const x = 320 + r() * 170, long = 80 + r() * 420, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(34,12,6,.6)'); run.addColorStop(1, 'rgba(34,12,6,0)')
      c.fillStyle = run; c.fillRect(x, 0, 2 + r() * 8, long)
    }
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = 'rgba(232,206,190,' + (.1 + r() * .3) + ')'; c.lineWidth = .7 + r()
      const x = r() * 512, y = r() * 768
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 80 - 40, y + r() * 30 - 15); c.stroke()
    }
    const dirt = c.createLinearGradient(0, 610, 0, 768)
    dirt.addColorStop(0, 'rgba(36,26,16,0)'); dirt.addColorStop(1, 'rgba(36,26,16,.8)')
    c.fillStyle = dirt; c.fillRect(0, 610, 512, 158)
  })
}

// The owner's mark, brushed on in cream and worn thin.
function mark(seed: number, word: string, number: string) {
  const r = random(seed)
  return new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .6, map: canvasMap(256, 192, c => {
    c.fillStyle = '#efe3c0'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 84px "KaiTi","Noto Serif CJK TC",serif'; c.fillText(word, 128, 62)
    c.font = '900 56px "KaiTi","Noto Serif CJK TC",serif'; c.fillText(number, 128, 146)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 520; i++) { c.fillStyle = `rgba(0,0,0,${.3 + r() * .7})`; c.fillRect(r() * 256, r() * 192, 1 + r() * 6, 1 + r() * 3) }
  }) })
}

export function jerryCan({ seed = 518, word = '\u706b\u6c34', number = '27' } = {}) {
  const g = new T.Group()
  const red = new T.MeshStandardMaterial({ map: enamel(seed), roughness: .34, metalness: .25 })
  red.bumpMap = red.map
  red.bumpScale = .8
  const steel = new T.MeshStandardMaterial({ color: '#8d897c', roughness: .42, metalness: .85 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  // The shell, drawn from the front: square at the foot, the shoulder under the filler cut off on the slant.
  const bevel = .016, half = W / 2 - bevel, foot = bevel + .004, top = H - bevel, round = .028
  const outline = new T.Shape()
  outline.moveTo(-half + round, foot)
  outline.lineTo(half - round, foot)
  outline.quadraticCurveTo(half, foot, half, foot + round)
  outline.lineTo(half, top - .075)
  outline.quadraticCurveTo(half, top - .055, half - .018, top - .045)
  outline.lineTo(half - .075, top - .006)
  outline.quadraticCurveTo(half - .085, top, half - .1, top)
  outline.lineTo(-half + round, top)
  outline.quadraticCurveTo(-half, top, -half, top - round)
  outline.lineTo(-half, foot + round)
  outline.quadraticCurveTo(-half, foot, -half + round, foot)
  const shell = new T.ExtrudeGeometry(outline, { depth: D - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 8 })
  shell.translate(0, 0, -D / 2 + bevel)
  // One sheet of enamel wraps the can, so the dirt stays at the foot.
  const at = shell.attributes.position, uv = shell.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + at.getZ(i)) / W + .5, at.getY(i) / H)
  add(shell, red, 0, 0, 0)
  // The welded flange round the middle.
  const rim = outline.getPoints(6).map(p => [p.x * (1 + bevel / half), p.y + (p.y > H / 2 ? bevel : -bevel), 0] as [number, number, number])
  wire(g, [...rim, rim[0]], .0042, red)
  // Each face: a raised frame, the pressed cross and a flat boss where the mark is painted.
  for (const face of [1, -1]) {
    const z = face * (D / 2 + .0005), low = .045, high = H - .1, side = W / 2 - .036
    wire(g, [[-side, low, z], [side, low, z], [side + .006, low + .01, z], [side + .006, high, z], [side - .008, high + .012, z], [-side, high + .012, z], [-side - .006, high, z], [-side - .006, low + .01, z], [-side, low, z]], .0048, red)
    const long = Math.hypot(side * 2 - .03, high - low - .03), lean = Math.atan2(high - low - .03, side * 2 - .03)
    for (const e of [1, -1]) add(new RoundedBoxGeometry(long, .024, .01, 2, .0048), red, 0, (low + high) / 2, z - face * .001).rotation.z = e * lean
    add(new RoundedBoxGeometry(.132, .09, .011, 3, .005), red, 0, (low + high) / 2, z + face * .0004)
  }
  const painted = add(new T.PlaneGeometry(.112, .084), mark(seed + 1, word, 'No. ' + number), 0, (.045 + H - .1) / 2, D / 2 + .0066)
  painted.renderOrder = 1
  // Three carrying bars, side by side, on short webs.
  for (const z of [-.043, 0, .043]) {
    wire(g, [[-.115, H - .008, z], [-.108, H + .032, z], [-.092, H + .043, z], [.008, H + .043, z], [.024, H + .032, z], [.031, H - .008, z]], .0095, red)
  }
  // The filler stands square to the slanted shoulder, its cap held down by a cam lever.
  const neck = new T.Group()
  neck.position.set(.092, H - .034, 0)
  neck.rotation.z = -.6
  g.add(neck)
  const part = (geometry: T.BufferGeometry, material: T.Material, y: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.y = y
    neck.add(m)
    return m
  }
  part(new T.CylinderGeometry(.031, .035, .048, 24), red, .024)
  part(new T.TorusGeometry(.033, .0045, 8, 28).rotateX(Math.PI / 2), steel, .048)
  part(new T.CylinderGeometry(.037, .037, .017, 28), red, .059)
  part(new T.CylinderGeometry(.02, .032, .008, 28), red, .071)
  wire(neck, [[-.036, .05, 0], [-.04, .072, 0], [-.02, .083, 0], [.035, .082, 0], [.058, .07, 0]], .0055, steel)
  rod(neck, [-.036, .05, -.022], [-.036, .05, .022], .004, steel, 8)
  // The cap's keeper chain, link by link, sagging to an eye on the end bar.
  const chain = new T.CatmullRomCurve3([[.078, H + .032, .03], [.07, H + .004, .058], [.045, H - .006, .064], [.028, H + .025, .045]].map(p => new T.Vector3(...p as [number, number, number])))
  const link = new T.TorusGeometry(.0058, .0016, 5, 10).scale(1.4, 1, 1)
  for (let i = 0; i <= 14; i++) {
    const m = add(link, steel, 0, 0, 0)
    m.position.copy(chain.getPoint(i / 14))
    m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), chain.getTangent(i / 14))
    if (i % 2) m.rotateX(Math.PI / 2)
  }
  // It stands on its pressed bottom seam.
  for (const x of [-.11, .11]) box(g, [x, .006, 0], [.03, .012, D - .04], '#2a120c')
  return g
}

// Oil soaked into the floor under a can: a ragged glossy patch with no hard edge.
export function oilPatch(seed = 61, size = .5) {
  const r = random(seed)
  const patch = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ roughness: .1, metalness: .4, transparent: true, depthWrite: false, map: canvasMap(256, 256, c => {
    const blot = (x: number, y: number, radius: number, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, radius)
      s.addColorStop(0, `rgba(12,9,6,${alpha})`); s.addColorStop(.75, `rgba(14,10,6,${alpha * .8})`); s.addColorStop(1, 'rgba(14,10,6,0)')
      c.fillStyle = s; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    blot(128, 128, 76, .6)
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = 40 + r() * 55; blot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 5 + r() * 22, .5) }
  }) }))
  patch.rotation.x = -Math.PI / 2
  return patch
}
