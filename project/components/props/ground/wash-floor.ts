import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { dots, fbm, grit, lampSmears, lump, noise } from './index'

// The wash place under the taps (P27): small wet mosaic setts, flat-faced with eased arrises, bedded by
// the sheet so that each square of them sits a little out of true with the next, in a dirt-filled bed with a
// broken patch of repair, a worn cast kerb along the front and a round floor gully with water lying about it.
// Metres, floor at y = 0, front toward -Z, wall toward +Z.

const PITCH = .027, SHEET = 11 // one sett with its joint; setts along the side of a paper-faced sheet
const BED = .0012, CROWN = .0034 // heights of the cement bed and of a sett's face
const WATER = .0041 // the level of the standing water, just over the faces

type At = [number, number]
type Floor = { wide: number, long: number, drain: At, cut: number, patch: At }

// How wet the floor is at a place, 0 dry to 1 under water: round the gully, along the run down from the
// taps, and in a few low places. The stains, the gloss and the standing water all follow it.
function wetness({ wide, long, drain }: Floor, seed: number, x: number, z: number) {
  const near = 1 - Math.min(1, Math.hypot(x - drain[0], z - drain[1]) / .42)
  const ax = wide * .3 - drain[0], az = long * .3 - drain[1]
  const t = T.MathUtils.clamp(((x - drain[0]) * ax + (z - drain[1]) * az) / (ax * ax + az * az), 0, 1)
  const run = 1 - Math.min(1, Math.hypot(x - drain[0] - ax * t, z - drain[1] - az * t) / .2)
  return T.MathUtils.smoothstep(fbm(x * 4.2 + seed, z * 5.5) + near * .2 + run * .14, .5, .7)
}

// The dirt proper, broken up by noise so that nothing shows as a round blot: brown staining, black-green
// slime in the angle of the wall, silt banked behind the kerb, mottled glaze and the darkening of the wet.
function filth(floor: Floor, seed: number) {
  const { wide, long } = floor
  const w = 1536, h = Math.round(w * long / wide)
  const grain = random(seed + 92)
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d')!, img = c.createImageData(w, h)
  const smooth = T.MathUtils.smoothstep, near = (far: number, reach: number) => Math.max(0, 1 - far / reach)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    // Canvas rows run from the front of the floor to the wall.
    const x = (i / w - .5) * wide, z = (j / h - .5) * long
    const ragged = fbm(x * 13 + seed, z * 37) + (noise(x * 95, z * 95 + seed) - .5) * .42 + (noise(x * 260, z * 260) - .5) * .2
    let red = 0, green = 0, blue = 0, alpha = 0
    const lay = (tone: number[], a: number) => {
      const out = a + alpha * (1 - a)
      if (out <= 0) return
      const under = alpha * (1 - a)
      red = (tone[0] * a + red * under) / out; green = (tone[1] * a + green * under) / out; blue = (tone[2] * a + blue * under) / out
      alpha = out
    }
    const wet = wetness(floor, seed, x, z)
    // Trodden and scrubbed places stay cleaner than the margins.
    lay([96, 76, 46], smooth(fbm(x * 5.3 + 3, z * 6.1 + seed) + (ragged - .5) * .5, .45, .75) * .34)
    // Each sett's glaze is clouded, not one even colour.
    lay([70, 56, 34], smooth(noise(x * 120 + seed, z * 120), .45, .9) * .2)
    lay([238, 230, 204], smooth(noise(x * 71, z * 71 + seed), .66, .92) * .14)
    const wall = near(long / 2 - z, .19)
    lay([22, 30, 13], smooth(ragged + wall * .5, .72, .98) * Math.min(1, wall * 1.8) * .7)
    const kerb = near(z + long / 2, .12)
    lay([48, 36, 20], smooth(ragged + kerb * .35, .62, 1.02) * Math.min(1, kerb * 1.8) * .6)
    // Fine mineral flecks survive in the glaze and in the exposed cement.
    const fleck = grain()
    lay([46, 39, 26], fleck ** 12 * .19)
    lay([20, 16, 8], wet * .21)
    // A faint tide line where a pool has drawn back.
    lay([96, 76, 44], Math.max(0, 1 - Math.abs(wet - .08) / .07) * smooth(ragged, .35, .65) * .24)
    img.data.set([red, green, blue, Math.round(alpha * 255)], (j * w + i) * 4)
  }
  c.putImageData(img, 0, 0)
  return canvas
}

