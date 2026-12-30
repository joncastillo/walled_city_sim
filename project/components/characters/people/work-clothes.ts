import * as T from 'three'
import { bareShin, stripedSocks } from './boy-shorts'
import { rod } from '../../../../engine/objects'
import type { Bones, Joint } from './skeleton'

// Cut the vest and hems in the unposed mesh, so their edges follow the skin.
// The knotted mesh of a string vest, drawn on the cloth: the holes show the skin under it, which is what a real
// one does. Past the size of a pixel it fades to the share of skin in the mesh, so it does not crawl.
const stringMesh = `
      vec2 knot = vec2(x + cut.z, y * 1.7) / .011;
      knot = abs(fract(vec2(knot.x + knot.y, knot.x - knot.y)) - .5);
      float open = smoothstep(.30, .36, .5 - max(knot.x, knot.y));
      float blur = smoothstep(.25, .8, max(fwidth(x + cut.z), fwidth(y * 1.7)) / .011);
      open = mix(open, .2, blur);
      // Each cord is round: darker along its flanks than on its back.
      diffuseColor.rgb *= mix(.84 + .32 * smoothstep(0., .3, max(knot.x, knot.y)), 1., blur);
      skin = max(skin, open * step(.5, y));
`

type Clothing = {
  bare?: boolean
  boots?: boolean
  tone?: T.Color | null
  string?: boolean
  childHeight?: number
  boyLegs?: 'bare' | 'socks'
  flatNeck?: boolean
}

