import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// Years of piecework on bare boards: grain, knife cuts, sugar gone black, red dye and the rings of hot mugs.
function boards(seed: number, worked: boolean) {
  return canvasMap(1024, 256, c => {
    const r = random(seed)
    c.fillStyle = '#7c522e'; c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 240; i++) {
      c.strokeStyle = i % 3 ? 'rgba(46,24,10,' + (.15 + r() * .35) + ')' : 'rgba(196,148,92,' + (.12 + r() * .25) + ')'
      c.lineWidth = .7 + r() * 2.4
      const y = r() * 256, bend = (r() - .5) * 22
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(340, y + bend, 690, y - bend, 1024, y + (r() - .5) * 10); c.stroke()
    }
    for (let i = 0; i < 9; i++) {
      const x = r() * 1024, y = r() * 256
      c.fillStyle = 'rgba(38,18,6,.75)'; c.beginPath(); c.ellipse(x, y, 4 + r() * 9, 2 + r() * 4, 0, 0, 7); c.fill()
    }
    const blot = (x: number, y: number, size: number, tone: string, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, `rgba(${tone},${alpha})`); s.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 80; i++) blot(r() * 1024, r() * 256, 6 + r() ** 2 * 70, '30,16,6', .2 + r() * .3)
    if (!worked) return
    // Varnish rubbed to pale wood where the hands work, at the front.
    for (const x of [300, 560, 780]) blot(x, 215, 120, '222,184,128', .5)
    for (let i = 0; i < 22; i++) blot(250 + r() * 330, 60 + r() * 160, 3 + r() * 20, '110,20,10', .5)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = r() < .6 ? 'rgba(38,20,8,.55)' : 'rgba(232,200,150,.45)'; c.lineWidth = .8 + r()
      const x = 120 + r() * 800, y = 80 + r() * 170, a = (r() - .5) * 1.1, long = 6 + r() ** 2 * 60
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
    // The texture is stretched twice as far in depth as in width. Break up the damp rim
    // where the grain has taken the tea unevenly.
    for (const [x, y] of [[84, 196], [121, 174], [880, 80]]) {
      for (let i = 0; i < 36; i++) {
        const a = r() * 6.28, radius = 33 + r() * 5
        c.strokeStyle = 'rgba(52,28,12,.23)'
        c.lineWidth = .5 + r() * 1.5
        c.beginPath()
        c.ellipse(x, y, radius, radius * .46, 0, a, a + r() * 1.2)
        c.stroke()
      }
    }
    for (let i = 0; i < 750; i++) {
      const x = 100 + r() * 770, y = 247 - r() ** 2 * 70
      c.fillStyle = r() < .65 ? 'rgba(42,19,8,.46)' : 'rgba(244,207,142,.42)'
      c.fillRect(x, y, 1 + r() ** 3 * 6, .4 + r())
    }
  })
}

