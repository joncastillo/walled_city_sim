import * as T from 'three'
import { alleyBMetres } from './plan'
import { abreast } from './shops'
import { nearTriangles } from './surface-detail'
import { claim, claimed } from './wall-claims'
import { facadeDepth } from './facade-depth'

// Printed notices, a painted shop board and a tear-off calendar (studies-posters.json). The art in public/signs is lettered
// by script over a local Krea surface; every name is invented. Each sheet goes only where the wall behind it is flat: rays
// from in front must reach the same depth at a close grid of points, so nothing is pasted over a pipe, a door frame or thin air.
export function laneSigns(root: T.Object3D) {
  const g = new T.Group(), cast = nearTriangles(root) // rays against the triangles near them only; the whole scene took minutes
  const loader = new T.TextureLoader()
  const sheet = (name: string, w: number, h: number, glow = .1) => {
    const map = loader.load('/signs/detail-' + name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow, polygonOffset: true, polygonOffsetFactor: -2 }))
    m.name = 'sign-' + name
    return m
  }
  // How far the wall is from 'from' along 'dir', or null where it is not flat over the whole sheet.
  const flat = (from: T.Vector3, dir: T.Vector3, w: number, h: number, slack = .045) => {
    const side = new T.Vector3(-dir.z, 0, dir.x)
    let near = Infinity, far = 0
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 10; j++) {
      const u = i / 6 - .5, v = j / 10 - .5
      const at = from.clone().addScaledVector(side, u * w)
      at.y += v * h
      const hit = cast(at, dir, 1.35) // short: the helper looks only in the cells at both ends of the ray
      if (!hit) return null
      near = Math.min(near, hit.distance); far = Math.max(far, hit.distance)
    }
    return far - near < slack ? near : null
  }
  const used: T.Vector3[] = []
  const hang = (mesh: T.Mesh, from: T.Vector3, dir: T.Vector3, d: number) => {
    mesh.position.copy(from).addScaledVector(dir, d - .008)
    mesh.rotation.y = Math.atan2(-dir.x, -dir.z)
    used.push(mesh.position.clone())
    mesh.updateMatrixWorld()
    claim(new T.Box3().setFromObject(mesh)) // so no later sheet, door or plaster goes over it
    g.add(mesh)
  }
  // Alley B, from a chosen point of its traced line onwards, either wall.
  const lane = (name: string, w: number, h: number, y: number, start: number) => {
    for (let k = start; k < alleyBMetres.length - 1; k++) for (const t of [.15, .35, .55, .75, .95]) for (const s of [1, -1]) {
      const [ax, az] = alleyBMetres[k], [bx, bz] = alleyBMetres[k + 1], len = Math.hypot(bx - ax, bz - az)
      const from = new T.Vector3(ax + (bx - ax) * t, y, az + (bz - az) * t), dir = new T.Vector3(-(bz - az) / len * s, 0, (bx - ax) / len * s)
      if (from.z < 10.5 || abreast(from.x + dir.x * .75, from.z + dir.z * .75, .6) || used.some(p => p.distanceTo(from) < 2.2)) continue
      const d = flat(from, dir, w + .06, h + .06)
      if (d === null || d < .45 || d > 1.3) continue
      hang(sheet(name, w, h), from, dir, d)
      return
    }
  }
  lane('ratbait', .46, .33, 1.62, 5)
  lane('trespass', .34, .42, 1.45, 8)
  lane('shopboard', .42, .96, 1.55, 3)
  // A spot of flat lane wall for something w by h, from a point of the traced line on. 'want' can ask for more.
  const why = { bumpy: 0, far: 0, claimed: 0 }
  ;(globalThis as { signWhy?: unknown }).signWhy = why
  function spot(w: number, h: number, y: number, start: number, apart: number, want?: (at: T.Vector3, t: T.Vector3) => boolean, slack = .06) {
    for (const dy of [0, .2, -.2]) for (let k = start; k < alleyBMetres.length - 1; k++) for (const t of [.25, .45, .65, .85, .1]) for (const s of [-1, 1]) {
      const [ax, az] = alleyBMetres[k], [bx, bz] = alleyBMetres[k + 1], len = Math.hypot(bx - ax, bz - az)
      const from = new T.Vector3(ax + (bx - ax) * t, y + dy, az + (bz - az) * t), dir = new T.Vector3(-(bz - az) / len * s, 0, (bx - ax) / len * s)
      if (from.z < 10.5 || abreast(from.x + dir.x * .75, from.z + dir.z * .75, .6) || used.some(p => Math.hypot(p.x - from.x, p.z - from.z) < apart)) continue
      const d = flat(from, dir, w, h, slack)
      if (d === null) { why.bumpy++; continue }
      if (d < .45 || d > 1.3) { why.far++; continue }
      const at = from.clone().addScaledVector(dir, d - .008), along = new T.Vector3((bx - ax) / len, 0, (bz - az) / len)
      if (claimed(footprint(at, along, w, h))) { why.claimed++; continue }
      if (want && !want(at, along)) continue
      return { from, dir, d, at, along }
    }
    return null
  }
  function footprint(at: T.Vector3, t: T.Vector3, w: number, h: number) {
    // claimed() boxes are already padded, so test a little inside the true size.
    return new T.Box3().setFromCenterAndSize(at, new T.Vector3(Math.max(.02, Math.abs(t.x) * w - .2), Math.max(.02, h - .2), Math.max(.02, Math.abs(t.z) * w - .2)))
  }
  function wallWriting() {
    // [art, width, height, centre height, first segment]
    const writings: [string, number, number, number, number][] = [['write-door', .36, 1.0, 1.45, 4], ['write-red', .84, .56, 1.6, 10], ['write-chalk', .7, .35, 1.3, 6], ['write-paint', .98, .35, 1.75, 14], ['write-chalk', .56, .28, 1.05, 20]]
    for (const [name, w, h, y, start] of writings) {
      const at = spot(w, h, y, start, 1.4) || spot(w, h, y, 2, .9, undefined, .09)
      if (!at) continue
      const mesh = sheet(name, w, h)
      const m = mesh.material as T.MeshLambertMaterial
      m.transparent = true
      m.depthWrite = false
      hang(mesh, at.from, at.dir, at.d)
      claim(footprint(at.at, at.along, w, h))
    }
  }
  // Banks of meters on a board beside a door (U28): printed faces, a tail from each up to one shared run, tin letter boxes and a water meter.
  function meterBanks() {
    const mat = (color: string) => new T.MeshLambertMaterial({ color })
    const board = mat('#3b2f22'), case_ = mat('#24231f'), tin = mat('#63665e'), wire = mat('#141413'), brass = mat('#6e5a32')
    const face = sheet('meter', .16, .22).material, dial = sheet('water', .11, .11).material as T.MeshLambertMaterial
    dial.transparent = true
    let n = 0
    for (const start of [4, 9, 15]) {
      const doorBeside = (at: T.Vector3, t: T.Vector3) => [-1, 1].some(s => claimed(new T.Box3().setFromCenterAndSize(at.clone().addScaledVector(t, s * .75), new T.Vector3(.1, .5, .1))))
      const at = spot(.7, .8, 1.6, start, 1.5, doorBeside, .13) || spot(.7, .8, 1.6, start, 1.5, undefined, .13) || spot(.7, .8, 1.6, 2, 1, undefined, .18)
      if (!at) continue
      const bank = new T.Group()
      bank.name = 'sign-meters'
      const add = (geo: T.BufferGeometry, m: T.Material | T.Material[], x: number, y: number, z: number) => {
        const mesh = new T.Mesh(geo, m)
        mesh.position.set(x, y, z)
        bank.add(mesh)
        return mesh
      }
      const block = (w: number, h: number, d: number, m: T.Material, x: number, y: number) => add(new T.BoxGeometry(w, h, d), m, x, y, d / 2)
      const tail = (pts: [number, number, number][], r = .006) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), 24, r, 5), wire, 0, 0, 0)
      const count = 3, step = .19
      block(count * step + .08, .34, .02, board, 0, .12)
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * step, dy = (i * 7 + n) % 3 * .012 - .012
        block(.16, .22, .08, case_, x, .12 + dy)
        add(new T.PlaneGeometry(.155, .213), face, x, .12 + dy, .0815)
        tail([[x, .23 + dy, .05], [x + .012, .34, .035], [x * .7, .42 + i * .008, .02], [.34, .44 + i * .008, .02], [.37, .49, .012]])
        tail([[x - .03, .02 + dy, .05], [x - .04, -.05, .03], [x * .5 - .2, -.09 - i * .006, .018], [-.36, -.1, .014], [-.38, .3, .01], [-.38, .49, .012]], .005)
      }
      for (let i = 0; i < 2; i++) { // letter boxes, each with its slot
        const x = -.2 + i * .25, y = -.24 - i * .03
        block(.19, .2, .06, i ? tin : case_, x, y)
        add(new T.BoxGeometry(.11, .012, .004), wire, x, y + .05, .062)
        add(new T.BoxGeometry(.03, .035, .012), brass, x, y - .05, .065)
      }
      add(new T.CylinderGeometry(.014, .014, .42, 8), brass, .29, -.22, .035)
      add(new T.CylinderGeometry(.06, .06, .05, 16), brass, .29, -.24, .045).rotation.x = Math.PI / 2
      add(new T.PlaneGeometry(.11, .11), dial, .29, -.24, .0715)
      bank.position.copy(at.from).addScaledVector(at.dir, at.d - .004)
      bank.rotation.y = Math.atan2(-at.dir.x, -at.dir.z)
      used.push(bank.position.clone())
      g.add(bank)
      claim(footprint(bank.position, at.along, .8, .95))
      n++
    }
  }
  // The calendar hangs indoors on the cycle shop's wall, a spot read off the room once (the lane rays do not reach inside).
  const room = () => {
    const calendar = sheet('calendar', .28, .56, 0)
    calendar.position.set(-2.49, 1.75, 11.84)
    calendar.rotation.y = 3.1
    g.add(calendar)
  }
  room()
  wallWriting()
  meterBanks()
  // A dentist's wooden name board (P18) above head height and a toothpaste bill, on flat lane wall.
  for (const [name, w, h, y, start] of [['nameboard', .84, .2, 1.95, 12], ['toothpaste', .32, .48, 1.5, 17]] as const) {
    const at = spot(w, h, y, start, 1.2) || spot(w, h, y, 2, .8, undefined, .09)
    if (!at) continue
    hang(sheet(name, w, h), at.from, at.dir, at.d)
    claim(footprint(at.at, at.along, w, h))
  }
  moreSigns()
  roadSigns()
  // A painted repair and bone-setter advert (blue5), two more boards (city4, study-5) and a door god's paper with its incense tin (study-6).
  function moreSigns() {
    for (const [name, w, h, y, start] of [['write-bone', .72, .76, 1.5, 8], ['dentboard', .26, .96, 1.55, 14], ['restboard', .62, .34, 1.85, 17], ['doorgod', .2, .31, .5, 11]] as const) {
      const at = spot(w, h, y, start, 1.1) || spot(w, h, y, 2, .7, undefined, .09)
      if (!at) continue
      const mesh = sheet(name, w, h)
      if (name === 'write-bone') { const m = mesh.material as T.MeshLambertMaterial; m.transparent = true; m.depthWrite = false }
      hang(mesh, at.from, at.dir, at.d)
      claim(footprint(at.at, at.along, w, h))
      if (name !== 'doorgod') continue
      const foot = mesh.position.clone().addScaledVector(at.dir, -.05)
      const tin = new T.Mesh(new T.CylinderGeometry(.035, .03, .07, 10), new T.MeshLambertMaterial({ color: '#8a3a22' }))
      tin.position.copy(foot).setY(foot.y - .2)
      g.add(tin)
      for (let i = -1; i <= 1; i++) {
        const stick = new T.Mesh(new T.CylinderGeometry(.003, .003, .16, 4), new T.MeshLambertMaterial({ color: '#b5462f', emissive: '#401000' }))
        stick.position.set(tin.position.x + at.along.x * i * .014, tin.position.y + .1, tin.position.z + at.along.z * i * .014)
        g.add(stick)
      }
    }
  }
  // The road front below the hanging boards: a cola fascia over a store (P03) and a tobacco box sign (P06).
  function roadSigns() {
    const wallAt = facadeDepth(root, 2, 40, 4)
    const up = ((globalThis as { boardsUp?: T.Box3[] }).boardsUp ||= [])
    const iron = new T.MeshLambertMaterial({ color: '#35302a' })
    const place = (from: number, w: number, y: number, h: number, out: number) => {
      for (let x = from; x < 38; x += .25) {
        const zs = [-w / 2, 0, w / 2].map(u => wallAt(x + u, y))
        if (zs.some(z => z === null)) continue
        const near = Math.min(...zs as number[])
        if (Math.max(...zs as number[]) - near > .12) continue
        const box = new T.Box3(new T.Vector3(x - w / 2, y - h / 2, near - out), new T.Vector3(x + w / 2, y + h / 2, near))
        if (up.some(b => b.intersectsBox(box))) continue
        up.push(box)
        return { x, z: near }
      }
      return null
    }
    const cola = place(16, 1.7, 2.95, .46, .12)
    if (cola) {
      const front = sheet('cola', 1.7, .46, .2), back = new T.Mesh(new T.BoxGeometry(1.74, .5, .07), iron)
      back.position.set(cola.x, 2.95, cola.z - .045)
      front.position.set(cola.x, 2.95, cola.z - .085)
      front.rotation.y = Math.PI
      g.add(back, front)
    }
    const smoke = place(14, .12, 2.9, .6, .95)
    if (smoke) {
      const z = smoke.z - .55, face = sheet('smoke', .74, .58, .25)
      const body = new T.Mesh(new T.BoxGeometry(.08, .62, .78), iron), other = face.clone()
      body.position.set(smoke.x, 2.9, z)
      face.position.set(smoke.x + .045, 2.9, z)
      face.rotation.y = Math.PI / 2
      other.position.set(smoke.x - .045, 2.9, z)
      other.rotation.y = -Math.PI / 2
      const arm = new T.Mesh(new T.BoxGeometry(.035, .035, .95), iron)
      arm.position.set(smoke.x, 3.23, smoke.z - .48)
      g.add(body, face, other, arm)
    }
  }
  ;(globalThis as { laneSigns?: unknown }).laneSigns = g.children.map(m => ({ name: m.name, at: m.position.toArray().map(n => +n.toFixed(2)), yaw: +m.rotation.y.toFixed(2) }))
  return g
}
