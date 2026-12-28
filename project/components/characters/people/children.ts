import * as T from 'three'

// Dimensions in the standing cast, before the room's pose and scale.
// The three boys share one rig. The girls use Mei's.
type Child = {
  portrait?: { grain: number }
  crop?: [number, number]
  swept?: boolean
  lead?: boolean
  lidLift: number
  eye: number
  restWeight: number
  height: number
  headWidth: number
  waist: number
  cheeks: number
  jaw?: number
  nose: number
  chin: number
  tone: [number, number, number]
  mole?: [number, number]
  freckles?: boolean
}

const profiles: Record<string, Child> = {
  'mei': {
    portrait: { grain: .27 }, lidLift: .035, eye: 1.206, restWeight: .54, height: 1.31, headWidth: 1, waist: 0,
    lead: true, cheeks: .003, jaw: .0022, nose: -.0008, chin: .003,
    tone: [1.15, 1.09, 1.12], freckles: true,
  },
  'family-home-reader': {
    portrait: { grain: .18 }, lidLift: .055, eye: 1.06, restWeight: .44, height: 1.15, headWidth: 1.03, waist: .12,
    crop: [.004, -.005], cheeks: .0018, jaw: .0013, nose: .0015, chin: .003,
    tone: [1.02, 1.02, 1.04], mole: [.599, .368],
  },
  'clinic-child-patient': {
    portrait: { grain: .14 }, lidLift: .025, eye: 1.06, restWeight: .24, height: 1.15, headWidth: 1.045, waist: -.055,
    crop: [.004, .003], cheeks: .0022, jaw: .0018, nose: .002, chin: .004,
    tone: [1.04, 1.07, 1.16], freckles: true,
  },
  'street-front-b5': {
    portrait: { grain: .25 }, lidLift: .045, eye: 1.06, restWeight: .36, height: 1.15, headWidth: 1.012, waist: 0,
    crop: [-.004, .001], cheeks: .0016, jaw: .0015, nose: .0004, chin: .001,
    tone: [.88, .86, .82],
  },
  'wrapping-girl': {
    portrait: { grain: .19 }, lidLift: .025, eye: 1.206, restWeight: .52, height: 1.31, headWidth: 1, waist: 0,
    swept: true, cheeks: .0018, jaw: .0016, nose: .0006, chin: .0024,
    tone: [1.04, 1.06, 1.04],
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

// Shape the crown and its fine strands together above the hairline.
function crown(x: number, y: number, crop: [number, number]) {
  const top = smooth(y, 1.108, 1.15)
  return top * (crop[0] + crop[1] * Math.sin(x * 29))
}

// Shape the shirt and waistband together in the rest pose. Keeping the
// skeleton at its original size preserves reach, foot placement and grip.
export function childBuild(head: T.Mesh, profile: Child) {
  if (head instanceof T.SkinnedMesh && head.name === 'boyHead') {
    const skull = head.skeleton.bones.find((bone: T.Bone) => bone.name === 'head')
    if (skull) skull.scale.x *= profile.headWidth
  }
  const tone = new T.Color(...profile.tone)
  for (const mesh of head.parent!.children) {
    if (mesh instanceof T.Mesh && ((profile.swept && mesh.name === 'meiFringe') ||
        (profile.crop && mesh.name === 'boyStrands'))) {
      mesh.geometry = mesh.geometry.clone()
      const p = mesh.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i)
        if (profile.crop) p.setY(i, y + crown(x, y, profile.crop))
        else {
          const tip = 1 - smooth(y, 1.229, 1.275)
          p.setX(i, x + .009 * tip)
          p.setY(i, y + .016 * tip * smooth(x, -.038, .037))
        }
      }
    }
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
  const { eye, restWeight } = profile
  for (let i = 0; i < points.length; i += 3) {
    const index = i / 3
    // Protect the fitted contact between the upper lid and the eyeball.
    const lid = profile.lead ? (1 - smooth(Math.abs(rest.getY(index) - eye), .008, .021))
      * (1 - smooth(Math.abs(Math.abs(rest.getX(index)) - .021), .012, .024)) : 0
    const keep = T.MathUtils.lerp(restWeight, .9, lid)
    points[i] = T.MathUtils.lerp(points[i], rest.getX(index), keep)
    points[i + 1] = T.MathUtils.lerp(points[i + 1], rest.getY(index), keep)
    points[i + 2] = T.MathUtils.lerp(points[i + 2], rest.getZ(index), keep)
    const x = points[i], y = points[i + 1] - eye, z = points[i + 2]
    const r = Math.abs(x), front = 1 - smooth(z, -.008, .035)
    const cheek = front * smooth(r, .009, .029) * (1 - smooth(r, .041, .056)) * (1 - smooth(Math.abs(y + .03), .01, .033))
    const nose = (1 - smooth(r, .004, .018)) * (1 - smooth(Math.abs(y + .025), .004, .02))
    // Fill the lower face separately so wider cheeks do not leave a pointed chin.
    const jaw = front * smooth(r, .008, .028) * (1 - smooth(r, .04, .054))
      * (1 - smooth(Math.abs(y + .049), .005, .024))
    points[i] += Math.sign(x) * (profile.cheeks * cheek + (profile.jaw ?? 0) * jaw)
    points[i + 1] += profile.chin * front * smooth(y, -.125, -.078) * (1 - smooth(y, -.044, -.008))
    if (profile.crop) points[i + 1] += crown(x, points[i + 1], profile.crop)
    points[i + 2] += profile.nose * nose * front - profile.cheeks * .55 * cheek
    if (profile.lead) {
      // Taper the tip without narrowing the nostrils or lifting the lip.
      const tip = front * (1 - smooth(r, .001, .011)) * (1 - smooth(Math.abs(y + .027), .001, .01))
      points[i] -= x * .095 * tip
      points[i + 2] -= .0015 * tip
      // Neutral lip corners at rest. The smile target still lifts them.
      const corner = smooth(r, .005, .015) * (1 - smooth(r, .019, .029))
      points[i + 1] -= .0016 * corner * front * (1 - smooth(Math.abs(y + .052), .002, .013))
      // Lengthen the tied hair below its band, clear of the nape.
      const tail = smooth(z, .119, .143) * (1 - smooth(y, -.16, -.03))
      points[i + 1] -= .052 * tail
      points[i + 2] += .021 * tail
    }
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

// Paint once on the child's own atlas. UV coordinates follow the moving skin.
export function childMarks(map: T.Texture, profile: Child) {
  const canvas = map.image instanceof HTMLCanvasElement ? map.image : document.createElement('canvas')
  if (canvas !== map.image) canvas.width = canvas.height = map.image.width
  const ctx = canvas.getContext('2d')!
  if (canvas !== map.image) ctx.drawImage(map.image as CanvasImageSource, 0, 0)
  ctx.save()
  ctx.scale(canvas.width, canvas.height)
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
