// The three of city2 at the mouth of the passage: a young man walking past with his hands behind him, a woman
// standing at the bench with her work, and another in blue print seated at the low table behind her.
import * as T from 'three'
import { living } from '../room-people/live'
import { packer, packs, sleeves } from './packers'
import { brightShirt, printed } from './street-clothes'
import type { Clip } from './clip'
import type { Person } from '.'

type Point = [number, number, number]
// One held pose, in the body's own space: it faces -Z and its right hand is towards +X.
function held(hips: Point, lean: number, head: [number, number], left: Point, right: Point, footL: Point, footR: Point): Clip {
  const chest = new T.Quaternion().setFromEuler(new T.Euler(-lean, 0, 0))
  const face = new T.Quaternion().setFromEuler(new T.Euler(-head[0], head[1], 0, 'YXZ'))
  const row = [...hips, ...chest.toArray(), ...face.toArray(), ...left, ...right, ...footL, ...footR]
  return { fps: 30, beats: [{ name: 'still', pose: 'still', start: 0, travel: 0, hold: 1 }], frames: [row] }
}

const steel = new T.MeshStandardMaterial({ color: '#b8b8ac', roughness: .28, metalness: .85 })
const leather = new T.MeshStandardMaterial({ color: '#17130f', roughness: .45 })

// The shirt goes inside the trousers: below the waist the top's cloth is coloured as denim. Call after printed().
function tuck(model: T.Object3D, waist: number) {
  model.traverse(o => {
    if (!(o instanceof T.SkinnedMesh && o.name.endsWith('Top'))) return
    const material = o.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        if (vPrint.y < ${waist.toFixed(3)}) diffuseColor.rgb = vec3(.052, .13, .29);
        #include <emissivemap_fragment>`)
    }
    material.customProgramCacheKey = () => key + '-tuck' + waist
  })
}

