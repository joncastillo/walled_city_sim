import * as T from 'three'
import type { Surface } from './surfaces'
import units from './data/window-units.json'

// The same texture is already loaded for ledges. Give the render on a tall wall
// its own scale in metres. Keep glass, curtains and the opening mask intact.
export function closeRender(material: T.MeshLambertMaterial, plaster: T.Texture) {
  const prior = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key+'-city-close-plaster'
  material.onBeforeCompile = (shader,renderer) => {
    prior.call(material,shader,renderer)
    shader.uniforms.cityFinish = { value:plaster }
    shader.vertexShader = 'varying vec2 cityWall;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      cityWall = vec2(dot(position.xz, vec2(-normal.z, normal.x)), position.y);`)
    shader.fragmentShader = 'uniform sampler2D cityFinish; varying vec2 cityWall;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Window grid measured on the four facade paintings in window_holes.py.
      vec2 pane = abs(mod(vec2(vMapUv.x, 1. - vMapUv.y) - vec2(.121, .05945)
                     + vec2(.125, .06258), vec2(.25, .12516)) - vec2(.125, .06258));
      float plaster = smoothstep(.0, .002, max(pane.x - .1063, pane.y - .03315));
      float detail = plaster * (1. - smoothstep(5., 18., length(vViewPosition)));
      if (detail > .001) {
        vec3 grain = texture2D(cityFinish, cityWall * vec2(.413, .324)).rgb;
        float wear = clamp((dot(grain, vec3(.3, .55, .15)) - .245) * 3.0, -.59, .69);
        // The inside has a plain coat. Hide the exterior stains on the reverse side.
        vec3 finish = gl_FrontFacing ? diffuseColor.rgb * (1. + wear)
                                    : vec3(.39,.385,.36) * (1. + .68 * wear);
        diffuseColor.rgb = mix(diffuseColor.rgb, finish, detail);
      }`)
  }
  return material
}

const fitted = new Map<string,typeof units>()
for (const row of units) {
  if (!fitted.has(row.lot)) fitted.set(row.lot,[])
  fitted.get(row.lot)!.push(row)
}
const joinery = ['#514e46','#536059','#3e524d','#604d44'].map(tint => new T.Color(tint))
const lip = new T.Color('#9d907f')

// Use the same staggered rows and truncated last group as masonry. Fit the
// timber within the window edges so the narrow service bands remain clear.
export function framesOn(id: string) {
  return fitted.has(id)
}

// Keep the original texture coordinates and shading across the cuts. A unit
// spans the pane in both detail levels, even when raised trim is hidden.
export function panel(surface: Surface, lot: string, ax: number, az: number, bx: number, bz: number,
  lo: number, hi: number, paint: T.Color, width: number, v0: number, v1: number, height: number) {
  const rows = fitted.get(lot)
  const shade = (y: number) => .64+.36*y/height
  if (!rows) return surface.side(ax,az,bx,bz,lo,hi,paint,width,v0,v1,shade(lo),shade(hi))
  const span = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/span, dz = (bz-az)/span
  const holes = []
  for (const { at:[x,z], out:[nx,nz], size:[w,h], y } of rows) {
    if (y-h/2 < lo || y+h/2 > hi || nx*dz-nz*dx < .99999) continue
    if (Math.abs((x-ax)*dz-(z-az)*dx) > .001) continue
    const u = (x-ax)*dx+(z-az)*dz
    if (u-w/2 >= 0 && u+w/2 <= span) holes.push({ l:u-w/2, r:u+w/2, b:y-h/2, t:y+h/2 })
  }
  const v = (y: number) => v0+(v1-v0)*(y-lo)/(hi-lo)
  const strip = (l: number, r: number, b: number, t: number) =>
    surface.side(ax+dx*l,az+dz*l,ax+dx*r,az+dz*r,b,t,paint,width,v(b),v(t),shade(b),shade(t),l/width)
  // Several cases may share one window row. Draw the space between them once.
  const levels = [...new Set([lo,hi,...holes.flatMap(c => [c.b,c.t])])].sort((a,b) => a-b)
  holes.sort((a,b) => a.l-b.l)
  for (let i=1; i<levels.length; i++) {
    const b = levels[i-1], t = levels[i]
    let left = 0
    for (const hole of holes) {
      if (hole.b >= t || hole.t <= b) continue
      strip(left,hole.l,b,t)
      left = hole.r
    }
    strip(left,span,b,t)
  }
}

export function frames(surface: Surface, ax: number, az: number, dx: number, dz: number,
  base: number, rise: number, count: number, rows: number, seed: number) {
  const pitch = Math.hypot(dx,dz)
  const normal = new T.Vector3(dz/pitch,0,-dx/pitch)
  const point = (s: number, y: number, d = 0) =>
    new T.Vector3(ax+dx*s+normal.x*d,y,az+dz*s+normal.z*d)
  for (let level=0; level<rows; level++) {
    const top = base + (1-.0263-(6-level)*.12516-.154)*rise/.123
    const low = top - .0663*rise/.123
    for (let k=0; k<count; k++) {
      const l = k+.0147*4, r = l+.2126*4
      const paint = joinery[(seed+level+k)%joinery.length]
      for (const x of [l+.019/pitch,r-.019/pitch])
        surface.member(point(x,low),point(x,top),normal,.038,.087,paint,1)
      for (const y of [low+.018,top-.018])
        surface.member(point(l,y),point(r,y),normal,.036,.082,paint,1)
      surface.member(point(l,top+.03,.04),point(r,top+.03,.04),normal,.053,.146,lip,1)
    }
  }
}
