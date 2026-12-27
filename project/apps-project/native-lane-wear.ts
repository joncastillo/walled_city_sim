import type { MeshStandardNodeMaterial } from 'three/webgpu'
import { Fn, diffuseColor, float, materialRoughness, mix, positionWorld, select, step, texture, vec2, vec3 } from 'three/tsl'
import { patina } from '../materials/patina'

export function groundWear(node: MeshStandardNodeMaterial) {
  const point = positionWorld, noise = texture(patina), p = point.xz
  const broad = noise.sample(p.mul(.23)).r
  const mid = noise.sample(p.mul(.71).add(.31)).r
  const fine = noise.sample(p.mul(2.9).add(.57)).r
  const lane = float(1).sub(point.x.abs().smoothstep(1.3, 1.85)).mul(point.z.smoothstep(-14, -11))
    .mul(float(1).sub(point.z.smoothstep(7, 10.5))).mul(step(point.y, 3.3))
  const edge = point.x.abs().add(mid.sub(.5).mul(.55)).smoothstep(.55, 1.08)
  const clump = fine.add(broad.sub(.5).mul(.5)).smoothstep(.52, .72)
  const silt = edge.mul(clump).mul(lane)
  const low = float(1).sub(point.x.add(.02).abs().smoothstep(.35, .75)).mul(step(-4.8, point.z)).mul(step(point.z, -1))
  const sheen = low.mul(mid.add(fine.sub(.5).mul(.5)).smoothstep(.45, .6))
  const roughness = node.roughnessNode ?? materialRoughness
  node.roughnessNode = mix(mix(roughness, .97, silt), .2, sheen)

  const tarnish = Fn(() => {
    const color = diffuseColor.rgb.toVar()
    const field = noise.sample(p.mul(vec2(.19, .13)).add(.71)).r.add(mid.sub(.5).mul(.12))
    const repair = field.smoothstep(.635, .65)
    const joint = field.smoothstep(.62, .635).sub(repair)
    color.assign(mix(color, color.mul(vec3(1.42, 1.43, 1.36)).add(.006), repair.mul(.9)))
    color.mulAssign(joint.mul(-.5).add(1))
    const stain = noise.sample(p.mul(.47).add(.13)).r.add(fine.sub(.5).mul(.18)).smoothstep(.62, .72)
    color.mulAssign(mix(vec3(1), vec3(.48, .42, .33), stain))
    const bank = mix(vec3(.07, .055, .033), vec3(.25, .21, .14), mid.smoothstep(.45, .75))
    color.assign(mix(color, bank.mul(1.25), silt))
    const dust = noise.sample(p.mul(1.37).add(.4)).r.add(fine.sub(.5).mul(.25)).smoothstep(.7, .8).mul(float(1).sub(stain))
    color.assign(mix(color, vec3(.22, .18, .12), dust.mul(.4).mul(lane)))
    return color.add(vec3(.022, .023, .022).mul(sheen))
  })
  const previous = node.setupVariants.bind(node)
  node.setupVariants = builder => {
    diffuseColor.rgb.assign(tarnish())
    previous(builder)
  }
}

export function wallWear(node: MeshStandardNodeMaterial) {
  const damp = Fn(() => {
    const point = positionWorld, noise = texture(patina)
    const face = point.dFdx().cross(point.dFdy()).normalize().abs()
    const lane = step(point.x.abs(), 1.62).mul(step(-11.6, point.z)).mul(step(point.z, 6.9)).mul(step(point.y, 3.3))
    const on = lane.mul(float(1).sub(face.y.smoothstep(.3, .6)))
    const p = vec2(select(face.x.greaterThan(face.z), point.z, point.x), point.y)
    const broad = noise.sample(p.mul(.31).add(.4)).r
    const mid = noise.sample(p.mul(.9).add(.12)).r
    const fine = noise.sample(p.mul(3.7)).r
    const tide = broad.mul(.75).add(.2).add(mid.sub(.5).mul(.35))
    const wet = float(1).sub(p.y.smoothstep(tide.sub(.03), tide.add(.03)))
    const salt = float(1).sub(p.y.sub(tide).sub(.03).abs().smoothstep(0, .06)).mul(fine.smoothstep(.42, .62))
    const color = diffuseColor.rgb.mul(mix(vec3(1), vec3(.55, .54, .45), wet.mul(on))).toVar()
    color.addAssign(vec3(.10, .095, .075).mul(salt).mul(on))
    const home = float(1).sub(p.y.smoothstep(.1, 1.1)).max(p.y.smoothstep(2.1, 3))
    const colony = noise.sample(p.mul(.57).add(.83)).r.smoothstep(.54, .68).mul(home.mul(.65).add(.35))
    const mould = colony.mul(fine.add(mid.sub(.5).mul(.4)).smoothstep(.45, .7))
    color.assign(mix(color, vec3(.028, .045, .022), mould.mul(.88).mul(on)))
    const run = noise.sample(vec2(p.x.mul(2.1), p.y.mul(.12))).r.smoothstep(.6, .76)
      .mul(p.y.add(mid.sub(.5)).smoothstep(.7, 2.2))
    color.mulAssign(mix(vec3(1), vec3(.56, .4, .25), run.mul(.8).mul(on)))
    const mend = noise.sample(p.mul(vec2(.27, .36)).add(.22)).r.add(fine.sub(.5).mul(.04)).smoothstep(.665, .675)
    const grey = vec3(color.dot(vec3(.3, .55, .15)).mul(1.12).add(.025)).mul(fine.mul(.3).add(.85))
    return mix(color, grey, mend.mul(.75).mul(on))
  })
  const previous = node.setupVariants.bind(node)
  node.setupVariants = builder => {
    diffuseColor.rgb.assign(damp())
    previous(builder)
  }
}
