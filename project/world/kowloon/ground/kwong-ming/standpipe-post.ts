import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { rubble } from '../../../../components/props/worn-stone'

// The broken corner: front, at the top, on the left as Mei faces it (study-14).
const spall = new T.Vector3(.19, .34, -.165)

// Old render gone grey: pitted, damp up from the floor and streaked white with lime where water runs off the top.
function skin() {
  return canvasMap(1024, 512, c => {
    const r = random(36)
    c.fillStyle = '#827d70'; c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 500; i++) {
      const x = r() * 1024, y = r() * 512, R = 8 + r() * r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(52,48,38,.22)', 'rgba(196,192,178,.2)', 'rgba(110,88,56,.16)'][i % 3]); g.addColorStop(1, 'rgba(120,112,96,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? 'rgba(34,30,24,.42)' : 'rgba(206,200,184,.32)'
      c.fillRect(r() * 1024, r() * 512, 1 + r() * r() * 4, 1 + r() * r() * 3)
    }
    // Where the corner has spalled: the grit and stones of the mix, in a ragged dark hollow.
    c.fillStyle = '#54483a'
    c.beginPath()
    for (let k = 0; k < 22; k++) c.lineTo(897 + Math.cos(k / 3.5) * (34 + r() * 26), 42 + Math.sin(k / 3.5) * (26 + r() * 26))
    c.fill()
    for (let i = 0; i < 170; i++) {
      c.fillStyle = ['#a89a82', '#6e6252', '#33291f', '#c4bba6'][i % 4]
      c.beginPath(); c.ellipse(897 + (r() - .5) * 80, 42 + (r() - .5) * 68, 1 + r() * r() * 7, 1 + r() * r() * 5, r() * 3, 0, 7); c.fill()
    }
    // Lime runs: ragged and uneven, thickest at the top.
    for (let i = 0; i < 90; i++) {
      let x = r() * 1024
      const long = 50 + r() * r() * 420, wide = 1 + r() * r() * 9, wet = i % 3 === 0
      c.strokeStyle = wet ? 'rgba(38,36,30,.3)' : 'rgba(214,212,200,.3)'
      c.lineWidth = wide
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 20; y < long; y += 20) c.lineTo(x += (r() - .5) * 7, y)
      c.stroke()
    }
    const foot = c.createLinearGradient(0, 360, 0, 512)
    foot.addColorStop(0, 'rgba(30,30,24,0)'); foot.addColorStop(1, 'rgba(30,30,24,.7)')
    c.fillStyle = foot; c.fillRect(0, 360, 1024, 152)
    // One crack wanders down from the broken corner.
    c.strokeStyle = 'rgba(30,26,20,.7)'; c.lineWidth = 1.6
    let x = 180
    c.beginPath(); c.moveTo(x, 20)
    for (let y = 34; y < 270; y += 12) c.lineTo(x += (r() - .42) * 14, y)
    c.stroke()
  })
}