// What has gathered on the floor, painted once over setts and cement alike: canvas top is the front (-Z).
function grime(floor: Floor, seed: number) {
  const { wide, long, drain, cut } = floor
  const w = 1536, h = Math.round(w * long / wide), k = w / wide
  const r = random(seed), px = (drain[0] / wide + .5) * w, py = (drain[1] / long + .5) * h
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, far: number, tone: string, a: number) => {
    const soft = c.createRadialGradient(x, y, 0, x, y, far)
    soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
  }
  const colour = canvasMap(w, h, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h)
    // Soap scum and lime in a broken ring round the gully, dirt drawn into its mouth.
    for (let i = 0; i < 90; i++) {
      const a = r() * 7, far = (cut + r() * r() * .09) * k
      blot(c, px + Math.cos(a) * far, py + Math.sin(a) * far, 3 + r() * 13, '226,222,200', .25 + r() * .3)
    }
    blot(c, px, py, (cut + .05) * k, '30,20,8', .5)
    // A settlement crack wandering from the wall into the gully, black with what it holds.
    for (const [wet, thick] of [['rgba(40,28,12,.35)', 9], ['rgba(10,7,3,.9)', 2.4]] as const) {
      const step = random(seed + 77)
      c.strokeStyle = wet; c.lineWidth = thick; c.lineJoin = 'round'
      c.beginPath(); c.moveTo(px - .46 * k, h)
      for (let i = 1; i <= 16; i++) c.lineTo(T.MathUtils.lerp(px - .46 * k, px, i / 16) + (step() - .5) * 34 * (i < 16 ? 1 : 0), T.MathUtils.lerp(h, py, (i / 16) ** 1.3) + (step() - .5) * 26)
      c.stroke()
    }
    // Rust run out from under the old iron along the wall, and lime dried in streaks on the way to the gully.
    for (let i = 0; i < 26; i++) {
      let x = r() * w, y = h - r() * .12 * k
      const far = 2 + r() * 7
      for (let n = 0; n < 14; n++) blot(c, x += (r() - .5) * 9, y -= r() * 9, far * (1 - n / 18), '128,62,20', .16)
    }
    for (let i = 0; i < 46; i++) {
      const t = r(), x = T.MathUtils.lerp(.8 * w, px, t) + (r() - .5) * 90, y = T.MathUtils.lerp(.8 * h, py, t) + (r() - .5) * 60
      c.save(); c.translate(x, y); c.rotate(Math.atan2(py - .8 * h, px - .8 * w)); c.scale(3.4, 1)
      blot(c, 0, 0, 3 + r() * 7, '214,208,184', .1 + r() * .18)
      c.restore()
    }
    // Grit trodden into the glaze and a few hairline cracks in single setts.
    for (let i = 0; i < 7000; i++) { c.fillStyle = i % 7 ? `rgba(34,24,10,${.15 + r() * .4})` : 'rgba(255,250,230,.4)'; c.fillRect(r() * w, r() * h, .6 + r() * r() * 2, .6 + r() * r() * 2) }
    c.lineWidth = .7
    for (let i = 0; i < 110; i++) {
      let x = r() * w, y = r() * h
      const a = r() * 7
      c.strokeStyle = `rgba(40,28,12,${.2 + r() * .35})`
      c.beginPath(); c.moveTo(x, y)
      for (let n = 0; n < 4; n++) c.lineTo(x += Math.cos(a) * 4 + (r() - .5) * 3, y += Math.sin(a) * 4 + (r() - .5) * 3)
      c.stroke()
    }
    c.drawImage(filth(floor, seed), 0, 0, w, h)
  })
  // Gloss follows the water: a sheet running to the gully, pools in the low places, matt where silt lies.
  const gloss = canvasMap(512, Math.round(512 * long / wide), c => {
    const gw = c.canvas.width, gh = c.canvas.height, img = c.createImageData(gw, gh)
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = (i / gw - .5) * wide, z = (j / gh - .5) * long
      const wet = wetness(floor, seed, x, z)
      const scour = fbm(x * 24 + seed, z * 65)
      const pits = noise(x * 106, z * 106 + seed) ** 4
      const v = 255 * T.MathUtils.lerp(.19 + .38 * scour + .31 * pits, .085 + .09 * scour + .1 * pits, wet)
      img.data.set([v, v, v, 255], (j * gw + i) * 4)
    }
    c.putImageData(img, 0, 0)
  })
  gloss.colorSpace = T.NoColorSpace
  return { colour, gloss }
}

