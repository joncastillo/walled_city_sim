import * as T from 'three'
import type { Surface } from './surfaces'
import type { WindowUnit } from './window-units'
import laundry from './drying-guide.json'
import appliances from './window-guide.json'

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

// The distant mask follows the silhouette of painted fittings. Stretching
// that mask under a real rack can leave torn shapes in an open window.
// On fitted fronts, read each pane as a whole. Keep closed curtains and
// lit glass, and let the actual room show through the open panes.
export function fittedMask(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  const w = canvas.width = image.width, h = canvas.height = image.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  const mask = ctx.getImageData(0,0,w,h).data
  ctx.fillStyle = 'white'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle = 'black'
  // Same opening grid as tools/city/window_holes.py.
  for (let row=0; row<7; row++) {
    const y = .0263+row*.12516
    const top = Math.floor(h*(y+.09*.0663)), bottom = Math.floor(h*(y+.93*.0663))
    for (let bay=0; bay<4; bay++) for (let pane=0; pane<4; pane++) {
      const x = .0147+bay*.25+pane*.2126/4
      const left = Math.floor(w*(x+.1*.2126/4)), right = Math.floor(w*(x+.9*.2126/4))
      let open = 0
      for (let j=top; j<bottom; j++) for (let i=left; i<right; i++) if (mask[4*(j*w+i)+1]<128) open++
      const width = right-left, height = bottom-top
      if (open > .45*width*height) ctx.fillRect(left,top,width,height)
    }
  }
  return canvas
}

// The box centres were read from 337-wide studies. The others are window
// indices. One short, clear stretch of plaster per painting is measured on
// its 384 x 672 grid. The shared street and background paintings stay intact.
const painted = appliances.map(({cases,header,band},i) => ({
  lower:cases.map((xs,tile) => new Set([...xs.map(x => Math.floor(x*4/337)),
    ...laundry[i].filter(([t]) => t===tile).map(([,bay]) => bay)])),
  header,band
}))

const joinery = ['#514e46','#536059','#3e524d','#604d44'].map(tint => new T.Color(tint))
const lip = new T.Color('#9d907f')

export type Aperture = Pick<WindowUnit,'at'|'out'|'size'|'y'>

// A doorway can straddle two painted storey groups. Trim each group to the
// part of the same world-space opening that it crosses.
function openings(rows: Aperture[], ax: number, az: number, bx: number, bz: number, lo: number, hi: number) {
  const span = Math.hypot(bx-ax,bz-az), dx = (bx-ax)/span, dz = (bz-az)/span
  const holes: { l: number, r: number, b: number, t: number }[] = []
  for (const { at:[x,z], out:[nx,nz], size:[w,h], y } of rows) {
    if (y+h/2 <= lo || y-h/2 >= hi || nx*dz-nz*dx < .99999) continue
    if (Math.abs((x-ax)*dz-(z-az)*dx) > .001) continue
    const u = (x-ax)*dx+(z-az)*dz
    if (u-w/2 >= 0 && u+w/2 <= span) holes.push({ l:u-w/2, r:u+w/2, b:y-h/2, t:y+h/2 })
  }
  return holes.sort((a,b) => a.l-b.l)
}

// Keep the original texture coordinates and shading across the cuts. A unit
// spans the pane in both detail levels, even when raised trim is hidden.
export function panel(surface: Surface, rows: Aperture[] | undefined, ax: number, az: number, bx: number, bz: number,
  lo: number, hi: number, paint: T.Color, width: number, v0: number, v1: number, height: number, painting: number) {
  const shade = (y: number) => .64+.36*y/height
  if (!rows) return surface.side(ax,az,bx,bz,lo,hi,paint,width,v0,v1,shade(lo),shade(hi))
  const span = Math.hypot(bx-ax,bz-az)
  const dx = (bx-ax)/span, dz = (bz-az)/span
  const holes = openings(rows,ax,az,bx,bz,lo,hi)
  const altitude = (uv: number) => lo+(uv-v0)*(hi-lo)/(v1-v0)
  const guide = painted[painting]
  const [left,top,right,foot] = guide.band
  const pitch = width/4
  // Use the same UVs for the colour and the opening mask. A full strip from
  // sill to lintel avoids rectangular repairs behind the projecting fittings.
  // Alternate the direction across bays so the edges of the plaster meet.
  for (let bay=0; bay<4; bay++) {
    const start = pitch*bay, end = Math.min(span,start+pitch)
    if (end-start<.0001) break
    function strip(low: number, high: number, sx: number, sy: number, ex: number, ey: number) {
      const b = altitude(low), t = altitude(high)
      const bottom = Math.max(lo,b), cap = Math.min(hi,t)
      if (bottom>=cap) return
      const u = (x: number) => sx+(ex-sx)*(x-start)/pitch
      const v = (y: number) => sy+(ey-sy)*(y-b)/(t-b)
      const cuts = holes.filter(c => c.l<end && c.r>start && c.b<cap && c.t>bottom)
      const levels = [bottom,...cuts.flatMap(c => [c.b,c.t]).filter(y => y>bottom && y<cap),cap].sort((a,b) => a-b)
      for (let i=1; i<levels.length; i++) {
        const a = levels[i-1], h = levels[i]
        const draw = (l: number, r: number) => {
          if (r>l) surface.side(ax+dx*l,az+dz*l,ax+dx*r,az+dz*r,a,h,paint,pitch/(ex-sx),v(a),v(h),shade(a),shade(h),u(l))
        }
        let x = start
        for (const c of cuts) if (c.b<h && c.t>a) {
          draw(x,c.l)
          x = c.r
        }
        draw(x,end)
      }
    }
    for (let tile=0; tile<=6; tile++) {
      const head = 1-.0263-tile*.12516, sill = head-.0663
      if (head<=v0 || sill-.12516>=v1) continue
      // A clean part of this window keeps its own bars, light and curtains.
      const lintel = guide.header[tile].includes(String(bay)) ? .021 : 0
      const rail = guide.lower[tile].has(bay) ? .028 : 0
      strip(sill,head,bay/4,sill+rail,(bay+1)/4,head-lintel)
      const [x0,x1] = bay%2 ? [right,left] : [left,right]
      strip(head-.12516,sill,x0/384,1-foot/672,x1/384,1-top/672)
    }
  }
}

export function frames(surface: Surface, ax: number, az: number, dx: number, dz: number,
  base: number, rise: number, count: number, rows: number, seed: number, cuts: Aperture[]) {
  const pitch = Math.hypot(dx,dz)
  const holes = openings(cuts,ax,az,ax+count*dx,az+count*dz,base,base+rows*rise)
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
      for (const y of [low+.018,top-.018]) {
        const rail = (a: number, b: number) => {
          if (b-a>.0001) surface.member(point(a,y),point(b,y),normal,.036,.082,paint,1)
        }
        let last = l
        for (const c of holes) if (c.b<y && y<c.t && c.l<r*pitch && c.r>l*pitch) {
          rail(last,c.l/pitch)
          last = c.r/pitch
        }
        rail(last,r)
      }
      surface.member(point(l,top+.03,.04),point(r,top+.03,.04),normal,.053,.146,lip,1)
    }
  }
}
