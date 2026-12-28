import * as T from 'three'

// Dimensions in the standing cast, before the room's pose and scale.
// The reader and patient share the boy rig. The shop child uses Mei's.
type Child = {
  fringeTrim?: number
  lidLift: number
  eye: number
  restWeight: number
  height: number
  headWidth: number
  waist: number
  cheeks: number
  nose: number
  chin: number
  tone: [number, number, number]
  mole?: [number, number]
  freckles?: boolean
}

const profiles: Record<string, Child> = {
  'family-home-reader': {
    lidLift: .15, fringeTrim: .024, eye: 1.06, restWeight: .37, height: 1.15, headWidth: 1.065, waist: .12,
    cheeks: .001, nose: .001, chin: .004,
    tone: [.84, .88, .92], mole: [.596, .349],
  },
  'clinic-child-patient': {
    lidLift: .17, fringeTrim: .018, eye: 1.06, restWeight: .16, height: 1.15, headWidth: 1.105, waist: -.055,
    cheeks: .0013, nose: .001, chin: .005,
    tone: [1.01, 1.04, 1.12], freckles: true,
  },
  'street-front-b5': {
    lidLift: .1, fringeTrim: .004, eye: 1.06, restWeight: .22, height: 1.15, headWidth: 1.035, waist: 0,
    cheeks: .0008, nose: 0, chin: .002,
    tone: [.91, .98, 1.07],
  },
  'wrapping-girl': {
    lidLift: .09, eye: 1.466, restWeight: .17, height: 1.574, headWidth: 1, waist: 0,
    cheeks: .001, nose: .001, chin: .006,
    tone: [1.06, 1.08, 1.13],
  },
  'tobacco-child': {
    lidLift: .04, eye: 1.206, restWeight: .68, height: 1.31, headWidth: 1, waist: .065,
    cheeks: .0007, nose: .001, chin: .003,
    tone: [.94, 1, 1.1], mole: [.435, .395],
  },
}

export function childProfile(id: string) {
  return Object.hasOwn(profiles, id) ? profiles[id] : undefined
}

const smooth = T.MathUtils.smoothstep

// Shape the shirt and waistband together in the rest pose. Keeping the
// skeleton at its original size preserves reach, foot placement and grip.
export function childBuild(head: T.Mesh, profile: Child) {
  if (head instanceof T.SkinnedMesh && head.name === 'boyHead') {
    const skull = head.skeleton.bones.find((bone: T.Bone) => bone.name === 'head')
    if (skull) skull.scale.x *= profile.headWidth
  }
  const tone = new T.Color(...profile.tone)
  for (const mesh of head.parent!.children) {
    if (!(mesh instanceof T.SkinnedMesh)) continue
    if (mesh === head) {
      mesh.material.color.multiply(tone)
      mesh.material.normalScale.setScalar(.4)
    }
    if (mesh.name.endsWith('Limbs')) {
      if (mesh.name === 'boyLimbs') mesh.material.color.set('#b6ada1')
      mesh.material.color.multiply(tone)
      mesh.material.emissive.multiplyScalar(.25)
    }
    if (!profile.waist || !/(Top|Bottom|Limbs)$/.test(mesh.name)) continue
    const geometry = mesh.geometry.clone()
    const pos = geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i) / profile.height, z = pos.getZ(i)
      const trunk = smooth(y, .36, .51) * (1 - smooth(y, .59, .76))
      const amount = profile.waist * trunk * (1 - smooth(Math.abs(x), .12, .19))
      pos.setX(i, x * (1 + amount))
      pos.setZ(i, z * (1 + amount * 1.2))
    }
    mesh.geometry = geometry
  }
}

// Apply the same field to skin, eyes and teeth. The animation's relative
// shape keys still act on each child's own rest pose.
export function childFace(points: Float32Array, rest: T.BufferAttribute | T.InterleavedBufferAttribute, profile: Child) {
  const { eye, restWeight: keep } = profile
  for (let i = 0; i < points.length; i += 3) {
    const index = i / 3
    points[i] = T.MathUtils.lerp(points[i], rest.getX(index), keep)
    points[i + 1] = T.MathUtils.lerp(points[i + 1], rest.getY(index), keep)
    points[i + 2] = T.MathUtils.lerp(points[i + 2], rest.getZ(index), keep)
    const x = points[i], y = points[i + 1] - eye, z = points[i + 2]
    const r = Math.abs(x), front = 1 - smooth(z, -.008, .035)
    const cheek = front * smooth(r, .009, .029) * (1 - smooth(r, .041, .056)) * (1 - smooth(Math.abs(y + .03), .01, .033))
    const nose = (1 - smooth(r, .004, .018)) * (1 - smooth(Math.abs(y + .025), .004, .02))
    points[i] += Math.sign(x) * profile.cheeks * cheek
    points[i + 1] += profile.chin * front * smooth(y, -.125, -.078) * (1 - smooth(y, -.044, -.008))
    points[i + 2] += profile.nose * nose * front - profile.cheeks * .55 * cheek
  }
}