// Use the same perimeter for the repair and the missing setts. A centre test alone
// leaves glazed corners sticking up through the feathered cement.
function repairEdge(seed: number, a: number): At {
  const x = Math.cos(a), z = Math.sin(a)
  const scale = 1 + (fbm(x * 3 + seed, z * 3) - .5) * .7
  return [-x * scale * .157, z * scale * .117]
}

const repairSteps = 56
const collarSteps = 72
function collarRadius(cut: number, seed: number, u: number) {
  const a = u * Math.PI * 2
  const lip = fbm(Math.cos(a) * 4, Math.sin(a) * 4 + seed)
  return cut + .005 + (lip - .5) * .022 + (noise((u % 1) * 70, seed) - .5) * .009
}

function clearance(steps: number, edge: (u: number) => At) {
  const rim = Array.from({ length: steps }, (_, i) => edge(i / steps))
  const reach = Math.max(...rim.map(([x, z]) => Math.hypot(x, z)))
  return (x: number, z: number, radius: number) => {
    if (Math.hypot(x, z) > reach + radius) return true
    let inside = false
    let [ax, az] = rim[rim.length - 1]
    for (const [bx, bz] of rim) {
      const dx = bx - ax, dz = bz - az
      const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < radius) return false
      if ((az > z) !== (bz > z) && x < ax + (z - az) * dx / dz) inside = !inside
      ax = bx
      az = bz
    }
    return !inside
  }
}

