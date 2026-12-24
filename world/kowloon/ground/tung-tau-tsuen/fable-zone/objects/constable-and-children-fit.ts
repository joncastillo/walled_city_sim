import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'
import { sheet } from './canvas-lorry-kit'

// Tailoring for the shared figures: measure a figure as it stands unposed, so that a cap, a belt, pockets and
// badges can be made to fit it and pinned to its bones; and cut long sleeves short. The figures are not edited:
// each alteration is made in this figure's own copy of a mesh.
type Part = 'Top' | 'Bottom' | 'Head' | 'Strands'
type Side = 'L' | 'R'
// The tone the shared work clothes give bare arms.
const SKIN = 'vec3(.52,.275,.153)'
export type Box = { x0: number, x1: number, z0: number, z1: number }

// Measure a figure standing with every bone at rest (arms hanging). Call it with the figure in the scene and
// before posing. All lengths are in the figure's own space: feet at the origin, facing -z, x to its right.
export function fit(body: Person) {
  const cloud = {} as Record<Part, Float32Array>, { model, bones } = body
  model.updateMatrixWorld(true)
  model.traverse(o => {
    const mesh = o as T.SkinnedMesh, part = mesh.isSkinnedMesh && mesh.name.match(/(Top|Bottom|Head|Strands)$/)?.[1] as Part | undefined
    if (!part) return
    const n = mesh.geometry.attributes.position.count, at = new Float32Array(n * 3), p = new T.Vector3()
    for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, p); model.worldToLocal(mesh.localToWorld(p)); at.set([p.x, p.y, p.z], i * 3) }
    cloud[part] = at
  })
  const each = (parts: Part[], see: (x: number, y: number, z: number) => void) => { for (const part of parts) { const a = cloud[part]; if (a) for (let i = 0; i < a.length; i += 3) see(a[i], a[i + 1], a[i + 2]) } }
  const rest = (bone: keyof Person['bones']) => model.worldToLocal(bones[bone].getWorldPosition(new T.Vector3()))
  const fitted = {
    rest,
    // The height of the crown of the head, hair and all.
    crown: () => { let y = 0; each(['Head', 'Strands'], (_x, py) => { y = Math.max(y, py) }); return y },
    // The furthest forward (most -z) the surface comes near a point seen from in front.
    front(parts: Part[], x: number, y: number, r = .022) { let z = Infinity; each(parts, (px, py, pz) => { if ((px - x) ** 2 + (py - y) ** 2 < r * r) z = Math.min(z, pz) }); return z },
    // The highest the surface rises near a point seen from above.
    over(parts: Part[], x: number, z: number, r = .022) { let y = -Infinity; each(parts, (px, py, pz) => { if ((px - x) ** 2 + (pz - z) ** 2 < r * r) y = Math.max(y, py) }); return y },
    // The extent of a slice of the body at a height, no wider than reach from the middle (to leave out the arms).
    girth(parts: Part[], y: number, band = .015, reach = 1): Box {
      const b = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }
      each(parts, (px, py, pz) => { if (Math.abs(py - y) > band || Math.abs(px) > reach) return; b.x0 = Math.min(b.x0, px); b.x1 = Math.max(b.x1, px); b.z0 = Math.min(b.z0, pz); b.z1 = Math.max(b.z1, pz) })
      return b
    },
    // Fix a thing built in the figure's own space to a bone, so that it follows the pose.
    pin(bone: keyof Person['bones'], thing: T.Object3D) { thing.position.sub(rest(bone)); bones[bone].add(thing); return thing },
    // A patch lying on the front of the body: w by h metres about (x, y), lift proud of the cloth. Its picture
    // reads the right way round from in front.
    onFront(parts: Part[], x: number, y: number, w: number, h: number, lift = .003, n = 5) {
      return sheet(n, n, (i, j) => {
        const px = x + (j / (n - 1) - .5) * w, py = y + (.5 - i / (n - 1)) * h
        return [[px, py, fitted.front(parts, px, py) - lift], [1 - j / (n - 1), 1 - i / (n - 1)], null]
      })
    },
    // A strap lying over the top of the body from a to b (x, z), wide metres across.
    onTop(parts: Part[], a: [number, number], b: [number, number], wide: number, lift = .003, n = 7) {
      const along = new T.Vector2(b[0] - a[0], b[1] - a[1]), across = new T.Vector2(-along.y, along.x).normalize()
      return sheet(n, 3, (i, j) => {
        const t = i / (n - 1), px = a[0] + along.x * t + across.x * (j - 1) * wide / 2, pz = a[1] + along.y * t + across.y * (j - 1) * wide / 2
        return [[px, fitted.over(parts, px, pz, .03) + lift, pz], [t, 1 - j / 2], null]
      })
    },
  }
  return fitted
}
export type Fit = ReturnType<typeof fit>

