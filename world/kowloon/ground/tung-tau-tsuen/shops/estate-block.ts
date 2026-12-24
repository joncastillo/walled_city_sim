import * as T from 'three'
import { box, paint, random, rod } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { canvasMap } from '../../../../../materials/surfaces'

const BAYS = 8, STOREY = 2.65

// One resettlement block seen from its front: every flat's window painted differently, with the fittings that
// catch the light built out. No photograph fixes these blocks, so colours and households are inferred.
export function estateBlock(g: T.Group, x: number, z: number, w: number, levels: number, seed: number) {
  const height = levels * STOREY, bay = w / BAYS, front = z + 2.1
  const q = random(4100 + seed * 97)
  const wall = ['#c9bea0', '#b6bfae', '#c6ab94'][seed % 3], band = ['#8d5446', '#4f7368', '#5a6682'][seed % 3]
  const paint = new T.MeshLambertMaterial({ map: facade(levels, seed, wall, band) })
  const sides = new T.MeshLambertMaterial({ map: weathered(wall, 71 + seed) })
  const block = new T.Mesh(new T.BoxGeometry(w, height, 4.2), sides)
  block.position.set(x, height / 2, z)
  const face = new T.Mesh(new T.PlaneGeometry(w, height), paint)
  face.position.set(x, height / 2, front + .004)
  g.add(block, face)
  box(g, [x, height + .18, z + .22], [w + .26, .36, 4.1], '#828679')
  // Party walls stand proud between flats, and a slab edge runs under each floor.
  for (let j = 0; j <= BAYS; j++) box(g, [x - w / 2 + j * bay, height / 2, front + .09], [.13, height - .02, .18], '#aaa591')
  for (let level = 1; level < levels; level++) box(g, [x, level * STOREY, front + .12], [w - .02, .15, .25], '#97988a')
  for (let level = 1; level < levels; level++) for (let j = 0; j < BAYS; j++) {
    const xx = x + (j + .5) * bay - w / 2, y = level * STOREY, pick = q()
    box(g, [xx, y + .72, front + .08], [bay * .76, .07, .16], '#a19d8c')
    box(g, [xx, y + 2.17, front + .17], [bay * .8, .05, .34], '#8b8e82')
    if (pick < .34) {
      const at = xx + (q() < .5 ? -1 : 1) * bay * .22
      box(g, [at, y + .96, front + .22], [.55, .4, .42], '#b9b8aa')
      box(g, [at, y + .96, front + .436], [.45, .3, .012], '#4a4c44')
      for (const s of [-1, 1]) rod(g, [at + s * .22, y + .5, front], [at + s * .22, y + .76, front + .34], .016, '#57503f', 5)
    } else if (pick < .72) {
      // Washing out on bamboo, the way every block dried it.
      for (const s of [-.28, .28]) {
        const px = xx + s * bay
        rod(g, [px, y + 1.02, front], [px, y + .98, front + 1.05], .016, '#a89466', 6)
        const high = .34 + q() * .42, hang = front + .45 + q() * .4, wide = .26 + q() * .24, dye = Math.floor(q() * 6)
        const cloth = new T.Mesh(new T.PlaneGeometry(wide * 1.5, high * 1.15, 6, 4), garment(dye, (j + level + (s > 0 ? 1 : 0)) % 3))
        const at = cloth.geometry.attributes.position
        // Folds, so no piece hangs as a flat card.
        for (let k = 0; k < at.count; k++) at.setZ(k, .018 * Math.sin(at.getX(k) * 31 + j) * (1 - (at.getY(k) / high + .57) * .5))
        cloth.geometry.computeVertexNormals()
        cloth.position.set(px, y + 1 - high * .575, hang)
        cloth.rotation.y = Math.PI / 2 + (s > 0 ? -.45 : .45)
        g.add(cloth)
      }
    }
  }
  // Downpipes, the stair head, water tanks and aerials.
  for (const s of [-.25, .25]) rod(g, [x + s * w + .14, 0, front + .24], [x + s * w + .14, height, front + .24], .07, '#6d6a5c', 8)
  box(g, [x - w * .18, height + 1.2, z], [2.4, 1.7, 2.4], sides)
  box(g, [x - w * .18, height + 2.12, z], [2.6, .14, 2.6], '#77796e')
  for (const at of [.18, .34]) {
    for (const s of [-.5, .5]) box(g, [x + w * at + s, height + .6, z], [.14, .48, 1.2], '#6a675a')
    rod(g, [x + w * at, height + .84, z], [x + w * at, height + 1.9, z], .72, '#8f9a92', 16)
  }
  for (let i = 0; i < 9; i++) {
    const at = x + (q() - .5) * (w - 1), tall = .9 + q() * 1.2
    rod(g, [at, height + .3, z + 1.6], [at, height + .3 + tall, z + 1.6], .018, '#4a4a42', 5)
    for (const k of [0, .18, .36]) rod(g, [at - .26, height + .3 + tall - k, z + 1.6], [at + .26, height + .3 + tall - k, z + 1.6], .01, '#4a4a42', 4)
  }
}