// The paper sheets share joint lines. Let the lines wander along a course, with a
// wider mortar joint at sheet boundaries. All dimensions are in metres.
function setts(floor: Floor, seed: number, kerb: At) {
  const { wide, long, drain, cut, patch } = floor
  const r = random(seed + 3), fracture = random(seed + 44)
  const clear = clearance(repairSteps, u => repairEdge(seed, u * Math.PI * 2))
  const outsideCollar = clearance(collarSteps, u => {
    const a = u * Math.PI * 2, radius = collarRadius(cut, seed, u)
    return [-Math.cos(a) * radius, Math.sin(a) * radius]
  })
  const position: number[] = [], normal: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  const rows = Math.floor(long / PITCH), cols = Math.floor(wide / PITCH)
  const tone = new T.Color(), up = new T.Vector3()
  const joint = (i: number, along: number, key: number) =>
    i * PITCH + (noise(i * .36 + key, along * .09) - .5) * .006
  const gap = (i: number) => (i % SHEET ? .00086 : .0018) + r() * .00072
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const left = joint(col, row, seed) + gap(col) - wide / 2
      const right = joint(col + 1, row, seed) - gap(col + 1) - wide / 2
      const front = joint(row, col, seed + 41) + gap(row) - long / 2
      const back = joint(row + 1, col, seed + 41) - gap(row + 1) - long / 2
      const cx = (left + right) / 2, cz = (front + back) / 2
      const hx = (right - left) / 2, hz = (back - front) / 2
      const radius = Math.hypot(hx, hz), end = wide / 2 - Math.abs(cx)
      const distance = Math.hypot(cx - drain[0], cz - drain[1])
      if (r() < Math.max(.008, .55 * (1 - end / .09)) || end < hx + .003) continue
      const behindKerb = right > kerb[0] - .005 && left < kerb[1] + .005
      if (front < -long / 2 + (behindKerb ? .025 : 0) || back > long / 2) continue
      if (!outsideCollar(cx - drain[0], cz - drain[1], radius + .001) || !clear(cx - patch[0], cz - patch[1], radius + .001)) continue

      // Adjacent setts settle together. The lower lip around the gully takes more knocks.
      const wear = 1 - T.MathUtils.smoothstep(distance - cut, .03, .18)
      const dip = fbm(cx * 7 + seed, cz * 9)
      const height = CROWN + (.5 - dip) * .0008 - wear * .00038 - r() ** 8 * .00065
      const tipX = (r() - .5) * .043, tipZ = (r() - .5) * .043
      const chip = r() < .055 + wear * .23 ? Math.floor(r() * 4) : -1
      const pick = r(), batch = noise(Math.floor(col / SHEET) + seed, Math.floor(row / SHEET))
      tone.set(pick > .955 ? '#859080' : pick > .9 ? '#aa906e' : pick > .76 ? '#bba779' : '#d2c6ac')
      if (Math.hypot((cx - wide * .12) / .13, (cz - long * .2) / .09) < .7 + r() * .6) tone.set('#a9b09a')
      const scoured = fbm(cx * 5 + seed, cz * 9)
      tone.multiplyScalar(.66 + batch * .2 + scoured * .41 + r() * .12)

      // Keep each piece inside its joint lines. A knocked corner loses glaze
      // farther back than the clay body, leaving a ragged, exposed shoulder.
      const base = position.length / 3
      const face = .9 + r() * .045
      for (let corner = 0; corner < 4; corner++) {
        const sx = corner < 2 ? -1 : 1, sz = corner === 0 || corner === 3 ? -1 : 1
        const broken = corner === chip
        const bite = broken ? .35 + r() * .42 : .06 + r() * .12
        const steps = broken ? 4 : 1
        for (let side = 0; side <= steps; side++) {
          const t = corner % 2 ? side / steps : 1 - side / steps
          const u = sx * hx * (1 - bite * t), v = sz * hz * (1 - bite * (1 - t))
          const split = broken && side > 0 && side < steps
          const scale = split ? face - .08 - fracture() * .19 : face
          const y = T.MathUtils.clamp(height + (u * tipX + v * tipZ) * scale, BED + .0005, WATER - .00012)
          for (const rim of [false, true]) {
            const x = cx + u * (rim ? 1 : scale), z = cz + v * (rim ? 1 : scale)
            position.push(x, rim ? BED + .00002 : y, z)
            const slope = rim ? (y - BED) / ((1 - scale) * Math.hypot(u, v)) : split ? .14 : .012
            up.set(sx * slope * (1 - .83 * t) - tipX, 1, sz * slope * (.17 + .83 * t) - tipZ).normalize()
            normal.push(up.x, up.y, up.z)
            uv.push(x / wide + .5, .5 - z / long)
            const shade = rim ? .41 : split ? .69 : 1
            if (broken && rim) colour.push(.22, .13, .064)
            else colour.push(tone.r * shade, tone.g * shade, tone.b * shade)
          }
        }
      }
      // A centre fan keeps the top inside even a concave fracture.
      const centre = position.length / 3
      position.push(cx, T.MathUtils.clamp(height + .00007, BED + .0005, WATER - .00012), cz)
      up.set(-tipX, 1, -tipZ).normalize()
      normal.push(up.x, up.y, up.z)
      uv.push(cx / wide + .5, .5 - cz / long)
      colour.push(tone.r, tone.g, tone.b)
      for (let a = base; a < centre; a += 2) {
        const b = a + 2 === centre ? base : a + 2
        index.push(a, a + 1, b, b, a + 1, b + 1, centre, a, b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.setIndex(index)
  return geo
}

// Water standing over the setts: one level sheet, clear where the floor is dry, cut away round the gully's
// iron, over the proud repair and at the kerb.
function water(floor: Floor, seed: number) {
  const { wide, long, drain, cut, patch } = floor
  const geo = new T.PlaneGeometry(wide - .1, long - .03, Math.round(wide * 40), Math.round(long * 40))
  geo.rotateX(-Math.PI / 2).translate(0, WATER, .01)
  const p = geo.attributes.position, uv = geo.attributes.uv, index = geo.index!.array, keep: number[] = []
  const outsidePatch = clearance(repairSteps, u => repairEdge(seed, u * Math.PI * 2))
  const clear = (i: number) => Math.hypot(p.getX(i) - drain[0], p.getZ(i) - drain[1]) > cut - .012
    && outsidePatch(p.getX(i) - patch[0], p.getZ(i) - patch[1], .019)
  for (let i = 0; i < index.length; i += 3)
    if ([index[i], index[i + 1], index[i + 2]].every(clear)) keep.push(index[i], index[i + 1], index[i + 2])
  geo.setIndex(keep)
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / wide + .5, .5 - p.getZ(i) / long)
  const alpha = canvasMap(512, Math.round(512 * long / wide), c => {
    const w = c.canvas.width, h = c.canvas.height, img = c.createImageData(w, h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (i / w - .5) * wide, z = (j / h - .5) * long
      const depth = T.MathUtils.smoothstep(wetness(floor, seed, x, z), .45, .8)
      // It fades out before the edges of the sheet, so no straight shore shows.
      const edge = T.MathUtils.smoothstep(Math.min(wide / 2 - Math.abs(x) - .05, long / 2 - Math.abs(z) - .03), 0, .08)
      // Fade before the cut triangles at the drain so the reflection has no steps.
      const radius = Math.hypot(x - drain[0], z - drain[1])
      const shore = T.MathUtils.smoothstep(radius + (noise(x * 72, z * 72) - .5) * .011, cut + .018, cut + .05)
      const v = 255 * depth * edge * shore
      img.data.set([v, v, v, 255], (j * w + i) * 4)
    }
    c.putImageData(img, 0, 0)
  })
  alpha.colorSpace = T.NoColorSpace
  // Clear water has no colour of its own: it only adds what it mirrors, more the flatter it is looked
  // along. The darkening under it is painted into the floor. A faint shiver breaks the reflections up.
  const ripple = grit(seed + 6, 1)
  ripple.repeat.set(wide * 3.5, long * 3.5)
  return new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#000000', roughness: .045, metalness: 0, bumpMap: ripple, bumpScale: .55, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, alphaMap: alpha, envMap: lampSmears(), envMapIntensity: .85 }))
}

// A sheet of cement in the floor's own frame: `at` gives each point's place and height for u, v in 0..1.
function cement({ wide, long }: Floor, across: number, down: number, tint: string, seed: number, at: (u: number, v: number) => [number, number, number]) {
  const geo = new T.PlaneGeometry(1, 1, across, down)
  const p = geo.attributes.position, uv = geo.attributes.uv, colour: number[] = [], base = new T.Color(tint)
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), [x, y, z] = at(u, 1 - uv.getY(i))
    p.setXYZ(i, x, y, z)
    uv.setXY(i, x / wide + .5, .5 - z / long)
    const k = .7 + .6 * fbm(x * 31 + seed, z * 31) + (noise(x * 160, z * 160) - .5) * .5
    colour.push(base.r * k, base.g * k, base.b * k)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  return geo
}