export function workClothes(source: T.BufferGeometry, material: T.MeshPhysicalMaterial, shorts: boolean,
  { bare = false, boots = false, tone, string = false, childHeight, boyLegs, flatNeck = false }: Clothing) {
  const geometry = source.clone()
  const points = geometry.getAttribute('position')
  // The cut, knee taper and ankle centre must follow the wearer's standing height.
  const height = childHeight ?? (shorts ? 1.74 : 1.68)
  const scale = shorts ? height / 1.74 : 1
  const cut = new Float32Array(points.count * 3)
  for (let i=0; i<points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
    const side = Math.sign(x), across = Math.abs(x)
    cut.set([across, y / height, z], i*3)
    // Narrow the trouser legs into calves, and flatten the old shoe inside the foot.
    if (y < .63 * scale) {
      // Children have separate shoes. Taper the ankle inside them and keep the
      // trousers' original length so there is no second heel above the foot.
      if (boyLegs) {
        bareShin(points, i, boyLegs === 'socks')
        continue
      }
      if (childHeight) {
        const t = y / height
        const shin = T.MathUtils.smoothstep(t, .06, .16) * (1 - T.MathUtils.smoothstep(t, .18, .255))
        const knee = T.MathUtils.smoothstep(t, .225, .31)
        const width = .47 + .23 * shin + .26 * knee + .27 * T.MathUtils.smoothstep(t, .324, .354)
        const centre = side * height * (.066 - .009 * knee)
        const dx = x - centre, dz = z - .009
        // Round out the folds of the trouser cuff without moving the knee.
        const round = 1 - T.MathUtils.smoothstep(t, .13, .23)
        const radius = T.MathUtils.lerp(width, .043 * width / Math.max(.012, Math.hypot(dx, dz)), round)
        points.setXYZ(i, centre + dx * radius, y, dz * radius + .009 * (round + width * (1 - round)))
        continue
      }
      const foot = boots ? 0 : 1 - T.MathUtils.smoothstep(y, .075, .145)
      const calf = shorts ? .31*(1-T.MathUtils.smoothstep(y, .55, .63)) : 0
      const centre = side * (.106 + .022 * foot)
      points.setXYZ(i, centre + (x-centre)*(1-T.MathUtils.lerp(calf,.4,foot)),
        T.MathUtils.lerp(y, .027 + y * .34, foot), z*(1-T.MathUtils.lerp(calf,.46,foot)))
    }
  }
  if (childHeight) geometry.computeVertexNormals()
  geometry.setAttribute('tailor',new T.BufferAttribute(cut,3))
  // Match the skin at the base of the neck after the shadow under the chin.
  if (flatNeck && tone) material.userData.chest = tone.clone().multiplyScalar(.415)
  material.emissive.setScalar(0)
  material.emissiveMap = null
  material.normalMap = null
  material.roughness = .83
  material.specularIntensity = .18
  const cutKey = 'butcher-' + shorts + bare + boots + string + !!childHeight + flatNeck + (boyLegs ?? '')
  material.customProgramCacheKey = () => cutKey + (tone?.getHexString() ?? '')
  material.onBeforeCompile = shader => {
    if (tone) shader.uniforms.fleshTone = { value: tone }
    shader.vertexShader = 'attribute vec3 tailor; varying vec3 cut;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncut = tailor;')
    shader.fragmentShader = 'varying vec3 cut;\nuniform vec3 fleshTone;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float x = cut.x, y = cut.y;
      float shoulder = smoothstep(.71,.835,y);
      float strap = mix(.179,.132,shoulder);
      float neck = (cut.z < .0 ? .766 : .807) + 10.0*x*x;
      float seam = min(strap-x, (neck-y)*1.7);
      float arm = smoothstep(.21,.23,x);
      float skin = y > .54 || arm > .5 ? smoothstep(-.002,.002,-seam) :
        1.0-smoothstep(${shorts ? '.351,.353' : '.064,.067'},y);
      vec3 flesh = ${tone
        ? `fleshTone * (.9+.17*fract(sin(dot(floor(cut*520.),vec3(12.99,78.23,37.71)))*43758.55)) * (.95+.05*sin(x*90.+y*140.)*sin(cut.z*120.))`
        : 'vec3(.52,.275,.153) * (.94+.13*diffuseColor.g)'};
      ${childHeight ? 'flesh *= 1. - .29 * smoothstep(.328, .352, y);' : ''}
      ${childHeight && tone ? 'flesh = mix(fleshTone, flesh, .28);' : ''}
      ${boyLegs === 'socks' ? stripedSocks : ''}
      ${flatNeck ? `
        float throat = smoothstep(1.25, 1.39, y * ${height.toFixed(2)}) * (1.0 - smoothstep(.041, .125, x));
        flesh *= 1.0 - .57 * throat;
      ` : ''}
      if (y > .55 && seam > 0. && seam < .008) diffuseColor.rgb *= .81;
      ${bare ? 'if (y > .55) skin = 1.0;' : ''}
      ${string ? stringMesh : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb,flesh,skin);
      ${boots ? 'if (y < .17) diffuseColor.rgb = vec3(.045,.045,.05);' : ''}
    `)
  }
  return geometry
}

export function sandals(bones: Bones, inverse: (key:Joint)=>T.Matrix4, shorts: boolean, tone?: T.Color | null) {
  const rubber = new T.MeshStandardMaterial({color: shorts ? '#283e49' : '#412f24',roughness:.77})
  const skin = new T.MeshStandardMaterial({color: tone ?? '#bd8968',roughness: tone ? .55 : .72})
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
    // Seen close, a foot with a heel, an arch and toes that grow out of it; the simple one otherwise.
    if (tone) foot.add(new T.Mesh(bareFoot(sign), skin))
    else {
      oval(0,.046,.012,.054,.036,.108,skin)
      for(let i=0;i<5;i++) oval(sign*(i*.02-.039),.037,-.102+i*.005,.014-i*.001,.014,.024-i*.002,skin)
    }
    // Straps from between the toes, lying over the instep to the sole's edges.
    if (tone) {
      for (const s of [-1, 1]) {
        const over = new T.CatmullRomCurve3([[-sign * .014, .03, -.078], [-sign * .012, .052, -.064], [s * .03, .058, -.028], [s * .052, .042, -.004], [s * .06, .016, .014]]
          .map(([x, y, z]) => new T.Vector3(x, y, z)))
        foot.add(new T.Mesh(new T.TubeGeometry(over, 16, .0048, 8), rubber))
      }
    } else for(const s of [-1,1]) {
      rod(foot,[-.022*sign,.059,-.091],[s*.038,.083,-.033],.008,rubber)
      rod(foot,[s*.038,.083,-.033],[s*.058,.017,.02],.009,rubber)
    }
  }
}

// One skin from heel to toe tips, lofted along the foot: narrow at the heel, broad across the ball, the toes parted by
// shallow grooves and stepping back from the big one. Toes point to -Z; `sign` puts the big toe on the inner side.
function bareFoot(sign: number) {
  const along = 26, around = 28, position: number[] = [], index: number[] = []
  for (let j = 0; j <= along; j++) {
    const t = j / along
    const wide = .034 + .02 * T.MathUtils.smoothstep(t, .3, .72) - .006 * T.MathUtils.smoothstep(t, .88, 1)
    // The instep falls from the ankle to the toes.
    const high = T.MathUtils.lerp(.074, .03, T.MathUtils.smoothstep(t, .15, .8))
    const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (.14 - t) / .14) ** 2))
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, x = Math.cos(a) * wide * round, inner = -x * sign / .054
      // Toe tips: the line of the front slants back toward the little toe.
      const toe = T.MathUtils.smoothstep(t, .8, 1), groove = 1 - .42 * toe * Math.max(0, Math.cos(x / .0215 * Math.PI * 2)) ** 6
      const z = .12 - t * (.232 + .014 * T.MathUtils.clamp(inner, -1, 1) * toe) + (t === 1 ? .006 : 0)
      const y = .026 + Math.max(-.2, Math.sin(a)) * high * .62 * round * groove * (t === 1 ? .5 : 1)
      position.push(x * (t === 1 ? .86 : 1), y, z)
      if (i && j) {
        const at = j * (around + 1) + i
        index.push(at - around - 2, at - 1, at, at - around - 2, at, at - around - 1)
      }
    }
  }
  for (const [row, z] of [[0, .12], [along, -.108]]) {
    const centre = position.length / 3, first = row * (around + 1)
    position.push(0, .034, z)
    for (let i = 0; i < around; i++) index.push(centre, first + i + (row ? 1 : 0), first + i + (row ? 0 : 1))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