// Shirts, trousers and towels cut out of cloth colour, with a seam shade and two pegs.
const garments = new Map<string, T.Material>()
function garment(dye: number, cut: number) {
  let m = garments.get(dye + ':' + cut)
  if (!m) garments.set(dye + ':' + cut, m = new T.MeshLambertMaterial({ side: T.DoubleSide, alphaTest: .5, map: canvasMap(128, 128, c => {
    const tone = ['#d8d4c4', '#9c3c30', '#3a5478', '#c6a24e', '#6f8c80', '#2f3238'][dye]
    const shape = [
      [[30, 6], [50, 2], [64, 12], [78, 2], [98, 6], [124, 44], [106, 56], [94, 36], [96, 126], [32, 126], [34, 36], [22, 56], [4, 44]],
      [[34, 4], [94, 4], [106, 126], [76, 126], [64, 40], [52, 126], [22, 126]],
      [[22, 3], [106, 3], [104, 122], [88, 126], [70, 121], [48, 126], [24, 120]],
    ][cut]
    c.beginPath(); for (const [x, y] of shape) c.lineTo(x, y); c.closePath(); c.fillStyle = tone; c.fill()
    c.save(); c.clip()
    for (let x = 30; x < 110; x += 17) { c.fillStyle = 'rgba(10,8,6,.16)'; c.fillRect(x, 0, 6, 128); c.fillStyle = 'rgba(255,250,235,.12)'; c.fillRect(x + 7, 0, 4, 128) }
    if (cut === 2) for (const y of [96, 106]) { c.fillStyle = 'rgba(160,40,30,.5)'; c.fillRect(0, y, 128, 4) }
    c.restore()
    c.fillStyle = '#6a5a3a'; for (const x of [40, 84]) c.fillRect(x, 0, 6, 14)
  }) }))
  return m
}

function weathered(tone: string, seed: number) {
  return canvasMap(256, 256, c => { c.fillStyle = tone; c.fillRect(0, 0, 256, 256); soil(c, 256, 256, random(seed)) })
}

// Rain streaks, soot and patched render.
function soil(c: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  for (let i = 0; i < w * h / 900; i++) {
    const x = r() * w, y = r() * h, long = 8 + r() * r() * 90
    const run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, '#2a2a2030')
    run.addColorStop(1, '#2a2a2000')
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * 5, long)
    c.fillStyle = r() < .5 ? '#ffffff12' : '#00000012'
    c.fillRect(r() * w, r() * h, 2 + r() * 14, 2 + r() * 8)
  }
}