// A cast upstand in worn lengths: rounded, pitted and chipped along its arris, the foot dark with damp.
function kerbRun(g: T.Group, from: number, to: number, z: number, seed: number) {
  const r = random(seed)
  const sand = dots('#b4b2a9', ['#a3a299', '#c2c0b6', '#85847b', '#aeab9f', '#cfccc0'], seed, 4200, 1.8)
  const concrete = new T.MeshStandardMaterial({ map: sand, bumpMap: grit(seed + 1, 2), bumpScale: 1.3, color: '#98968c', roughness: .62, metalness: .04, envMap: lampSmears(), envMapIntensity: .18, vertexColors: true })
  const deep = .06, edge = .007
  for (let x = from; x < to - .02;) {
    const long = Math.min(to - x, .26 + r() * .3), high = .03 + r() * .005, span = long - .005
    const geo = new T.BoxGeometry(span, high, deep, Math.ceil(span / (lightGraphics ? .024 : .009)), 5, lightGraphics ? 5 : 9)
    const p = geo.attributes.position, uv = geo.attributes.uv, colour: number[] = []
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i), py = p.getY(i), pz = p.getZ(i)
      // Round every arris by drawing the skin in to a smaller core.
      const cx = T.MathUtils.clamp(px, -span / 2 + edge, span / 2 - edge), cy = T.MathUtils.clamp(py, -high / 2 + edge, high / 2 - edge), cz = T.MathUtils.clamp(pz, -deep / 2 + edge, deep / 2 - edge)
      const out = Math.hypot(px - cx, py - cy, pz - cz)
      if (out > 0) { px = cx + (px - cx) * edge / out; py = cy + (py - cy) * edge / out; pz = cz + (pz - cz) * edge / out }
      const at = px + x + long / 2, up = py / high + .5
      // Bites knocked out of the top edges, and a surface nowhere quite true.
      const bite = up > .6 ? T.MathUtils.smoothstep(fbm(at * 23 + seed, pz * 40), .58, .74) * Math.min(1, Math.abs(pz) / deep * 2.6) : 0
      const lumpy = (fbm(at * 40, (pz + py) * 40 + seed) - .5) * .0022
      // Air holes left in the casting.
      const pit = up > .9 ? T.MathUtils.smoothstep(noise(at * 120 + seed, pz * 120), .76, .9) : 0
      py += lumpy - bite * .009 - pit * .0022
      pz *= 1 - bite * .12
      p.setXYZ(i, px, py, pz + Math.sin(at * 19) * .002 + lumpy * .6)
      uv.setXY(i, at * 4, (p.getZ(i) + py) * 4)
      const shade = (.3 + .7 * Math.min(1, up * 1.4)) * (.72 + .55 * fbm(at * 9, pz * 22 + seed)) * (1 - bite * .35) * (1 - pit * .4) * (noise(at * 190, pz * 190 + py * 90) > .86 ? .72 : 1)
      // Green-black creeping up one face and the other from the wet foot.
      const moss = T.MathUtils.smoothstep(fbm(at * 17 + seed, py * 60) - up * .45, .12, .38)
      colour.push(shade * (1 - moss * .65), shade * .98 * (1 - moss * .45), shade * .94 * (1 - moss * .7))
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, concrete)
    m.position.set(x + long / 2, high / 2 - .002, z)
    m.rotation.y = (r() - .5) * .018
    m.castShadow = m.receiveShadow = true
    g.add(m)
    x += long
  }
  const loose = new T.MeshStandardMaterial({ color: '#6b6352', roughness: .5 })
  for (let i = 0; i < (to - from) * 70; i++) {
    const s = .002 + r() * r() * .006, bit = lump(s, s * .7, s, 3100 + i % 30, loose)
    bit.position.set(from + r() * (to - from), 0, z + (r() < .6 ? 1 : -1) * (deep / 2 + .012 + r() * r() * .012))
    g.add(bit)
  }
}

