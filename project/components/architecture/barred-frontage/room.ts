import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The association's office behind the frontage window, by one tube: a red banner, framed certificates, a clock and
// shelves of files, a desk with two round-backed chairs behind it. It is one flat sheet with no lamp: each point
// follows the line of sight into a virtual box, so the walls, floor, desk and chairs shift as the walker moves.
// The desk pedestals and the file cabinet have sides as well as fronts, so a slanting look finds them solid.
// All of it is invented.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

// The box, in window widths and heights: wider and lower than the opening, so a slanting look finds its sides.
const X0 = -.14, X1 = 1.14, Y0 = -.5, Y1 = 1.12
// Metres from the glass to the back wall.
const DEEP = .5
// Where the tube hangs and the desk and chairs stand, as parts of that depth, and the height of the desk top.
const TUBE = .24, FRONT = .34, BACK = .46, CHAIRS = .68, TOP = .2
// The cabinet stands out from the back wall: where its front is, and its sides and ends in window measures.
const CAB = .76, CAB_L = .77, CAB_R = 1.1, CAB_LOW = .06, CAB_HIGH = .92

type Ctx = CanvasRenderingContext2D
const CW = 384, CH = 320

// Six pictures on one sheet: back wall, desk front, chairs and cabinet; side wall, boards, ceiling.
function pictures(seed: number) {
  return canvasMap(CW * 3, CH * 2, c => {
    const q = random(seed)
    const speck = (n: number) => { for (let i = 0; i < n; i++) { c.fillStyle = q() < .6 ? 'rgba(30,24,14,.22)' : 'rgba(236,230,204,.12)'; c.fillRect(q() * CW, q() * CH, 1 + q() * 2, 1 + q() * 2) } }
    const stain = (n: number, rgb: string, a: number) => {
      for (let i = 0; i < n; i++) {
        const x = q() * CW, y = q() * CH, R = 8 + q() * q() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, `rgba(${rgb},${a * (.4 + q() * .6)})`); g.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
    }
    const cell = (col: number, row: number, draw: () => void) => {
      c.save(); c.translate(col * CW, row * CH); c.beginPath(); c.rect(0, 0, CW, CH); c.clip(); draw(); c.restore()
    }
    // Window measures on the cells that face the glass: u rightwards and v upwards from its lower left corner.
    const X = (u: number) => (u - X0) / (X1 - X0) * CW, Y = (v: number) => (Y1 - v) / (Y1 - Y0) * CH
    const rect = (u0: number, u1: number, v0: number, v1: number, fill: string) => { c.fillStyle = fill; c.fillRect(X(u0), Y(v1), X(u1) - X(u0), Y(v0) - Y(v1)) }

    // The back wall: green distemper over a darker dado.
    cell(0, 0, () => {
      c.fillStyle = '#9aa084'; c.fillRect(0, 0, CW, CH)
      rect(X0, X1, Y0, .22, '#4f5a48'); rect(X0, X1, .22, .24, '#2c3028')
      stain(70, '70,62,34', .3); stain(20, '214,214,184', .18)
      // The banner sags a little from two nails, its cloth creased.
      c.fillStyle = '#842a20'; c.beginPath(); c.moveTo(X(.05), Y(.94)); c.quadraticCurveTo(X(.31), Y(.91), X(.57), Y(.94)); c.lineTo(X(.565), Y(.79)); c.quadraticCurveTo(X(.31), Y(.765), X(.055), Y(.79)); c.fill()
      for (let i = 0; i < 14; i++) rect(.06 + q() * .49, .065 + q() * .49, .79, .925, q() < .5 ? 'rgba(30,8,4,.2)' : 'rgba(255,170,130,.1)')
      c.fillStyle = '#d8b258'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + CH * .068 + 'px ' + han
      ;[...'\u5b88\u671b\u76f8\u52a9'].forEach((t, i) => c.fillText(t, X(.12 + i * .125), Y(.855)))
      // Certificates hung by hand, none quite level: a gold seal and lines of small writing under glass.
      for (let i = 0; i < 5; i++) {
        const w = (.082 + q() * .014) * CW / (X1 - X0), h = (.19 + q() * .03) * CH / (Y1 - Y0)
        c.save(); c.translate(X(.1 + i * .112), Y(.62 - (i % 2) * .035)); c.rotate((q() - .5) * .06)
        c.fillStyle = 'rgba(14,12,6,.45)'; c.fillRect(-w / 2 + 3, -h / 2 + 4, w, h)
        c.fillStyle = i % 3 ? '#3a2414' : '#6a5024'; c.fillRect(-w / 2, -h / 2, w, h)
        c.fillStyle = i % 2 ? '#cfc6a6' : '#d9d2bc'; c.fillRect(-w / 2 + 2.5, -h / 2 + 2.5, w - 5, h - 5)
        c.fillStyle = '#7a281c'; c.fillRect(-w * .28, -h * .34, w * .56, 2.5)
        c.fillStyle = 'rgba(40,30,20,.55)'; for (let k = -w * .3; k < w * .3; k += 3.6) for (let y = -h * .2; y < h * .2; y += 3.4) if (q() < .8) c.fillRect(k, y, 2, 2.2)
        c.fillStyle = i % 2 ? '#a8862c' : '#96301e'; c.beginPath(); c.arc(w * .18, h * .27, 3, 0, 7); c.fill()
        c.fillStyle = 'rgba(236,244,230,.13)'; c.beginPath(); c.moveTo(-w / 2, h * .1); c.lineTo(w * .1, -h / 2); c.lineTo(w * .34, -h / 2); c.lineTo(-w / 2, h * .34); c.fill()
        c.restore()
      }
      // A round clock in a brown case, numbered by ticks.
      const cx = X(.69), cy = Y(.76), R = CH * .062
      c.fillStyle = 'rgba(14,12,6,.45)'; c.beginPath(); c.arc(cx + 4, cy + 5, R, 0, 7); c.fill()
      c.fillStyle = '#35230f'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.fillStyle = '#d8d2bb'; c.beginPath(); c.arc(cx, cy, R * .8, 0, 7); c.fill()
      c.strokeStyle = '#201a10'; c.lineWidth = 1
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.beginPath(); c.moveTo(cx + Math.cos(a) * R * .62, cy + Math.sin(a) * R * .62); c.lineTo(cx + Math.cos(a) * R * .74, cy + Math.sin(a) * R * .74); c.stroke() }
      c.lineWidth = 2; c.beginPath(); c.moveTo(cx - R * .34, cy - R * .2); c.lineTo(cx, cy); c.lineTo(cx + R * .12, cy - R * .62); c.stroke()
      // A printed calendar under it.
      rect(.645, .735, .38, .62, '#c9bfa4'); rect(.645, .735, .53, .62, '#8c3a2a')
      for (let i = 0; i < 30; i++) rect(.654 + (i % 6) * .0125, .661 + (i % 6) * .0125, .49 - Math.floor(i / 6) * .022, .502 - Math.floor(i / 6) * .022, 'rgba(40,30,20,.65)')
      // The shadow the cabinet throws on the wall round it.
      rect(CAB_L - .025, X1, Y0, CAB_HIGH - .03, 'rgba(14,12,6,.4)')
      // The tube's wiring runs down to a switch.
      c.strokeStyle = 'rgba(20,18,12,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(.6), Y(Y1)); c.lineTo(X(.605), Y(.5)); c.stroke(); rect(.59, .62, .44, .5, '#c2bca6')
      speck(2200)
    })

    // The desk from the front: a lipped top, two drawer pedestals and the knee hole, standing clear of the floor.
    cell(1, 0, () => {
      rect(.07, .71, TOP - .05, TOP, '#5a3a1e'); rect(.07, .71, TOP - .008, TOP, '#a47c4c')
      for (const [u0, u1] of [[.09, .27], [.51, .69]]) {
        rect(u0, u1, -.4, TOP - .05, '#48301a'); rect(u0, u0 + .008, -.4, TOP - .05, '#6a4a2a')
        for (let v = .02; v > -.34; v -= .15) {
          rect(u0 + .018, u1 - .018, v, v + .11, '#3c2814'); rect(u0 + .018, u1 - .018, v + .1, v + .11, '#1c1208')
          rect((u0 + u1) / 2 - .022, (u0 + u1) / 2 + .022, v + .05, v + .072, '#9a8450')
        }
        rect(u0 + .01, u0 + .04, Y0, -.4, '#2e1e10'); rect(u1 - .04, u1 - .01, Y0, -.4, '#2e1e10')
      }
      rect(.27, .51, .05, TOP - .05, '#3e2a16')
      // A flask, cups and stacked papers stand on the top.
      rect(.14, .175, TOP, .37, '#8a3428'); rect(.146, .169, .37, .395, '#b8b4a4'); rect(.146, .152, TOP + .01, .36, 'rgba(255,220,200,.4)')
      for (const u of [.21, .245]) { rect(u, u + .024, TOP, TOP + .055, '#cfcabb'); rect(u, u + .024, TOP + .035, TOP + .043, '#4a5c74') }
      for (let k = 0; k < 7; k++) { const u = .5 + q() * .02; rect(u, u + .12, TOP + k * .012, TOP + (k + .7) * .012, k % 3 ? '#cfc7ac' : '#b0a484') }
    })

    // The chairs behind it: bent wood backs, open between the spindles.
    cell(2, 0, () => {
      c.lineCap = 'round'
      for (const u of [.19, .6]) {
        const bend = (w: number, high: number) => { c.beginPath(); c.moveTo(X(u - w), Y(Y0)); c.lineTo(X(u - w), Y(high - .14)); c.bezierCurveTo(X(u - w), Y(high + .045), X(u + w), Y(high + .045), X(u + w), Y(high - .14)); c.lineTo(X(u + w), Y(Y0)); c.stroke() }
        c.strokeStyle = '#3a2211'; c.lineWidth = 9; bend(.085, .5)
        c.lineWidth = 4; bend(.048, .43)
        for (const d of [-.016, .016]) { c.beginPath(); c.moveTo(X(u + d), Y(.4)); c.lineTo(X(u + d * .6), Y(.02)); c.stroke() }
        rect(u - .09, u + .09, 0, .045, '#321d0e')
        c.strokeStyle = 'rgba(214,170,112,.35)'; c.lineWidth = 2; bend(.09, .508)
      }
      // A tall open cabinet of files: leaning, uneven, labelled, with gaps.
      rect(.77, 1.1, .06, .92, '#2c1d10'); rect(.785, 1.085, .075, .9, '#140e08')
      for (let row = 0; row < 4; row++) {
        const foot = .085 + row * .205
        for (let u = .79; u < 1.06;) {
          const w = .016 + q() * .024, h = .11 + q() * .06, lean = q() < .12 ? (q() - .5) * .5 : (q() - .5) * .05
          if (q() > .1) {
            c.save(); c.translate(X(u + w / 2), Y(foot)); c.rotate(lean)
            const W = w * CW / (X1 - X0), H = h * CH / (Y1 - Y0)
            c.fillStyle = ['#7a6c48', '#41544a', '#7e4a34', '#a0946e', '#343d50', '#6a5a3a'][Math.floor(q() * 6)]; c.fillRect(-W / 2, -H, W - 1, H)
            c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(W / 2 - 3, -H, 2, H)
            c.fillStyle = 'rgba(214,206,176,.75)'; c.fillRect(-W * .3, -H * .72, W * .5, H * .2)
            c.restore()
          }
          u += w + .003
        }
        rect(.785, 1.085, foot - .022, foot, '#4a321c'); rect(.785, 1.085, foot - .004, foot, 'rgba(230,200,150,.25)')
      }
    })

    // A side wall, glass edge at the left: limewash, the dado, pasted lists and a coat on a hook.
    cell(0, 1, () => {
      c.fillStyle = '#8b9078'; c.fillRect(0, 0, CW, CH)
      const h = (v: number) => Y(v)
      c.fillStyle = '#48523f'; c.fillRect(0, h(.22), CW, CH - h(.22))
      stain(60, '56,48,26', .35)
      for (let i = 0; i < 3; i++) {
        const x = CW * (.14 + i * .25), y = h(.84 - q() * .1), w = CW * .15, t = CH * .17
        c.fillStyle = ['#cbc3a6', '#c49a86', '#bfae7c'][i]; c.fillRect(x, y, w, t)
        c.fillStyle = 'rgba(34,24,14,.6)'; for (let a = x + 5; a < x + w - 4; a += 6) for (let b = y + 6; b < y + t - 6; b += 5) if (q() < .75) c.fillRect(a, b, 2.5, 3)
      }
      const shape = (fill: string, points: number[][]) => { c.fillStyle = fill; c.beginPath(); for (const [x, v] of points) c.lineTo(CW * x, h(v)); c.fill() }
      c.fillStyle = '#3a2a18'; c.fillRect(CW * .66, h(.73), CW * .34, 6)
      shape('#2b3038', [[.83, .69], [.87, .69], [.95, .62], [.99, .28], [.94, .27], [.92, .46], [.93, .08], [.85, .05], [.76, .09], [.78, .46], [.75, .29], [.71, .31], [.75, .62]])
      shape('#7c7a70', [[.82, .68], [.85, .56], [.88, .68]])
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2.5; for (const [a, b] of [[.79, .8], [.85, .855], [.91, .9]]) { c.beginPath(); c.moveTo(CW * a, h(.5)); c.quadraticCurveTo(CW * (a + .025), h(.3), CW * b, h(.09)); c.stroke() }
      c.strokeStyle = '#1a140c'; c.lineWidth = 2; c.beginPath(); c.arc(CW * .85, h(.705), 5, 3.14, 6.8); c.stroke()
      speck(1800)
    })

    // Worn boards, for the floor and the desk top.
    cell(1, 1, () => {
      c.fillStyle = '#6a4a2a'; c.fillRect(0, 0, CW, CH)
      for (let x = 0; x < CW; x += 32) {
        c.fillStyle = `rgba(${q() < .5 ? '20,10,4' : '190,150,100'},${q() * .2})`; c.fillRect(x, 0, 31, CH)
        c.fillStyle = 'rgba(16,10,4,.7)'; c.fillRect(x + 31, 0, 1.5, CH)
        for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(30,18,8,.3)'; c.fillRect(x + q() * 30, q() * CH, 1, 10 + q() * 60) }
      }
      stain(30, '18,12,6', .5); speck(1200)
    })

    // The ceiling, browned over the tube.
    cell(2, 1, () => {
      c.fillStyle = '#8e8a74'; c.fillRect(0, 0, CW, CH)
      stain(60, '64,48,22', .45); speck(1000)
      c.fillStyle = '#3a3226'; for (const x of [.24, .72]) c.fillRect(CW * x, 0, CW * .05, CH)
    })
  })
}