function facade(levels: number, seed: number, wall: string, band: string) {
  const B = 192, H = 192
  return canvasMap(B * BAYS, H * levels, c => {
    const r = random(5200 + seed * 131)
    const any = <V,>(list: V[]) => list[Math.floor(r() * list.length)]
    c.fillStyle = wall
    c.fillRect(0, 0, B * BAYS, H * levels)
    for (let level = 0; level < levels; level++) for (let j = 0; j < BAYS; j++) {
      // Canvas rows count down from the roof.
      const left = j * B, top = (levels - 1 - level) * H
      const rect = (x: number, y: number, w: number, h: number, fill: string) => { c.fillStyle = fill; c.fillRect(left + x, top + y, w, h) }
      if (level === 0) {
        // Ground floor: shuttered units with a painted name board over each.
        rect(14, 40, B - 28, H - 40, '#6d7068')
        for (let y = 46; y < H; y += 9) rect(14, y, B - 28, 3, '#4f524b')
        rect(10, 10, B - 20, 30, any(['#8c3428', '#285a4a', '#2f466c', '#b08a3a']))
        for (let k = 0; k < 4; k++) rect(32 + k * 34, 16, 20, 18, '#e8dcb4')
        continue
      }
      if (r() < .25) rect(0, 0, B, H, any(['#d6ceb4', '#a8a48e', '#bda98a']))
      rect(0, H - 50, B, 34, band)
      // Window: frame, dark room, casements, curtain and grille.
      const frame = any(['#4d6b60', '#d9d5c4', '#7a5236', '#5b6e84'])
      rect(24, 34, 144, 108, frame)
      rect(30, 40, 132, 96, any(['#222a2c', '#2c3436', '#1a1f20']))
      const lit = r()
      if (lit < .4) rect(30 + any([0, 44, 88]), 40, 44, 58 + r() * 38, any(['#a9685a', '#7e8f9c', '#c2ac7c', '#8b9678', '#d4ccb8']))
      for (const x of [72, 117]) rect(x, 40, 5, 96, frame)
      rect(30, 68, 132, 4, frame)
      for (let k = 0; k < 3; k++) rect(34 + k * 45 + r() * 14, 44, 3 + r() * 8, 22, '#ffffff20')
      if (r() < .6) {
        c.strokeStyle = '#8b8a7c'
        c.lineWidth = 2.5
        for (let x = 30; x <= 162; x += 13) { c.beginPath(); c.moveTo(left + x, top + 38); c.lineTo(left + x, top + 138); c.stroke() }
        rect(24, 88, 144, 3, '#8b8a7c')
      }
      rect(24, 142, 144, 6, '#00000040')
      for (const x of [26, 160]) rect(x, 148, 6, 12 + r() * 22, '#3c3a2c40')
    }
    soil(c, B * BAYS, H * levels, r)
  })
}