// A round floor gully: dark sump, a flat cast seat and a slotted grate, rust bled into it, hair and scum caught.
export function floorDrain(radius = .14, seed = 8) {
  const g = new T.Group(), r = random(seed)
  const scale = dots('#5f574d', ['rgba(112,58,22,.4)', 'rgba(36,28,20,.35)', 'rgba(150,92,44,.25)', 'rgba(170,160,140,.2)'], seed, 900, 9)
  scale.repeat.setScalar(11)
  const iron = new T.MeshStandardMaterial({ map: scale, bumpMap: grit(seed, 9), bumpScale: 1.2, roughness: .38, metalness: .6, envMap: lampSmears(), envMapIntensity: .5 })
  const rust = new T.MeshStandardMaterial({ color: '#4e3019', roughness: .55, metalness: .3 })
  const sump = new T.Mesh(new T.CircleGeometry(radius, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#030302' }))
  sump.position.y = .0022
  g.add(sump)
  // The seat: a flat flange with turned edges, not a ring of pipe.
  const profile = [[radius - .006, .002], [radius - .004, .0088], [radius, .0098], [radius + .013, .0092], [radius + .017, .002]].map(([x, y]) => new T.Vector2(x, y))
  // A lathe faces up only when its profile runs from the outside in.
  profile.reverse()
  const seat = new T.LatheGeometry(profile, 48)
  // Mapped flat in metres like the grate, so the rust scale does not stretch round the ring.
  const at = seat.attributes.position, flat = seat.attributes.uv
  for (let i = 0; i < at.count; i++) flat.setXY(i, at.getX(i), at.getZ(i))
  g.add(new T.Mesh(seat, iron))
  const inner = radius - .008, plate = new T.Shape()
  plate.absarc(0, 0, inner, 0, Math.PI * 2, false)
  const pitch = inner / 4.3, slot = pitch * .46
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch, far = Math.sqrt(inner * inner - (Math.abs(x) + slot / 2) ** 2) - .012
    for (const side of [-1, 1]) {
      const hole = new T.Path(), from = .007, end = slot / 2
      if (far < from + slot) continue
      hole.absarc(x, side * (from + end), end, side > 0 ? Math.PI : 0, side > 0 ? Math.PI * 2 : Math.PI, false)
      hole.absarc(x, side * (far - end), end, side > 0 ? 0 : Math.PI, side > 0 ? Math.PI : Math.PI * 2, false)
      plate.holes.push(hole)
    }
  }
  const grate = new T.Mesh(new T.ExtrudeGeometry(plate, { depth: .003, bevelEnabled: true, bevelThickness: .0009, bevelSize: .0009, bevelOffset: -.0009, bevelSegments: 1, curveSegments: 20 }).rotateX(-Math.PI / 2), iron)
  grate.position.y = .0045
  grate.rotation.y = .35
  grate.receiveShadow = true
  g.add(grate)
  for (let i = 0; i < 34; i++) {
    const a = r() * 6.3, far = radius * (i < 26 ? .96 + r() * .24 : r() * .8), s = .0012 + r() * r() * .0048
    const bit = lump(s, s * .5, s * 1.4, seed + i, i % 3 ? rust : iron)
    // Grit lies on the grate or on the collar beyond the seat.
    bit.position.set(Math.cos(a) * far, far < radius - .008 ? .0088 : far > radius + .017 ? .0052 : .0098, Math.sin(a) * far)
    g.add(bit)
  }
  // A clot of hair snagged across the slots.
  const hair = new T.MeshStandardMaterial({ color: '#0d0b09', roughness: .3 })
  for (let i = 0; i < 7; i++) {
    const points = Array.from({ length: 6 }, (_, k) => new T.Vector3(radius * .25 + (k - 2.5) * .01 + (r() - .5) * .011, .0092 + r() * .0012, -radius * .3 + (r() - .5) * .024))
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .00028, 3), hair))
  }
  return g
}