const trace = `
  uniform float roomDeep;
  varying vec3 roomAt;
  // Picture (col, row) of the sheet at p, kept clear of its neighbours.
  vec2 roomCell(vec2 p, float col, float row) {
    p = clamp(p, vec2(.006), vec2(.994));
    return vec2((col + p.x) / 3., (1. - row + p.y) / 2.);
  }
`

// The sheet the line of sight finds, and how much light reaches that point.
const march = `
  vec2 seenUv; float seenLight, seenTube = 0., seenTrough = 0.;
  {
    vec3 dpx = dFdx(roomAt), dpy = dFdy(roomAt);
    vec2 dux = dFdx(vMapUv), duy = dFdy(vMapUv);
    vec3 n = normalize(cross(dpx, dpy)), ray = normalize(roomAt - cameraPosition);
    vec3 px = cross(dpy, n), py = cross(n, dpx);
    float area = dot(dpx, px);
    // How far across the window the ray slides by the time it is at the back wall.
    vec2 slide = (dux * dot(px, ray) + duy * dot(py, ray)) / area * roomDeep / max(-dot(ray, n), .08);
    slide = sign(slide) * max(abs(slide), vec2(1e-5));
    vec2 low = vec2(${X0}, ${Y0}), high = vec2(${X1}, ${Y1}), size = high - low, from = vMapUv;
    vec2 reach = (mix(low, high, step(0., slide)) - from) / slide;
    float t = min(1., min(reach.x, reach.y));
    vec2 hit = from + slide * t;
    vec2 norm = (hit - low) / size;
    float col = 0., row = 0.;
    vec2 at = norm;
    if (t < 1.) {
      row = 1.;
      if (reach.x < reach.y) at = vec2(t, norm.y);
      else { col = slide.y < 0. ? 1. : 2.; at = vec2(norm.x, t); }
    }
    // Corners and the far end of the room lie in shade.
    vec2 edge = min(norm, 1. - norm) * size;
    float near = t < 1. ? (reach.x < reach.y ? min(edge.y, (1. - t) * .7) : min(edge.x, (1. - t) * .7)) : min(edge.x, edge.y);
    seenLight = mix(.5, 1., smoothstep(0., .22, near));
    // A side of something solid: where the line of sight crosses u between two depths and two heights. The
    // boards, darkened, serve for its old timber.
    #define SIDE(u, deepFrom, deepTo, vLow, vHigh, shade) { \
      float s = (u - from.x) / slide.x, v = from.y + slide.y * s; \
      if (s > deepFrom && s < min(t, deepTo) && v > vLow && v < vHigh) { \
        col = 1.; row = 1.; at = vec2((s - deepFrom) / (deepTo - deepFrom) * .5, v); t = s; seenLight = shade; } }
    // The cabinet: its front, then the one side that faces the eye.
    vec2 p = (from + slide * ${CAB} - low) / size;
    vec2 q = from + slide * ${CAB};
    if (${CAB} < t && q.x > ${CAB_L} && q.x < ${CAB_R} && q.y > ${CAB_LOW} && q.y < ${CAB_HIGH}) { col = 2.; row = 0.; at = p; t = ${CAB}; seenLight = .92; }
    if (slide.x > 0.) SIDE(${CAB_L}, ${CAB}, 1., ${CAB_LOW}, ${CAB_HIGH}, .55)
    // The chairs, then the desk in front of them, then its top: each nearer one covers what is behind.
    p = (from + slide * ${CHAIRS} - low) / size;
    q = from + slide * ${CHAIRS};
    if (${CHAIRS} < t && q.x < ${CAB_L} - .02 && p == clamp(p, 0., 1.) && textureGrad(map, roomCell(p, 2., 0.), dux / 4., duy / 4.).a > .5) { col = 2.; row = 0.; at = p; t = ${CHAIRS}; seenLight = .8; }
    p = (from + slide * ${FRONT} - low) / size;
    if (${FRONT} < t && p == clamp(p, 0., 1.) && textureGrad(map, roomCell(p, 1., 0.), dux / 4., duy / 4.).a > .5) { col = 1.; row = 0.; at = p; t = ${FRONT}; seenLight = .9; }
    // The two drawer pedestals run back under the top: whichever cheek faces the eye.
    if (slide.x > 0.) { SIDE(.09, ${FRONT}, ${BACK}, ${Y0}, ${TOP - .05}, .6) SIDE(.51, ${FRONT}, ${BACK}, ${Y0}, ${TOP - .05}, .4) }
    else { SIDE(.27, ${FRONT}, ${BACK}, ${Y0}, ${TOP - .05}, .4) SIDE(.69, ${FRONT}, ${BACK}, ${Y0}, ${TOP - .05}, .6) }
    float top = (${TOP} - from.y) / slide.y;
    float across = from.x + slide.x * top;
    if (slide.y < 0. && top > ${FRONT} && top < min(t, ${BACK}) && across > .07 && across < .71) {
      col = 1.; row = 1.; at = vec2(across * 1.3, (top - ${FRONT}) * 2.); t = top; seenLight = 1.25;
    }
    // Shadow of the head and jambs on whatever stands just inside.
    seenLight *= 1. - .5 * smoothstep(.72, 1.05, from.y + slide.y * t * .4) - .3 * (1. - smoothstep(0., .1, from.x + slide.x * t * .4));
    // The tube hangs left of the middle, high and near the glass.
    seenLight *= 1.15 - .45 * smoothstep(.1, 1.1, length(vec3((hit - vec2(.4, .95)) * vec2(1., .7), t * .7)));
    seenUv = roomCell(at, col, row);
    // The tube in its tin trough, on two chains from the ceiling.
    vec2 lamp = from + slide * ${TUBE};
    if (${TUBE} < t) {
      float soft = fwidth(lamp.y) + .002;
      float run = step(.17, lamp.x) * step(lamp.x, .56);
      seenTube = run * (1. - smoothstep(.014 - soft, .014 + soft, abs(lamp.y - .985)));
      float chain = step(.98, lamp.y) * (1. - step(.004, min(abs(lamp.x - .21), abs(lamp.x - .52))));
      seenTrough = max(step(.155, lamp.x) * step(lamp.x, .575) * (1. - smoothstep(.02 - soft, .02 + soft, abs(lamp.y - 1.018))), chain);
    }
  }
`

/** The office seen through a window \`wide\` by \`high\`, its sheet centred on the origin and facing +z. */
export function officeView(wide: number, high: number, seed: number) {
  const map = pictures(seed)
  // Neighbouring pictures would bleed into one another in the smaller copies of the sheet.
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const finish = new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .3, roughness: .8 })
  const uniforms = { roomDeep: { value: DEEP } }
  finish.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 roomAt;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      roomAt = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    // The pictures are read where the ray ends. The includes stay, so weathering and baking can still hook them.
    shader.fragmentShader = trace + shader.fragmentShader.replace('#include <map_fragment>', `${march}
      #define vMapUv seenUv
      #define vEmissiveMapUv seenUv
      #include <map_fragment>
      diffuseColor.rgb *= seenLight * (1. - seenTube); diffuseColor.a = 1.;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .075, .06), seenTrough);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance *= seenLight * (1. - seenTrough);
      totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.5, .56, .44), seenTube);`)
  }
  finish.customProgramCacheKey = () => 'office-view'
  return new T.Mesh(new T.PlaneGeometry(wide, high), finish)
}
