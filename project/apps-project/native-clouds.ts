import type { Color, ShaderMaterial, Texture } from 'three'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { Fn, If, cameraProjectionMatrix, cameraViewMatrix, float, mix, positionLocal, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'

type Clouds = {
  field: { value: Texture }, mist: { value: number }, wet: { value: number }, clock: { value: number },
  night: { value: boolean }, horizon: { value: Color },
}

export function nativeClouds(source: ShaderMaterial) {
  const values = source.uniforms as Clouds
  const field = texture(values.field.value)
  const mist = uniform(0).onRenderUpdate(() => values.mist.value)
  const wet = uniform(0).onRenderUpdate(() => values.wet.value)
  const clock = uniform(0).onRenderUpdate(() => values.clock.value)
  const night = uniform(false).onRenderUpdate(() => values.night.value)
  const horizon = uniform(values.horizon.value)
  const node = new MeshBasicNodeMaterial({ side: source.side, depthWrite: false })
  node.vertexNode = Fn(() => {
    const view = cameraViewMatrix.mul(vec4(positionLocal, 0))
    const clip = cameraProjectionMatrix.mul(vec4(view.xyz, 1))
    return vec4(clip.xy, clip.w, clip.w)
  })()
  node.fragmentNode = Fn(() => {
    const d = positionLocal.normalize()
    const p = d.xz.div(d.y.max(0).add(.16)).mul(.021)
    const cloud = (at: typeof p) => field.sample(at).r.mul(.48)
      .add(field.sample(at.mul(2.1)).r.mul(.27))
      .add(field.sample(at.mul(4.3)).r.mul(.15))
      .add(field.sample(at.mul(9.1)).r.mul(.07))
      .add(field.sample(at.mul(18.2)).r.mul(.03))
    const mass = cloud(p.add(vec2(clock.mul(.00053), .3)))
    const veil = cloud(p.mul(1.9).add(vec2(clock.mul(.00023), .1))).toVar()
    const cover = mass.add(wet.mul(.15)).add(veil.sub(.5).mul(.19)).smoothstep(.38, .73).toVar()
    const air = mix(vec3(.14, .37, .67), vec3(.11, .16, .23), wet.mul(2).min(1))
    const vapour = vec3(.95, .93, .88).mul(veil.mul(-.74).add(1.28)).mul(wet.mul(-.66).add(1))
    const sky = mix(air, vapour, cover).toVar()
    const moon = vec3(-1, 2.34, .29).normalize()
    const angle = d.sub(moon).length()
    const edge = angle.fwidth().clamp(.0003, .004)
    If(night, () => {
      sky.assign(mix(vec3(.0006, .0011, .003), vec3(.004, .006, .011).mul(veil.mul(-.48).add(.9)), cover))
      const disk = float(1).sub(angle.smoothstep(edge.negate().add(.013), edge.add(.013)))
      const transmission = cover.mul(cover).negate().mul(wet.mul(3).add(1.8)).exp()
      const surface = cloud(d.yz.sub(moon.yz).mul(3).add(.21))
      const haze = angle.mul(-37).exp().mul(.26).add(angle.mul(-8).exp().mul(.018))
      sky.addAssign(vec3(1, .96, .83).mul(transmission).mul(disk.mul(surface.mul(2.7).add(1.8)).add(haze)))
    })
    return vec4(mix(horizon, sky, d.y.smoothstep(-.06, .32).mul(float(1).sub(mist))), 1)
  })()
  return node
}