// kerb is the run of the front upstand in local X; leave a gap where something lies across the edge.
export function washFloor(wide = 1.8, long = 1.2, seed = 12, drainAt: At = [wide * .18, -long * .06], kerb: At = [-wide / 2, wide / 2]) {
  const g = new T.Group()
  const radius = .11, cut = radius + .04
  const floor: Floor = { wide, long, drain: drainAt, cut, patch: [-wide * .24, long * .06] }
  const { colour, gloss } = grime(floor, seed)
  // Fired faces are never dead flat: a fine waviness breaks each highlight.
  const ripples = canvasMap(256, 256, c => {
    const grain = random(seed + 9), img = c.createImageData(256, 256)
    for (let i = 0; i < img.data.length; i += 4) {
      const value = 128 + (grain() - .5) * 22 - grain() ** 24 * 82
      img.data.set([value, value, value, 255], i)
    }
    c.putImageData(img, 0, 0)
  })
  ripples.colorSpace = T.NoColorSpace
  ripples.repeat.set(wide * 6, long * 6)
  const glaze = new T.MeshStandardMaterial({
    map: colour, color: '#f4eee0', vertexColors: true, roughness: 1, roughnessMap: gloss,
    bumpMap: ripples, bumpScale: .26, metalness: 0, envMap: lampSmears(), envMapIntensity: .95,
    emissive: '#c8b890', emissiveMap: colour, emissiveIntensity: .008,
  })
  const mortar = new T.MeshStandardMaterial({ map: colour, vertexColors: true, roughness: .55, metalness: .08, bumpMap: grit(seed + 2, 12), bumpScale: 1.4, envMap: lampSmears(), envMapIntensity: .2 })
  const add = (geo: T.BufferGeometry, material: T.Material) => {
    const m = new T.Mesh(geo, material)
    m.receiveShadow = true
    g.add(m)
  }
  add(setts(floor, seed, kerb), glaze)
  // The bed seen in the joints, its open edges crumbled rather than ruled.
  add(cement(floor, Math.round(wide * 45), Math.round(long * 45), '#665b46', seed, (u, v) => {
    let x = (u - .5) * wide, z = (v - .5) * long
    const end = u === 0 || u === 1
    if (end) x += (fbm(z * 19, seed) - .55) * .09
    return [x, end ? .0004 : BED, z]
  }), mortar)
  // The patch where a run of setts came up and was made good with a trowel.
  const [px, pz] = floor.patch
  add(cement(floor, repairSteps, 16, '#6c6554', seed + 9, (u, v) => {
    const [dx, dz] = repairEdge(seed, u * Math.PI * 2)
    const x = px + dx * v, z = pz + dz * v
    // Left humped in the middle, scraped by the trowel and feathered out over the bed.
    const trowel = (fbm(x * 14 + z * 9, z * 46) - .5) * .0036 + (noise(x * 120, z * 120) - .5) * .0008
    return [x, v > .99 ? BED + .0002 : .0038 + trowel * (1 - v * .5), z]
  }), mortar)
  // The cement collar the gully is bedded in.
  add(cement(floor, collarSteps, 6, '#575043', seed + 4, (u, v) => {
    const a = u * Math.PI * 2, far = T.MathUtils.lerp(radius + .012, collarRadius(cut, seed, u), v)
    // Dished a little below the faces, so that the water stands in it.
    return [drainAt[0] - Math.cos(a) * far, v > .99 ? BED + .0003 : .0026 + (noise(u * 40, v * 5) - .5) * .0008, drainAt[1] + Math.sin(a) * far]
  }), mortar)
  const drain = floorDrain(radius, seed)
  drain.position.set(drainAt[0], 0, drainAt[1])
  g.add(drain)
  kerbRun(g, kerb[0], kerb[1], -long / 2 - .012, seed + 5)
  g.add(water(floor, seed))
  return g
}