// The ground between the wall and the blocks: a jointed concrete yard, planted beds, small trees and benches.
export function estateYard(g: T.Group) {
  const q = random(6133)
  const concrete = wallFinish('cement', 71, '#9b9886')
  box(g, [0, -.09, -26.6], [58, .18, 26.8], concrete)
  for (let z = -15.6; z > -40; z -= 2.4) box(g, [0, .001, z], [57.9, .002, .035], '#57564a')
  for (let x = -27; x < 29; x += 2.4) box(g, [x, .0014, -26.6], [.035, .002, 26.7], '#57564a')
  for (let x = -25.5; x < 27; x += 8.5) {
    // A kerbed bed of soil and clipped shrubs, with a young tree at one end.
    box(g, [x, .1, -17.6], [4.2, .2, 1.5], '#8d8a7a')
    box(g, [x, .205, -17.6], [3.96, .02, 1.26], '#3d3022')
    for (let i = 0; i < 46; i++) leaves(g, x + (q() - .5) * 3.6, .3 + q() * .16, -17.6 + (q() - .5) * 1, .16 + q() * .13, q)
    const tx = x + 1.3
    rod(g, [tx, .2, -17.6], [tx + .08, 2.3, -17.6], .075, '#5a4a38', 9)
    for (const [dx, dy, dz] of [[-.55, 2.95, .2], [.6, 2.85, -.15], [.1, 3.4, 0]]) {
      rod(g, [tx + .05, 1.9, -17.6], [tx + dx * .8, dy - .2, -17.6 + dz], .03, '#5a4a38', 6)
      for (let i = 0; i < 34; i++) leaves(g, tx + dx + (q() - .5) * 1, dy + (q() - .5) * .65, -17.6 + dz + (q() - .5) * .9, .2 + q() * .12, q)
    }
    const bx = x + 4.2
    for (const s of [-.6, .6]) box(g, [bx + s, .2, -16.4], [.14, .4, .42], '#77756a')
    for (const dz of [-.14, 0, .14]) box(g, [bx, .43, -16.4 + dz], [1.6, .05, .11], '#4f6a54')
  }
  // Round concrete tables with their stools, where residents play chess in the shade of the blocks.
  for (const [x, z] of [[-19, -20.4], [-2.5, -20.9], [14.5, -20.2]]) {
    rod(g, [x, 0, z], [x, .62, z], .09, '#8d8a7a', 12)
    rod(g, [x, .62, z], [x, .69, z], .42, '#a39f8d', 24)
    for (let i = 0; i < 4; i++) box(g, [x - .14 + (i % 2) * .09, .695, z - .1 + Math.floor(i / 2) * .09], [.07, .008, .07], i % 3 ? '#d8cfae' : '#3c3a32')
    for (const [dx, dz] of [[-.68, 0], [.68, 0], [0, -.68], [0, .68]]) {
      rod(g, [x + dx, 0, z + dz], [x + dx, .36, z + dz], .08, '#8d8a7a', 10)
      rod(g, [x + dx, .36, z + dz], [x + dx, .42, z + dz], .17, '#a39f8d', 16)
    }
  }
  // A hopscotch chalked on the slabs, iron bins by the beds and leaves drifted against the kerbs.
  for (const [dx, dz] of [[0, 0], [0, .5], [-.25, 1], [.25, 1], [0, 1.5], [-.25, 2], [.25, 2]]) {
    for (const s of [-.24, .24]) {
      box(g, [6 + dx + s, .0028, -22.6 + dz], [.018, .001, .5], '#d8d6c8')
      box(g, [6 + dx, .0031, -22.6 + dz + s], [.5, .001, .018], '#d8d6c8')
    }
  }
  for (const x of [-22.5, -6, 11, 24]) {
    rod(g, [x, 0, -16.5], [x, .72, -16.5], .2, '#4a5c4e', 14)
    for (const y of [.08, .66]) rod(g, [x, y, -16.5], [x, y + .04, -16.5], .215, '#3a463c', 14)
  }
  for (let i = 0; i < 420; i++) {
    const bed = -25.5 + 8.5 * Math.floor(q() * 7)
    box(g, [bed + (q() - .5) * 5, .004 + q() * .003, -18.55 - q() * q() * 1.4], [.05 + q() * .05, .002, .03 + q() * .03], ['#8a7434', '#6d5a2a', '#5a6634'][i % 3]).rotation.y = q() * 3
  }
}

const greens = ['#4d6638', '#5f7a41', '#3b5230', '#718a4a']
function leaves(g: T.Object3D, x: number, y: number, z: number, size: number, q: () => number) {
  const clump = new T.Mesh(sprig, paint(greens[Math.floor(q() * 4)]))
  clump.position.set(x, y, z)
  clump.scale.setScalar(size)
  clump.rotation.set(q() * 3, q() * 3, q() * 3)
  g.add(clump)
}

// Twelve small crossed leaves, shared by every clump.
const sprig = (() => {
  const r = random(17), points: number[] = [], uv: number[] = []
  for (let i = 0; i < 12; i++) {
    const at = new T.Vector3(r() - .5, r() - .5, r() - .5)
    const a = new T.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(.45)
    const b = new T.Vector3(r() - .5, r() - .5, r() - .5).cross(a).normalize().multiplyScalar(.2)
    for (const s of [1, -1]) for (const v of [at.clone().add(a), at.clone().addScaledVector(b, s), at.clone().sub(a)]) {
      points.push(v.x, v.y, v.z)
      uv.push(v.x, v.y)
    }
  }
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
})()

