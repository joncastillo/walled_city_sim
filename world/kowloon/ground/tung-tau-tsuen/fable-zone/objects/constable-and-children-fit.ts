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
    front(parts: Part[], x: number, y: number, r = .022): number {
      let z = Infinity
      each(parts, (px, py, pz) => { if ((px - x) ** 2 + (py - y) ** 2 < r * r) z = Math.min(z, pz) })
      // Where the mesh is coarse no point may lie that near: look wider rather than answer with nothing.
      return Number.isFinite(z) || r > .1 ? z : fitted.front(parts, x, y, r * 1.6)
    },
    // The front surface near a point as the cloth lies, evened out: the mean of the points that face forward
    // there, nearer ones counting more. A patch laid on these depths does not take the dents that the single
    // furthest point gives.
    lie(parts: Part[], x: number, y: number, r = .03): number {
      const first = fitted.front(parts, x, y, r)
      let sum = 0, all = 0
      each(parts, (px, py, pz) => { const d = ((px - x) ** 2 + (py - y) ** 2) / (r * r); if (d < 1 && pz < first + .03) { sum += pz * (1 - d); all += 1 - d } })
      return all ? sum / all : first
    },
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
    // A raised patch on the front of the body with an edge of its own: like onFront, but the patch stands lift
    // proud and a wall runs back from its rim to the cloth, so it reads as a sewn-on thickness. crop is the part
    // of the picture used [u0, v0, u1, v1]; shape gives, for each place across (0 to 1), how far down the patch
    // reaches as a part of h (a pointed flap).
    slabOnFront(parts: Part[], x: number, y: number, w: number, h: number, lift = .004, n = 7, crop = [0, 0, 1, 1], shape: (u: number) => number = () => 1) {
      const last = n - 1, clamp = (k: number) => Math.min(last, Math.max(0, k - 1))
      return sheet(n + 2, n + 2, (i, j) => {
        const ci = clamp(i), cj = clamp(j), u = cj / last, v = ci / last * shape(u), rim = i === 0 || j === 0 || i === n + 1 || j === n + 1
        const px = x + (u - .5) * w, py = y + h / 2 - v * h
        return [[px, py, fitted.lie(parts, px, py) - (rim ? -.001 : lift)], [crop[2] - u * (crop[2] - crop[0]), crop[3] - v * (crop[3] - crop[1])], null]
      })
    },
    // A shoulder strap: a stiff tongue of doubled cloth lying on the shoulder from a (the sleeve seam) to b (by
    // the collar), wide metres across and thick metres deep, its collar end cut to a blunt point. The shoulder's
    // slope is measured over the outer half only, because by the neck the shirt's own collar stands in the way.
    // Returns the strap and where a point along it lies (t from 0 to 1), for a button or a chain.
    strap(parts: Part[], a: [number, number], b: [number, number], wide: number, thick = .004, n = 9) {
      const along = new T.Vector2(b[0] - a[0], b[1] - a[1]), across = new T.Vector2(-along.y, along.x).normalize()
      const h0 = fitted.over(parts, a[0], a[1], .028), mx = a[0] + along.x * .45, mz = a[1] + along.y * .45, h1 = fitted.over(parts, mx, mz, .028)
      const base = Number.isFinite(h0) ? h0 : h1, rise = Number.isFinite(h0) && Number.isFinite(h1) ? (h1 - h0) / .45 : 0
      const top = (t: number) => base + rise * t + .003 * Math.sin(t * Math.PI) + thick
      const edge = [-1, -1, -.5, 0, .5, 1, 1], sink = [1, 0, 0, 0, 0, 0, 1]
      const geometry = sheet(n, edge.length, (i, j) => {
        const t = i / (n - 1), taper = t > .82 ? 1 - .55 * (t - .82) / .18 : 1, off = edge[j] * wide / 2 * taper
        const y = top(t) - sink[j] * (thick + .003) + .0012 * (1 - edge[j] ** 2) - (i === 0 || i === n - 1 ? .0015 : 0)
        return [[a[0] + along.x * t + across.x * off, y, a[1] + along.y * t + across.y * off], [t, .5 - edge[j] * .5], null]
      })
      return { geometry, at: (t: number) => new T.Vector3(a[0] + along.x * t, top(t), a[1] + along.y * t) }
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
    const bare = new Float32Array(at.count).fill(-1), p = new T.Vector3(), on = new T.Vector3(), [u0, v0, u1, v1] = hem.cell
    for (const side of ['L', 'R'] as Side[]) {
      const shoulder = rest('arm' + side), elbow = rest('elbow' + side), hand = rest('hand' + side)
      const upper = elbow.clone().sub(shoulder), fore = hand.clone().sub(elbow), upperLong = upper.length(), foreLong = fore.length()
      upper.normalize(); fore.normalize()
      // This arm's points, and the middle and size of the sleeve just above the cut.
      const arm: number[] = [], band: T.Vector3[] = [], back: number[] = [], near: number[] = [], middle = new T.Vector3()
      for (let i = 0; i < at.count; i++) {
        let held = 0
        for (let k = 0; k < 4; k++) { const name = names[index.getComponent(i, k)]; if (name?.endsWith(side) && /^(arm|elbow|hand|grip|tips|ends|thumb)/.test(name)) held += weight.getComponent(i, k) }
        if (held < .5) continue
        p.fromBufferAttribute(at, i)
        const along = p.clone().sub(shoulder).dot(upper)
        if (along >= cut * upperLong) arm.push(i)
        else if (along > (cut - .14) * upperLong) { bare[i] = (along - cut * upperLong) / upperLong; const off = p.clone().sub(on.copy(shoulder).addScaledVector(upper, along)); band.push(off); back.push(cut * upperLong - along); middle.add(off); near.push(i) }
      }
      if (!band.length) continue
      middle.divideScalar(band.length)
      const sleeve = band.reduce((sum, off) => sum + off.distanceTo(middle), 0) / band.length
      for (const i of arm) {
        p.fromBufferAttribute(at, i)
        const along = p.clone().sub(shoulder).dot(upper), down = p.clone().sub(elbow).dot(fore)
        if (down > 0) on.copy(elbow).addScaledVector(fore, Math.min(down, foreLong)); else on.copy(shoulder).addScaledVector(upper, along)
        // The sleeve's middle lies a little off the line of the bones at the cut; by the wrist the arm must
        // meet the hand, which is on the bone, or its end shows beside the hand.
        on.addScaledVector(middle, down > 0 ? 1 - T.MathUtils.smoothstep(down / foreLong, .15, .8) : 1)
        // A bare arm: the upper arm a little slimmer than its sleeve, the forearm tapering to the wrist.
        const r = p.distanceTo(on), most = sleeve * (down > 0 ? T.MathUtils.lerp(.88, .62, T.MathUtils.smoothstep(down / foreLong, 0, .9)) : .9)
          // The shirt's cuff ends in a thick lip: it is drawn in under the wrist of the hand, where it cannot show.
          * (1 - .4 * T.MathUtils.smoothstep(down / foreLong, .84, .94))
        // How far past the cut this point lies. It runs evenly along the arm, so the edge of the cloth, drawn
        // where it passes nought, is a clean line across the sleeve whatever the mesh's own triangles are.
        bare[i] = Math.max(1e-4, (along - cut * upperLong) / upperLong)
        if (r > most) { p.sub(on).multiplyScalar(most / r).add(on); at.setXYZ(i, p.x, p.y, p.z) }
      }
      // The hem: a turned edge standing a little off the arm, built round the sleeve's middle where the mesh
      // itself stands. Each of its points moves with the nearest point of the sleeve, so the hem stays on the
      // cloth however the arm is raised (a hem fixed to the arm bone alone stood off a lifted arm).
      const centre = shoulder.clone().addScaledVector(upper, cut * upperLong).add(middle)
      const e1 = new T.Vector3(1, 0, 0).cross(upper).normalize(), e2 = upper.clone().cross(e1).normalize()
      if (e1.lengthSq() < .5) { e1.set(0, 0, 1).cross(upper).normalize(); e2.copy(upper).cross(e1).normalize() }
      // The sleeve is not round, so the hem takes the sleeve's own outline: how far the cloth stands from the
      // middle in each of sixteen directions, measured just above the cut and smoothed round. (A round hem let
      // the sleeve break out through its top edge in a notch on one side and stood off it on the other.)
      const far = new Array<number>(16).fill(0)
      band.forEach((off, n) => {
        if (back[n] > sleeve * .6) return
        const d = off.clone().sub(middle), b = Math.floor((Math.atan2(d.dot(e2), d.dot(e1)) / (Math.PI * 2) + 1) * 16) % 16
        far[b] = Math.max(far[b], Math.hypot(d.dot(e1), d.dot(e2)))
      })
      let outline = far.map(r => r || sleeve)
      for (let pass = 0; pass < 2; pass++) outline = outline.map((r, b) => Math.max(r, .25 * outline[(b + 15) % 16] + .5 * r + .25 * outline[(b + 1) % 16]))
      const reach = (a: number) => { const t = (a / (Math.PI * 2) * 16 - .5 + 32) % 16, b = Math.floor(t); return T.MathUtils.lerp(outline[b], outline[(b + 1) % 16], t - b) }
      // Four rows: the stitched top edge standing just proud of the sleeve, the fold, the bottom of the fold and
      // the turn back inside.
      const edge = sheet(4, 19, (i, j) => {
        const a = j / 18 * Math.PI * 2, r = reach(a) * [1.03, 1.06, 1.065, .95][i]
        const v = centre.clone().addScaledVector(upper, -[.34, .27, -.2, -.17][i] * sleeve).addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r)
        return [[v.x, v.y, v.z], [u0 + (u1 - u0) * j / 18, v0 + (v1 - v0) * i / 3], null]
      })
      // The ring's first and last columns are the same place: give them one shared normal, or the join shows as
      // a step in the light.
      const en = edge.attributes.normal
      for (let i = 0; i < 4; i++) {
        const n = new T.Vector3().fromBufferAttribute(en, i * 19).add(new T.Vector3().fromBufferAttribute(en, i * 19 + 18)).normalize()
        en.setXYZ(i * 19, n.x, n.y, n.z); en.setXYZ(i * 19 + 18, n.x, n.y, n.z)
      }
      // The whole hem moves as one stiff ring, pulled by the bones that pull the sleeve round it, each as much
      // as it pulls the sleeve on the whole. (Point by point the hem tore where the pulls differed.)
      const ep = edge.attributes.position, joints = new Uint16Array(ep.count * 4), pulls = new Float32Array(ep.count * 4), share = new Map<number, number>()
      for (const i of near) for (let k = 0; k < 4; k++) share.set(index.getComponent(i, k), (share.get(index.getComponent(i, k)) ?? 0) + weight.getComponent(i, k))
      const most = [...share].sort((a, b) => b[1] - a[1]).slice(0, 4), whole = most.reduce((sum, m) => sum + m[1], 0)
      for (let i = 0; i < ep.count; i++) most.forEach((m, k) => { joints[i * 4 + k] = m[0]; pulls[i * 4 + k] = m[1] / whole })
      edge.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
      edge.setAttribute('skinWeight', new T.BufferAttribute(pulls, 4))
      const ring = new T.SkinnedMesh(edge, hem.finish)
      ring.name = 'sleeve-hem'
      ring.bind(mesh.skeleton, mesh.bindMatrix)
      ring.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2)
      mesh.parent!.add(ring)
    }
    geometry.setAttribute('bareArm', new T.BufferAttribute(bare, 1))
    geometry.computeVertexNormals()
    const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-short-sleeves'
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.vertexShader = 'attribute float bareArm; varying float vBareArm;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBareArm = bareArm;')
      shader.fragmentShader = 'varying float vBareArm;\n' + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\nif (vBareArm > 0.) diffuseColor.rgb = ${skin} * (.94 + .13 * diffuseColor.g);`)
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
  // Where the leaf's edge comes to rest on the shoulders, column by column. The cloth is measured, then the
  // measurements are evened out round the neck: taken raw they gave the leaf a frilled edge.
  const angle = (j: number) => .16 + j / cols * (Math.PI * 2 - .32), frontness = (j: number) => Math.max(0, Math.cos(angle(j))) ** 2
  const reach = (j: number, i: number) => [.006, .014, .014 + .012, .014 + .026 + .034 * frontness(j)][i] * size
  const fold = (j: number) => neck.y + (.012 - .014 * frontness(j)) * size
  let rest: number[] = []
  for (let j = 0; j <= cols; j++) {
    const a = angle(j), out = reach(j, 3), lie = f.over(['Top'], cx + Math.sin(a) * (rx + out), cz - Math.cos(a) * (rz + out), .034 * size) + .004 * size
    rest.push(Math.min(fold(j) - .008 * size, Number.isFinite(lie) ? Math.max(lie, fold(j) - .07 * size) : fold(j) - .05 * size))
  }
  for (let pass = 0; pass < 3; pass++) rest = rest.map((_, j) => { let sum = 0, n = 0; for (let k = -2; k <= 2; k++) if (rest[j + k] !== undefined) { sum += rest[j + k]; n++ } return sum / n })
  return sheet(4, cols + 1, (i, j) => {
    // The collar is open in front (a = 0) and its points are longest there. Rows: the foot of the stand, the
    // fold, the roll of the leaf just over the fold, the leaf's edge.
    const a = angle(j), out = reach(j, i), x = cx + Math.sin(a) * (rx + out), z = cz - Math.cos(a) * (rz + out)
    const y = i === 0 ? fold(j) - .006 * size : i === 1 ? fold(j) : i === 2 ? T.MathUtils.lerp(fold(j), rest[j], .3) + .003 * size : rest[j]
    return [[x, y, z], [j / cols, i / 3], null]
  })
}

// Tuck a shirt in at the waist: every point of it below the given height is drawn up and in under the belt.
// taper is the height above the belt over which the shirt is drawn in toward it, so that it does not hang over
// the belt like the ribbed hem of a jersey; 0 leaves the cloth above the belt as it was.
export function tuckIn(body: Person, waist: number, taper = 0) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position
    // Arms in the unposed mesh are held out level, well above the waist; the shoes, which some figures keep
    // with the shirt, are well below it. Only the shirt's tail is caught.
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i)
      if (y < waist && y > waist * .7) at.setXYZ(i, at.getX(i) * .93, waist - (waist - y) * .04, at.getZ(i) * .93)
      else if (taper && y >= waist && y < waist + taper) { const k = T.MathUtils.lerp(.935, 1, T.MathUtils.smoothstep((y - waist) / taper, 0, 1)); at.setX(i, at.getX(i) * k); at.setZ(i, at.getZ(i) * k) }
    }
    if (taper) geometry.computeVertexNormals()
  })
}