// A blouse closed to the neck: the woman's own top is cut low, so the skin of the chest is coloured as cloth.
function buttonUp(model: T.Object3D, color: string) {
  const cloth = new T.Color(color)
  model.traverse(o => {
    if (!(o instanceof T.SkinnedMesh && /(Limbs|Head)$/.test(o.name))) return
    const material = o.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.uniforms.blouse = { value: cloth }
      shader.vertexShader = 'varying vec3 vChest;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvChest = position;')
      shader.fragmentShader = 'varying vec3 vChest; uniform vec3 blouse;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // The neckline dips a little at the throat.
        if (vChest.y > 1.0 && abs(vChest.x) < .17 && vChest.y < 1.335 - .03 * max(0.0, 1.0 - abs(vChest.x) * 18.0)) {
          diffuseColor.rgb = blouse;
          totalEmissiveRadiance = blouse * .08;
        }`)
    }
    material.customProgramCacheKey = () => key + '-buttoned' + color
  })
}

// A belt drawn close round whatever the figure wears at this height, found by looking in from all sides.
function waistBelt(model: T.Object3D, y: number) {
  const cloth: T.Object3D[] = [], ray = new T.Raycaster(), from = new T.Vector3(), way = new T.Vector3(), around = 48, half = .017, reach = .3
  model.traverse(o => { if (o instanceof T.SkinnedMesh && /(Top|Bottom)$/.test(o.name)) cloth.push(o) })
  const points: number[] = [], index: number[] = []
  let last = .13
  for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    way.set(-Math.sin(a), 0, -Math.cos(a))
    ray.set(from.set(0, y, 0).addScaledVector(way, -reach), way)
    // The innermost outward face, so a sleeve hanging beside the body is passed over.
    const hits = ray.intersectObjects(cloth, false).filter(hit => hit.distance < reach - .05)
    if (hits.length) last = reach - hits[hits.length - 1].distance
    for (const dy of [-half, half]) points.push(Math.sin(a) * (last + .005), y + dy, Math.cos(a) * (last + .005))
    if (i < around) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(points.filter((_, i) => i % 3 !== 2), 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const belt = new T.Mesh(shape, new T.MeshStandardMaterial({ color: '#1a1612', roughness: .5, side: T.DoubleSide }))
  const buckle = new T.Mesh(new T.BoxGeometry(.044, .03, .007), steel)
  buckle.position.set(0, y, points[2] + .003)
  belt.add(buckle)
  return belt
}

// Mid-step, the left heel up behind, hands clasped at the small of the back, looking off to the right.
function walker() {
  const clip = held([0, .845, 0], .05, [.04, -.55], [-.055, .93, .175], [.04, .9, .18], [-.11, .2, .27], [.1, .09, -.14])
  const { g, self, motion, run } = living('porter', { top: '#e4e4de', bottom: '#4a78ac', shoes: '#e2e0d8' }, clip)
  brightShirt(self)
  printed(self, 'stripe')
  tuck(self.model, .985)
  // Belt, chest pocket with its pen and a watch, each carried on the bone beneath it.
  motion.apply(0)
  g.updateMatrixWorld(true)
  const worn = (bone: T.Object3D, mesh: T.Object3D, at: Point) => {
    mesh.position.set(...at)
    g.add(mesh)
    g.updateMatrixWorld(true)
    bone.attach(mesh)
  }
  worn(self.bones.hips, waistBelt(self.model, .99), [0, 0, 0])
  // The patch pocket is a shade darker than the shirt, with the pen's cap and clip standing out of its mouth.
  const pocket = new T.Group(), patch = new T.MeshStandardMaterial({ color: '#c4c4c0', roughness: .9 })
  pocket.add(new T.Mesh(new T.BoxGeometry(.072, .07, .003), patch))
  const hem = new T.Mesh(new T.BoxGeometry(.074, .006, .005), patch)
  hem.position.y = .034
  const pen = new T.Mesh(new T.CylinderGeometry(.0048, .0048, .045, 8), leather)
  pen.position.set(.018, .046, .004)
  const clipOn = new T.Mesh(new T.BoxGeometry(.0028, .032, .0025), steel)
  clipOn.position.set(.018, .046, .0096)
  pocket.add(hem, pen, clipOn)
  // Laid on the shirt where it is, found by looking straight at the chest.
  const ray = new T.Raycaster(new T.Vector3(.07, 1.285, 1), new T.Vector3(0, 0, -1)), tops: T.Object3D[] = []
  self.model.traverse(o => { if (o instanceof T.SkinnedMesh && o.name.endsWith('Top')) tops.push(o) })
  const [hit] = ray.intersectObjects(tops, false)
  const out = hit?.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new T.Vector3(0, 0, 1)
  // The cloth's normal here leans with the fold under it; keep the patch near upright.
  pocket.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), out.lerp(new T.Vector3(0, 0, 1), .4).normalize())
  worn(self.bones.torso, pocket, [.07, 1.285, (hit?.point.z ?? .11) + .004])
  const watch = new T.Mesh(new T.TorusGeometry(.029, .0055, 8, 24), steel)
  watch.rotation.x = Math.PI / 2
  self.bones.handL.add(watch)
  run((time, dt) => {
    motion.apply(time, (_, left, right) => { right.x += .004 * Math.sin(time * 1.1); left.x += .004 * Math.sin(time * 1.1) })
    self.close('L', .45)
    self.close('R', .7)
    self.bones.torso.rotateX(.012 * Math.sin(time * 1.5))
    self.update(time, dt)
  })
  return g
}

// Standing to the bench, head bent over the piece she turns between her fingers.
function folder() {
  const clip = held([0, .83, 0], .09, [.33, 0], [-.075, .93, -.29], [.085, .93, -.29], [-.1, .09, .02], [.11, .09, -.04])
  const stands = living('mum', { top: '#b4b0c6', bottom: '#4a72ac' }, clip), { g, self, motion, run } = stands
  sleeves(stands, '#b4b0c6')
  brightShirt(stands.self)
  buttonUp(stands.self.model, '#8a86a0')
  run((time, dt) => {
    motion.apply(time, (_, left, right) => {
      const turn = Math.sin(time * 3.1) * Math.max(0, Math.sin(time * .7) + .5)
      left.y += .008 * turn
      right.y -= .012 * turn
      right.x += .012 * Math.sin(time * 2.2)
    })
    self.close('L', .6)
    self.close('R', .65)
    self.bones.torso.rotateX(.014 * Math.sin(time * 1.3))
    self.update(time, dt)
  })
  return g
}

// In the back workshop, low on a stool with their back to the passage, busy at something on their lap.
export function backWorker() {
  const clip = held([0, .47, 0], .22, [.3, .1], [-.09, .6, -.27], [.09, .6, -.27], [-.12, .09, -.34], [.12, .09, -.3])
  const sits = living('mum', { top: '#d2a018', bottom: '#a87c9c' }, clip), { g, self, motion, run } = sits
  sleeves(sits, '#d2a018', true)
  brightShirt(self)
  buttonUp(self.model, '#d2a018')
  run((time, dt) => {
    motion.apply(time, (_, left, right) => {
      right.y += .014 * Math.sin(time * 2.6) * Math.max(0, Math.sin(time * .5) + .4)
      left.x += .006 * Math.sin(time * 1.9)
    })
    self.close('L', .6)
    self.close('R', .6)
    self.bones.torso.rotateX(.012 * Math.sin(time * 1.4))
    self.update(time, dt)
  })
  return g
}

export function passagePeople() {
  const blue = packer({ top: '#4a6890', bottom: '#2c3040' }, packs.b, true)
  printed({ model: blue } as unknown as Person, 'floral')
  buttonUp(blue, '#3a5474')
  return { walker: walker(), folder: folder(), blue }
}