// The boundary wall: rendered panels between piers, a weathered coping, low iron railings and painted warnings.
export function estateWall(g: T.Group) {
  const z = -14.7, q = random(6907)
  const render = wallFinish('exterior', 72, '#b0a78f'), coping = wallFinish('cement', 73, '#8f8b7c')
  box(g, [0, .41, z], [58, .82, .26], render)
  box(g, [0, .06, z], [58, .12, .32], '#565346')
  box(g, [0, .855, z], [58, .07, .38], coping)
  for (let x = -29 + .2; x < 29; x += 2.9) {
    box(g, [x, .47, z], [.34, .94, .36], render)
    box(g, [x, .975, z], [.42, .07, .44], coping)
  }
  for (const y of [1.06, 1.28]) rod(g, [-28.8, y, z], [28.8, y, z], .016, '#4c5a50', 8)
  for (let x = -28.7; x < 28.8; x += .29) {
    rod(g, [x, .89, z], [x, 1.33, z], .009, '#4c5a50', 6)
    rod(g, [x, 1.33, z], [x, 1.37, z], .016, '#4c5a50', 6)
  }
  const words = ['\u4e0d\u51c6\u505c\u8eca', '\u8acb\u52ff\u4e82\u62cb\u5783\u573e', '\u4e0d\u51c6\u62db\u8cbc']
  const signs = words.map((text, i) => new T.MeshLambertMaterial({ alphaTest: .25, map: canvasMap(512, 96, c => {
    c.font = 'bold 66px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    c.fillStyle = i === 1 ? '#8e241a' : '#23211b'
    c.textAlign = 'center'
    c.fillText(text, 256, 72)
    for (let k = 0; k < 260; k++) c.clearRect(q() * 512, q() * 96, 1 + q() * 6, 1 + q() * 4)
  }) }))
  for (let i = 0; i < 9; i++) {
    const notice = new T.Mesh(new T.PlaneGeometry(2, .375), signs[i % 3])
    notice.position.set(-29 + .2 + 2.9 * (i * 2 + 1) + 1.45, .5, z + .134)
    g.add(notice)
  }
  // Bills pasted on the panels the warnings left bare, later ones over the torn remains of earlier ones.
  const bills = ['\u79df', '\u62db\u5de5', '\u642c\u5c4b', '\u901a\u6e20'].map((text, i) => new T.MeshLambertMaterial({ alphaTest: .5, map: canvasMap(128, 192, c => {
    c.fillStyle = ['#d8cdae', '#c4553c', '#d9d6c4', '#d8b24a'][i]; c.fillRect(0, 0, 128, 192)
    c.fillStyle = '#231a12'; c.textAlign = 'center'; c.font = 'bold 56px "Noto Serif CJK TC",serif'
    for (const [k, ch] of [...text].entries()) c.fillText(ch, 64, 66 + k * 60)
    for (let k = 0; k < 7; k++) c.fillRect(20, 148 + k * 6, 40 + q() * 50, 2)
    for (let k = 0; k < 14; k++) c.clearRect(q() < .5 ? q() * 12 : 114 + q() * 14, q() * 192, 6 + q() * 16, 5 + q() * 14)
    c.clearRect(0, 182, 24 + q() * 70, 10)
  }) }))
  for (let i = 0; i < 26; i++) {
    const panel = Math.floor(q() * 19), bill = new T.Mesh(new T.PlaneGeometry(.2, .3), bills[i % 4])
    bill.position.set(-28.8 + 2.9 * panel + .45 + q() * .25 + (q() < .5 ? 0 : 1.75), .36 + q() * .22, z + .1345 + i * .00004)
    bill.rotation.z = (q() - .5) * .16
    g.add(bill)
  }
  // Splashed mud and damp along the foot.
  for (let x = -28.6; x < 28.6; x += .42) box(g, [x + q() * .2, .135, z + .1315], [.2 + q() * .25, .02 + q() * .035, .002], '#6e6753')
}