// Open the resting lids slightly on the portrait mesh. Expand the
// relative blink by the same distance so the closed pose stays put.
export function liftLids(geometry: T.BufferGeometry, blink: number, profile: Child) {
  const delta = geometry.morphAttributes.position?.[blink]
  if (!delta || !geometry.morphTargetsRelative) return
  const rest = geometry.attributes.position
  for (let i = 0; i < rest.count; i++) {
    const lift = delta.getY(i) * profile.lidLift
    rest.setY(i, rest.getY(i) - lift)
    delta.setY(i, delta.getY(i) + lift)
  }
}

// The short cut has a hard painted edge on the forehead. Follow that
// edge with tapered locks, carrying the sideburns down to the ear.
function shortHair(ctx: CanvasRenderingContext2D, trim: number) {
  const n = ctx.canvas.width
  const band = ctx.getImageData(0, 0, n, Math.ceil(n * .34))
  const pixels = band.data
  // Shorten the fringe without moving the brows or stretching the temples.
  for (let x = Math.floor(.32 * n); x < .68 * n; x++) {
    const amount = trim * (1 - smooth(Math.abs(x / n - .5), .095, .18))
    for (let y = Math.floor(.12 * n); y < .25 * n; y++) {
      const shift = Math.round(n * amount * (1 - smooth(y / n, .192, .25)))
      const at = 4 * (y * n + x), from = at + 4 * n * shift
      pixels.copyWithin(at, from, from + 4)
    }
  }
  ctx.putImageData(band, 0, 0)
  let seed = 307
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let j = 0; j < 900; j++) {
    const u = .274 + .452 * random()
    const column = Math.floor(n * u)
    let row = Math.floor(n * .15)
    while (row < n * .31 && pixels[4 * (row * n + column)] < 96) row++
    const temple = smooth(Math.abs(u - .5), .165, .212)
    const root = row / n
    const tip = root + (.005 + .014 * random()) * (1 - temple) + temple * (.33 - root + .012 * random())
    const lean = .009 * Math.sin(u * 34) + .006 * (random() - .5)
    ctx.fillStyle = random() < .17 ? 'rgba(61,42,34,.37)' : 'rgba(20,15,14,.68)'
    ctx.beginPath()
    ctx.moveTo(u - .002, root - .035)
    ctx.quadraticCurveTo(u + lean, root, u + lean, tip)
    ctx.quadraticCurveTo(u + lean + .002, root, u + .002, root - .035)
    ctx.fill()
  }
}

// Paint once on the child's own atlas. UV coordinates follow the moving skin.
export function childMarks(map: T.Texture, profile: Child) {
  const canvas = map.image instanceof HTMLCanvasElement ? map.image : document.createElement('canvas')
  if (canvas !== map.image) canvas.width = canvas.height = map.image.width
  const ctx = canvas.getContext('2d')!
  if (canvas !== map.image) ctx.drawImage(map.image as CanvasImageSource, 0, 0)
  ctx.save()
  ctx.scale(canvas.width, canvas.height)
  if (profile.fringeTrim !== undefined) shortHair(ctx, profile.fringeTrim)
  function spot(x: number, y: number, radius: number, alpha: number) {
    const ink = ctx.createRadialGradient(x, y, 0, x, y, radius)
    ink.addColorStop(0, 'rgba(65,31,20,' + alpha + ')')
    ink.addColorStop(.55, 'rgba(86,44,22,' + alpha * .85 + ')')
    ink.addColorStop(1, 'rgba(105,56,28,0)')
    ctx.fillStyle = ink
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
  if (profile.mole) spot(...profile.mole, .005, .88)
  if (profile.freckles) {
    let seed = 328
    const next = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 54; i++) {
      const x = next() * .22 - .11
      spot(.5 + x, .312 + .035 * next() + Math.abs(x) * .14, .0015 + .002 * next(), .08 + next() * .13)
    }
  }
  ctx.restore()
  map.image = canvas
}