// An ellipse round a slice of the body: a point on it at angle a (0 in front, a quarter turn at the figure's
// right) grown by out metres, and the outward direction there as a turn about y.
export function round(box: Box, a: number, out = 0): { at: [number, number], turn: number } {
  const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2, rx = (box.x1 - box.x0) / 2 + out, rz = (box.z1 - box.z0) / 2 + out
  return { at: [cx + Math.sin(a) * rx, cz - Math.cos(a) * rz], turn: Math.atan2(Math.sin(a) / rx, -Math.cos(a) / rz) }
}

// A band round a slice of the body from height y0 to y1, standing out metres proud of it, with a little
// thickness top and bottom. Picture: u round (repeat times), v up.
export function bandRound(box: Box, y0: number, y1: number, out: number, repeat = 6, thick = .004, cols = 40) {
  const profile: [number, number][] = [[out - thick, y0], [out, y0], [out, y1], [out - thick, y1]]
  return sheet(profile.length, cols + 1, (i, j) => {
    const p = round(box, Math.PI + j / cols * Math.PI * 2, profile[i][0])
    return [[p.at[0], profile[i][1], p.at[1]], [j / cols * repeat, [0, .08, .92, 1][i]], null]
  })
}

// Cut long sleeves short: from cut of the way down the upper arm the cloth is drawn in to the arm and painted as
// skin (the tone the shared work clothes use for bare arms), and a hem is put round each arm: hem gives its
// finish and the corners of its picture. The sleeve is measured where it is cut, because a figure's arm does not
// always lie on the line of its bones.
export function shortSleeves(body: Person, hem: { finish: T.Material, cell: number[] }, cut = .58) {
  const skin = SKIN
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position, index = geometry.attributes.skinIndex, weight = geometry.attributes.skinWeight
    const names = mesh.skeleton.bones.map(bone => bone.name), inverse = (name: string) => mesh.skeleton.boneInverses[names.indexOf(name)]
    const rest = (name: string) => new T.Vector3().setFromMatrixPosition(inverse(name).clone().invert())
    const bare = new Float32Array(at.count), p = new T.Vector3(), on = new T.Vector3(), [u0, v0, u1, v1] = hem.cell
    for (const side of ['L', 'R'] as Side[]) {
      const shoulder = rest('arm' + side), elbow = rest('elbow' + side), hand = rest('hand' + side)
      const upper = elbow.clone().sub(shoulder), fore = hand.clone().sub(elbow), upperLong = upper.length(), foreLong = fore.length()
      upper.normalize(); fore.normalize()
      // This arm's points, and the middle and size of the sleeve just above the cut.
      const arm: number[] = [], band: T.Vector3[] = [], middle = new T.Vector3()
      for (let i = 0; i < at.count; i++) {
        let held = 0
        for (let k = 0; k < 4; k++) { const name = names[index.getComponent(i, k)]; if (name?.endsWith(side) && /^(arm|elbow|hand|grip|tips|ends|thumb)/.test(name)) held += weight.getComponent(i, k) }
        if (held < .5) continue
        p.fromBufferAttribute(at, i)
        const along = p.clone().sub(shoulder).dot(upper)
        if (along >= cut * upperLong) arm.push(i)
        else if (along > (cut - .14) * upperLong) { const off = p.clone().sub(on.copy(shoulder).addScaledVector(upper, along)); band.push(off); middle.add(off) }
      }
      if (!band.length) continue
      middle.divideScalar(band.length)
      const sleeve = band.reduce((sum, off) => sum + off.distanceTo(middle), 0) / band.length
      for (const i of arm) {
        p.fromBufferAttribute(at, i)
        bare[i] = 1
        const along = p.clone().sub(shoulder).dot(upper), down = p.clone().sub(elbow).dot(fore)
        if (down > 0) on.copy(elbow).addScaledVector(fore, Math.min(down, foreLong)); else on.copy(shoulder).addScaledVector(upper, along)
        on.add(middle)
        // A bare arm: the upper arm a little slimmer than its sleeve, the forearm tapering to the wrist.
        const r = p.distanceTo(on), most = sleeve * (down > 0 ? T.MathUtils.lerp(.88, .62, T.MathUtils.smoothstep(down / foreLong, 0, .9)) : .9)
          // The shirt's cuff ends in a thick lip: it is drawn in under the wrist of the hand, where it cannot show.
          * (1 - .4 * T.MathUtils.smoothstep(down / foreLong, .84, .94))
        if (r > most) { p.sub(on).multiplyScalar(most / r).add(on); at.setXYZ(i, p.x, p.y, p.z) }
      }
      // The hem: a turned edge standing a little off the arm, built round the sleeve's middle in the arm
      // bone's own space, where the arm hangs down -y.
      const centre = shoulder.clone().addScaledVector(upper, cut * upperLong).add(middle).applyMatrix4(inverse('arm' + side))
      const edge = sheet(4, 19, (i, j) => {
        const a = j / 18 * Math.PI * 2, r = sleeve * [1.0, 1.08, 1.08, .93][i]
        return [[centre.x + Math.cos(a) * r, centre.y + [.4, .06, -.06, -.02][i] * sleeve, centre.z + Math.sin(a) * r], [u0 + (u1 - u0) * j / 18, v0 + (v1 - v0) * i / 3], null]
      })
      const ring = new T.Mesh(edge, hem.finish)
      ring.name = 'sleeve-hem'
      body.bones[`arm${side}`].add(ring)
    }
    geometry.setAttribute('bareArm', new T.BufferAttribute(bare, 1))
    geometry.computeVertexNormals()
    const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-short-sleeves'
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.vertexShader = 'attribute float bareArm; varying float vBareArm;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBareArm = bareArm;')
      shader.fragmentShader = 'varying float vBareArm;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif (vBareArm > .5) diffuseColor.rgb = ${skin} * (.94 + .13 * diffuseColor.g);`)
    }
  })
}