// Dull exposed fibres at the front, smoother patches of surviving finish further back.
// Keep the height variation independent of the colour of the tea and dye stains.
function boardRelief(seed: number) {
  const map = canvasMap(1024, 256, c => {
    const r = random(seed)
    const wear = c.createLinearGradient(0, 90, 0, 256)
    wear.addColorStop(0, '#acacac')
    wear.addColorStop(1, '#ededed')
    c.fillStyle = wear
    c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = r() < .5 ? 'rgba(40,40,40,.18)' : 'rgba(255,255,255,.32)'
      c.fillRect(r() * 1024, r() * 256, 2 + r() ** 3 * 90, .4 + r())
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// A home-made work table: four boards on an apron frame with low stretchers, a drawer to the front (+z) and a
// cleaning rag over one end. Stands on y = 0 with its top face at `h`.
export function workTable(w: number, d: number, h: number) {
  const g = new T.Group(), r = random(6107)
  const relief = boardRelief(6110)
  const top = new T.MeshStandardMaterial({
    map: boards(6108, true), bumpMap: relief, bumpScale: .00065, roughnessMap: relief, roughness: 1,
  })
  const frame = new T.MeshStandardMaterial({ map: boards(6109, false), bumpMap: relief, bumpScale: .0007, roughness: .82 })
  const dark = new T.MeshStandardMaterial({ color: '#1c1108', roughness: .8 })
  const iron = new T.MeshStandardMaterial({ color: '#4a3c2e', roughness: .45, metalness: .7 })
  const add = (size: [number, number, number], at: [number, number, number], material: T.Material, edge = .004) => {
    const m = new T.Mesh(new RoundedBoxGeometry(...size, 2, Math.min(edge, Math.min(...size) / 3)), material)
    m.position.set(...at)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  // Each board takes its own strip of the sheet, so the wear runs across them as one top.
  const boardDepth = d / 4
  for (let i = 0; i < 4; i++) {
    const long = w - r() * .012
    const centre = -d / 2 + (i + .5) * boardDepth
    const board = add([long, .028, boardDepth - .004], [(r() - .5) * .006, h - .014, centre], top, .006)
    const { uv, position: p, normal } = board.geometry.attributes
    for (let k = 0; k < uv.count; k++) {
      // Carry the grain around the eased edge instead of stretching one texel down the side.
      const down = .014 - p.getY(k)
      const x = p.getX(k) + board.position.x + normal.getX(k) * down
      const z = p.getZ(k) + centre + normal.getZ(k) * down
      uv.setXY(k, x / w + .5, .5 - z / d)
    }
    // Nails into the frame at both ends.
    for (const e of [-1, 1]) {
      const x = e * (w / 2 - .05), z = board.position.z + (r() - .5) * .03
      rod(g, [x, h - .002, z], [x, h + .0006, z], .0045, iron, 8)
    }
  }
  const lx = w / 2 - .055, lz = d / 2 - .055, under = h - .028
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add([.046, under, .046], [sx * lx, under / 2, sz * lz], frame, .008)
    // Feet blackened by the wet of the lane.
    add([.048, .05, .048], [sx * lx, .025, sz * lz], dark, .006)
  }
  for (const s of [-1, 1]) {
    add([lx * 2 - .046, .075, .018], [0, under - .0375, s * (lz + .008)], frame)
    add([.018, .075, lz * 2 - .046], [s * (lx + .008), under - .0375, 0], frame)
    add([.024, .032, lz * 2 - .046], [s * lx, .14, 0], frame)
  }
  add([lx * 2 - .024, .032, .024], [0, .14, 0], frame)
  // The drawer, not quite shut, with its turned knob.
  add([.3, .062, .002], [-.12, under - .038, lz + .0175], dark, .001)
  add([.288, .052, .022], [-.12, under - .038, lz + .024], frame)
  rod(g, [-.12, under - .038, lz + .035], [-.12, under - .038, lz + .05], .007, iron, 10)
  const knob = new T.Mesh(new T.SphereGeometry(.013, 14, 10), iron)
  knob.position.set(-.12, under - .038, lz + .052)
  g.add(knob)
  // A grey cloth slung over the end of the top, hanging in folds.
  const cloth = new T.PlaneGeometry(.19, .15, 16, 14), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const along = p.getY(i) + .075, across = p.getX(i), over = Math.max(0, along - .045)
    const ripple = .006 * (1 + Math.sin(across * 75 + 1)) * Math.min(1, over * 16)
    p.setXYZ(i, w / 2 - .04 + Math.min(along, .045) + Math.min(over, .012) * .5 + ripple, h + .004 - over, .07 + across * (1 - over * 1.2))
  }
  cloth.computeVertexNormals()
  g.add(new T.Mesh(cloth, new T.MeshStandardMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#9d9480'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 4) { c.fillStyle = 'rgba(60,52,38,.18)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    c.fillStyle = '#8a3a2a'; c.fillRect(0, 22, 128, 5); c.fillRect(0, 100, 128, 5)
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(80,44,20,' + r() * .35 + ')'; c.beginPath(); c.arc(r() * 128, r() * 128, 3 + r() * 16, 0, 7); c.fill() }
  }), side: T.DoubleSide, roughness: .92 })))
  // A hank of raffia tied to a front leg, for tying up the finished bags.
  for (let i = 0; i < 14; i++) {
    const x = lx + (r() - .5) * .02, out = lz + .03 + r() * .008
    wire(g, [[lx, under - .09, lz + .026], [x, under - .2 - r() * .04, out], [x + (r() - .5) * .04, under - .3 - r() * .09, out + (r() - .5) * .012]], .0014, i % 3 ? '#c9b27a' : '#a8905a')
  }
  return g
}
