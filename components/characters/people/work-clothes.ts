import * as T from 'three'
import { rod } from '../../../engine/objects'
import type { Bones, Joint } from './skeleton'

// Cut the vest and hems in the unposed mesh, so their edges follow the skin.
export function workClothes(source: T.BufferGeometry, material: T.MeshPhysicalMaterial, shorts: boolean, bare = false, boots = false) {
  const geometry = source.clone()
  const points = geometry.getAttribute('position')
  const height = shorts ? 1.74 : 1.68
  const cut = new Float32Array(points.count * 3)
  for (let i=0; i<points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
    const side = Math.sign(x), across = Math.abs(x)
    cut.set([across, y / height, z], i*3)
    // Narrow the trouser legs into calves, and flatten the old shoe inside the foot.
    if (y < .63) {
      const foot = boots ? 0 : 1 - T.MathUtils.smoothstep(y,.075,.145)
      const calf = shorts ? .31*(1-T.MathUtils.smoothstep(y,.55,.63)) : 0
      const centre = side * (.106 + .022 * foot)
      points.setXYZ(i, centre + (x-centre)*(1-T.MathUtils.lerp(calf,.4,foot)),
        T.MathUtils.lerp(y,.027 + y*.34,foot), z*(1-T.MathUtils.lerp(calf,.46,foot)))
    }
  }
  geometry.setAttribute('tailor',new T.BufferAttribute(cut,3))
  material.emissive.setScalar(0)
  material.emissiveMap = null
  material.normalMap = null
  material.roughness = .83
  material.specularIntensity = .18
  material.customProgramCacheKey = () => 'butcher-'+shorts+bare+boots
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 tailor; varying vec3 cut;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncut = tailor;')
    shader.fragmentShader = 'varying vec3 cut;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float x = cut.x, y = cut.y;
      float shoulder = smoothstep(.71,.835,y);
      float strap = mix(.179,.132,shoulder);
      float neck = (cut.z < .0 ? .766 : .807) + 10.0*x*x;
      float seam = min(strap-x, (neck-y)*1.7);
      float arm = smoothstep(.21,.23,x);
      float skin = y > .54 || arm > .5 ? smoothstep(-.002,.002,-seam) :
        1.0-smoothstep(${shorts ? '.351,.353' : '.064,.067'},y);
      vec3 flesh = vec3(.52,.275,.153) * (.94+.13*diffuseColor.g);
      if (y > .55 && seam > 0. && seam < .008) diffuseColor.rgb *= .81;
      ${bare ? 'if (y > .55) skin = 1.0;' : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb,flesh,skin);
      ${boots ? 'if (y < .17) diffuseColor.rgb = vec3(.045,.045,.05);' : ''}
    `)
  }
  return geometry
}

export function sandals(bones: Bones, inverse: (key:Joint)=>T.Matrix4, shorts: boolean) {
  const rubber = new T.MeshStandardMaterial({color: shorts ? '#283e49' : '#412f24',roughness:.77})
  const skin = new T.MeshStandardMaterial({color:'#bd8968',roughness:.72})
  for (const side of ['L','R'] as const) {
    const joint = `ankle${side}` as const
    const sign = side === 'L' ? -1 : 1
    const foot = new T.Group()
    foot.position.set(sign*.122,0,-.052)
    foot.applyMatrix4(inverse(joint))
    bones[joint].add(foot)
    const oval = (x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material) => {
      const part = new T.Mesh(new T.SphereGeometry(1,14,8),mat)
      part.scale.set(w,h,d)
      part.position.set(x,y,z)
      foot.add(part)
    }
    oval(0,.012,0,.069,.014,.149,rubber)
    oval(0,.046,.012,.054,.036,.108,skin)
    for(let i=0;i<5;i++) oval(sign*(i*.02-.039),.037,-.102+i*.005,.014-i*.001,.014,.024-i*.002,skin)
    for(const s of [-1,1]) {
      rod(foot,[-.022*sign,.059,-.091],[s*.038,.083,-.033],.008,rubber)
      rod(foot,[s*.038,.083,-.033],[s*.058,.017,.02],.009,rubber)
    }
  }
}