// P26, study-14: the squat cast block the tap rail passes through, rounded over its top, on its plinth.
// Centred on x = 0, stands on y = 0.
export function standpipePost(z: number) {
  const g = new T.Group(), r = random(34)
  const render = new T.MeshStandardMaterial({ map: skin(), roughness: .86 })
  render.bumpMap = render.map
  render.bumpScale = .5
  // The only bulb hangs almost over its front face: the pale render keeps a little of its own light.
  render.emissive.set('#ffffff')
  render.emissiveMap = render.map
  render.emissiveIntensity = .045
  const shoulders = new RoundedBoxGeometry(.4, .78, .34, 14, .085)
  const bites = Array.from({ length: 14 }, () => ({
    at: new T.Vector3((r() > .5 ? .2 : -.2), (r() - .5) * .76, (r() > .5 ? .17 : -.17)), size: .045 + .05 * r() * r() }))
  const p = shoulders.attributes.position, uv = shoulders.attributes.uv, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    // One skin goes right round the block, so the runs do not repeat face by face.
    const turn = Math.atan2(v.x / .2, v.z / .17) / (Math.PI * 2) + .5
    uv.setXY(i, turn, (v.y + .39) / .78)
    let knocked = 0
    for (const bite of bites) knocked = Math.max(knocked, 1 - v.distanceTo(bite.at) / bite.size)
    const broken = Math.max(0, 1 - v.distanceTo(spall) / .11)
    const lumpy = .003 * Math.sin(v.y * 31 + v.x * 17) * Math.sin(v.z * 29 + v.y * 13) + broken * .007 * Math.sin(v.x * 190) * Math.sin(v.y * 170 + v.z * 140)
    // A little narrower at the top, and domed.
    const taper = 1 - .08 * Math.max(0, v.y / .39)
    v.x *= taper; v.z *= taper
    v.y += .018 * Math.max(0, v.y / .39) * (1 - (v.x / .2) ** 2)
    v.multiplyScalar(1 - knocked * .14 - broken * .13).addScalar(lumpy)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  // The turn wraps from 1 to 0 down the back of the block: carry those triangles on past 1.
  const made = shoulders.index ? shoulders.toNonIndexed() : shoulders
  const flat = made.attributes.uv
  for (let i = 0; i < flat.count; i += 3) {
    const u = [0, 1, 2].map(k => flat.getX(i + k))
    if (Math.max(...u) - Math.min(...u) > .5) u.forEach((at, k) => { if (at < .5) flat.setX(i + k, at + 1) })
  }
  // The top is skinned flat, or the runs would crowd into its middle like the folds of a cloth.
  const at = made.attributes.position
  for (let i = 0; i < at.count; i += 3) {
    if ([0, 1, 2].some(k => at.getY(i + k) < .345)) continue
    for (let k = 0; k < 3; k++) flat.setXY(i + k, .3 + at.getX(i + k) * .5, .5 + at.getZ(i + k))
  }
  render.map!.wrapS = T.RepeatWrapping
  made.computeVertexNormals()
  const block = new T.Mesh(made, render)
  block.position.set(0, .485, z)
  g.add(block)
  // Aggregate showing where the corner has spalled.
  for (let i = 0; i < 16; i++) {
    const size = .006 + .008 * r(), stone = rubble(size, i + 90)
    stone.position.set(.158 - r() * .062 - (i % 3) * .004, .485 + .352 - r() * .075, z - .134 - r() * .012)
    stone.rotation.set(r() * 6, r() * 6, r() * 6)
    g.add(stone)
  }
  const cement = wallFinish('cement', 91, '#8f897c', 1.4)
  const plinth = new T.Mesh(new RoundedBoxGeometry(.49, .104, .486, 3, .016), cement)
  plinth.position.set(0, .052, z + .007)
  g.add(plinth)
  // A mortar fillet where the block was bedded.
  for (const [x, dz, w, turn] of [[0, -.17, .36, 0], [0, .17, .36, 0], [-.2, 0, .3, 1], [.2, 0, .3, 1]]) {
    const fillet = new T.Mesh(new T.CylinderGeometry(.018, .018, w, 8), cement)
    fillet.position.set(x, .106, z + dz)
    fillet.rotation.set(turn ? Math.PI / 2 : 0, 0, turn ? 0 : Math.PI / 2)
    g.add(fillet)
  }
  // Iron collars where the rail enters, with the rust they shed down both faces.
  const rust = new T.MeshStandardMaterial({ color: '#6b4128', roughness: .7, metalness: .4 })
  const stain = canvasMap(64, 256, c => {
    for (let i = 0; i < 70; i++) {
      const x = 32 + (r() - .5) * 34 * r(), length = 30 + r() * r() * 220
      const run = c.createLinearGradient(0, 0, 0, length)
      run.addColorStop(0, '#3f2a1a78'); run.addColorStop(1, '#3f2a1a00')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 3, length)
    }
  })
  const weep = new T.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: .9 })
  for (const side of [-1, 1]) {
    rod(g, [side * .18, .765, z - .003], [side * .216, .765, z - .003], .052, rust, 20)
    rod(g, [side * .212, .765, z - .003], [side * .235, .765, z - .003], .037, rust, 8)
    const run = new T.Mesh(new T.PlaneGeometry(.11, .5), weep)
    run.position.set(side * .207, .46, z - .003)
    run.rotation.y = side * Math.PI / 2
    g.add(run)
  }
  return g
}