// The hands' own picture has a dark band at the wrist: the shadow of a cuff that is no longer there once the
// sleeves are cut short. It is blended away into the bare arm's tone, fading out over the heel of the hand.
export function bareWrists(body: Person) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Limbs')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position
    const names = mesh.skeleton.bones.map(bone => bone.name), inverse = (name: string) => mesh.skeleton.boneInverses[names.indexOf(name)]
    const rest = (name: string) => new T.Vector3().setFromMatrixPosition(inverse(name).clone().invert())
    const wrist = new Float32Array(at.count), p = new T.Vector3()
    for (const side of ['L', 'R'] as Side[]) {
      const hand = rest('hand' + side), fore = hand.clone().sub(rest('elbow' + side)), long = fore.length()
      fore.normalize()
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).sub(hand)
        const along = p.dot(fore), off = p.addScaledVector(fore, -along).length()
        if (along > -.5 * long && along < .2 * long && off < .3 * long) wrist[i] = Math.max(wrist[i], 1 - T.MathUtils.smoothstep(along / long, .03, .17))
      }
    }
    geometry.setAttribute('bareWrist', new T.BufferAttribute(wrist, 1))
    const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-bare-wrists'
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.vertexShader = 'attribute float bareWrist; varying float vBareWrist;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBareWrist = bareWrist;')
      shader.fragmentShader = 'varying float vBareWrist;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, ${SKIN} * (.94 + .13 * diffuseColor.g), vBareWrist);`)
    }
  })
}

// A shirt collar lying open on the shoulders: a low stand round the neck and a leaf folded down from it, with
// longer points in front. Built in the figure's own space for pinning to the torso.
export function collar(f: Fit, size = 1) {
  const neck = f.rest('neck'), ring = f.girth(['Head'], neck.y + .014 * size, .012 * size)
  const cx = (ring.x0 + ring.x1) / 2, cz = (ring.z0 + ring.z1) / 2, rx = (ring.x1 - ring.x0) / 2, rz = (ring.z1 - ring.z0) / 2, cols = 32
  return sheet(3, cols + 1, (i, j) => {
    // The collar is open in front (a = 0) and its points are longest there.
    const a = .16 + j / cols * (Math.PI * 2 - .32), frontness = Math.max(0, Math.cos(a)) ** 2
    const out = [.006, .014, .014 + .026 + .034 * frontness][i] * size, x = cx + Math.sin(a) * (rx + out), z = cz - Math.cos(a) * (rz + out)
    const fold = neck.y + (.012 - .014 * frontness) * size, lie = f.over(['Top'], x, z, .02 * size) + .004 * size
    const y = i === 0 ? fold - .006 * size : i === 1 ? fold : Math.min(fold - .008 * size, Number.isFinite(lie) ? Math.max(lie, fold - .07 * size) : fold - .05 * size)
    return [[x, y, z], [j / cols, i / 2], null]
  })
}

// Tuck a shirt in at the waist: every point of it below the given height is drawn up and in under the belt.
export function tuckIn(body: Person, waist: number) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position
    // Arms in the unposed mesh are held out level, well above the waist; the shoes, which some figures keep
    // with the shirt, are well below it. Only the shirt's tail is caught.
    for (let i = 0; i < at.count; i++) if (at.getY(i) < waist && at.getY(i) > waist * .7) at.setXYZ(i, at.getX(i) * .93, waist - (waist - at.getY(i)) * .04, at.getZ(i) * .93)
  })
}
