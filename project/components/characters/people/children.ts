import * as T from 'three'
import type { PortraitFit } from './fit-surface'
import { shortHair, type Cut } from './short-hair'
import { smileTargets } from './smile'
import { canvasShoes } from './canvas-shoes'
import { crewNeck } from './crew-neck'
import { jersey } from './jersey'

// Dimensions in the standing cast, before the room's pose and scale.
// The three boys share one rig. The girls use Mei's.
type Child = {
  cut?: Cut
  binding?: string
  trainers?: boolean
  height: number
  headWidth: number
  waist: number
  tone: [number, number, number]
  fill?: number
  mole?: [number, number]
  freckles?: boolean
  portrait: PortraitFit
  firstBlink: number
}

const profiles: Record<string, Child> = {
  'mei': {
    firstBlink: 3.25,
    portrait: {
      grain: .196, warmth: 1.17, closure: .876, iris: [.891, .786, .93463],
      lid: { lower: [24.63, 1200.39, .92, 2.65], upper: [6.96, 1.12, 3.8, 2.55] },
    },
    height: 1.31, headWidth: 1, waist: 0,
    tone: [.847, .95, 1.016],
  },
  'family-home-reader': {
    firstBlink: 1.74,
    portrait: {
      grain: .18, warmth: .88, closure: 1.207, iris: [.933, .906, .93344],
      krea: { filter: .14, brow: [153, 9, 1, .66] },
      lid: { lower: [23.88, 1054.78, .51, 3.79], upper: [7.28, .38, 4.92, .85] },
    },
    height: 1.15, headWidth: 1.03, waist: .12,
    cut: 'part',
    tone: [1.016, 1.255, 1.347], mole: [.599, .368],
  },
  'clinic-child-patient': {
    firstBlink: 2.38,
    portrait: {
      grain: .17, warmth: .74, closure: 1.19, tuck: .00051, iris: [.915, .891, .9335],
      krea: { filter: .14, brow: [154, 7, 2, .58] },
      lid: { lower: [24, 1054.67, .33, 3.95], upper: [7.18, .09, 4.61, 1.25] },
    },
    height: 1.15, headWidth: 1.045, waist: -.055,
    cut: 'fringe',
    tone: [1.137, 1.351, 1.389], freckles: true,
  },
  'street-front-b5': {
    firstBlink: 3.91,
    portrait: {
      grain: .158, warmth: .96, closure: 1.265, iris: [.914, .879, .93266, .00029],
      lid: { lower: [23.8, 1054.45, .49, 3.84], upper: [7.8, .17, 3.98, .92] },
    },
    height: 1.15, headWidth: 1.041, waist: .042,
    cut: 'crop', binding: '#344978', trainers: true,
    tone: [1.131, 1.215, 1.26], fill: .104,
  },
  'wrapping-girl': {
    firstBlink: 2.97,
    portrait: {
      grain: .195, warmth: 1.05, closure: .948, tuck: .00038, iris: [.943, .871, .93225, .0003],
      lid: { lower: [23.25, 1200.22, .51, 3.07], upper: [8.43, .31, 4.6, 1.46] },
    },
    height: 1.31, headWidth: 1, waist: 0,
    tone: [1.128, 1.101, 1.138], fill: .118,
  },
  'tobacco-child': {
    firstBlink: 2.61,
    portrait: {
      grain: .177, warmth: .96, closure: .948, tuck: .00038, iris: [.915, .847, .93235, .0003],
      lid: { lower: [23.25, 1200.22, .51, 3.07], upper: [8.43, .31, 4.6, 1.46] },
    },
    height: 1.31, headWidth: 1, waist: .065,
    tone: [.931, 1.051, 1.221], fill: .054, mole: [.435, .395], freckles: true,
  },
}

export function childProfile(id: string) {
  return Object.hasOwn(profiles, id) ? profiles[id] : undefined
}

const smooth = T.MathUtils.smoothstep

// Shape the shirt and waistband together in the rest pose. Keeping the
// skeleton at its original size preserves reach, foot placement and grip.
export function childBuild(head: T.Mesh, profile: Child) {
  if (head instanceof T.SkinnedMesh && profile.cut) {
    const skull = head.skeleton.bones.find((bone: T.Bone) => bone.name === 'head')
    if (skull) {
      skull.scale.x *= profile.headWidth
      shortHair(head, skull, profile.cut)
    }
    if (head.name === 'boyHead') smileTargets(head)
  }
  const tone = new T.Color(...profile.tone)
  for (const mesh of head.parent!.children) {
    if (!(mesh instanceof T.SkinnedMesh)) continue
    if (mesh === head) {
      if (profile.portrait.krea) mesh.material.emissive.multiplyScalar(.42)
      mesh.material.color.multiply(tone)
      // The seated child shares the player's rig but stays under the shop's overhead light.
      if (profile.fill) {
        mesh.material.emissiveMap = mesh.material.map
        mesh.material.emissive.copy(mesh.material.color).multiplyScalar(profile.fill)
      }
      mesh.material.normalScale.setScalar(.14)
      mesh.material.specularIntensity = .48
    }
    if (mesh.name === 'boyTop' && mesh.material.map) {
      mesh.material.map = jersey(mesh.material.map)
      if (mesh.material.emissiveMap) mesh.material.emissiveMap = mesh.material.map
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
  if (profile.binding || profile.trainers) {
    const shirt = head.parent!.getObjectByName('boyTop') as T.SkinnedMesh
    if (!profile.waist) shirt.geometry = shirt.geometry.clone()
    if (profile.binding) crewNeck(shirt, profile.binding)
    if (profile.trainers) canvasShoes(shirt)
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
  if (profile.mole) spot(...profile.mole, .0036, .88)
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
