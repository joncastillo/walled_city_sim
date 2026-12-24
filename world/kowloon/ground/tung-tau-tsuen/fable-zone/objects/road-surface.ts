import * as T from 'three'
import { Bag, random, type Rect } from './lot-9-kit'
import { cast, laid, mark, roadPaints, type RoadPaints } from './road-surface-paint'

// What lies on the carriageway of the zone: 28 m of road, 12 m between kerbs, about the origin (x -14 to 14 along the
// road, z -6 at the estate kerb to z 6 at the city kerb). Everything is within 1 cm of y 0. Traffic keeps left, so
// the northern half (z below 0) runs east. The crossing lines up with the refuge island at x 8.8.
// Copied from the brief's reading of the junction photographs: a zebra crossing, yellow lines at both kerbs.
// Invented: where each patch, stain, grating and cover lies, the broken centre line, the stop lines.
const KERB = 6, CROSSING = { from: 7.5, to: 10.3 }
// The two gully gratings in the kerb channels: [x, z].
const GULLIES: [number, number][] = [[-8.2, KERB - .26], [5.3, -KERB + .26]]

// One flat piece of a drawing, laid on the road: w along the road, d across it, turned by `spin` about the vertical.
function lay(b: Bag, m: T.Material, [rx, ry, rw, rh]: Rect, x: number, z: number, w: number, d: number, y: number, spin = 0, tint = '#ffffff') {
  const map = (m as T.MeshStandardMaterial).map!.image as { width: number, height: number }
  const geo = new T.PlaneGeometry(w, d), uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / map.width, 1 - (ry + (1 - uv.getY(i)) * rh) / map.height)
  b.put(m, geo, { at: [x, y, z], turn: [-Math.PI / 2, 0, spin], tint, fixedUV: true })
}

// The same piece with real relief: it rises from its edges into a lumpy crown `high` metres up, as a hand-laid patch
// stands proud of the road, with hollows where the fill has settled. Cells are about 7 cm.
export function mound(b: Bag, m: T.Material, [rx, ry, rw, rh]: Rect, x: number, z: number, w: number, d: number, y: number, spin: number, high: number, lump: number, seed: number, rim = .045, tint = '#ffffff') {
  const map = (m as T.MeshStandardMaterial).map!.image as { width: number, height: number }
  // Rows and columns of points: close together round the edge, where the lip of the patch rises, then about 7 cm apart.
  const stops = (long: number) => { const n = Math.max(2, Math.ceil((long - 2 * rim) / .07)), out = [0, rim * .3]; for (let i = 0; i <= n; i++) out.push(rim + (long - 2 * rim) * i / n); return [...out, long - rim * .3, long].map(v => v - long / 2) }
  const xs = stops(w), zs = stops(d), geo = new T.PlaneGeometry(w, d, xs.length - 1, zs.length - 1), uv = geo.getAttribute('uv'), at = geo.getAttribute('position')
  // Smooth noise from a grid of fixed random heights, about `size` metres between knots.
  const knot = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v) }
  const noise = (px: number, pz: number, size: number) => {
    const fx = px / size + 40, fz = pz / size + 40, i = Math.floor(fx), j = Math.floor(fz), ease = (t: number) => t * t * (3 - 2 * t), u = ease(fx - i), v = ease(fz - j)
    return (knot(i, j) * (1 - u) + knot(i + 1, j) * u) * (1 - v) + (knot(i, j + 1) * (1 - u) + knot(i + 1, j + 1) * u) * v
  }
  for (let i = 0; i < uv.count; i++) {
    const px = xs[i % xs.length], pz = -zs[Math.floor(i / xs.length)], edge = Math.min(w / 2 - Math.abs(px), d / 2 - Math.abs(pz)), rise = Math.min(1, Math.max(0, edge - rim * .3) / (rim * .7))
    at.setXYZ(i, px, pz, rise * rise * (3 - 2 * rise) * (high + lump * (noise(px, pz, .22) * .65 + noise(px, pz, .08) * .35 - .5) * 2))
    uv.setXY(i, (rx + (px / w + .5) * rw) / map.width, 1 - (ry + (.5 - pz / d) * rh) / map.height)
  }
  geo.computeVertexNormals()
  b.put(m, geo, { at: [x, y, z], turn: [-Math.PI / 2, 0, spin], tint, fixedUV: true })
}

// Trenches dug for pipes and cables and filled again, each in its own batch of material.
function trenches(b: Bag, p: RoadPaints) {
  // Joints between the widths the road was paved in, and one across it where a day's work ended.
  for (let i = 0; i < 4; i++) { lay(b, p.laid, laid.seam, -10.5 + i * 7, 2.95, 7, .12, .0024, i % 2 ? Math.PI : 0); if (i < 3) lay(b, p.laid, laid.seam, -10.5 + i * 7, -3.05, 7, .12, .0024, i % 2 ? 0 : Math.PI) }
  lay(b, p.laid, laid.seam, -12.6, 0, 11.6, .12, .0024, Math.PI / 2)
  // The trenches were cut later, through those joints.
  mound(b, p.laid, laid.dark, -7.6, 4.1, 9.2, .75, .002, 0, .0034, .0022, 1)
  mound(b, p.laid, laid.cross, -5.4, -2.3, 7.2, .7, .0022, Math.PI / 2 + .02, .0028, .0026, 2)
  mound(b, p.laid, laid.square, 2.6, -2.7, 1.5, 1.3, .002, .04, .0046, .0034, 3)
  mound(b, p.laid, laid.grey, 3.4, 2.2, 6.4, .62, .002, -.03, .003, .002, 4)
  mound(b, p.laid, laid.pale, 12.3, -3.6, 2.6, .9, .002, Math.PI / 2, .0036, .0026, 5)
  mound(b, p.laid, laid.dark, -11.6, -4.9, 3.4, .6, .0021, Math.PI, .003, .0024, 6)
}

// Rubbish pressed flat into the road by wheels.
function litter(b: Bag, p: RoadPaints) {
  lay(b, p.laid, laid.paper, 1.4, 4.9, .42, .34, .0045, .5); lay(b, p.laid, laid.paper, -12.2, -5.2, .42, .34, .0045, 2.1)
  // A crushed can keeps some body: 6 mm of folded tin. A flattened carton has the thickness of its board.
  const cans: [number, number, number][] = [[-4.1, 5.5, 1.1], [6.4, -5.45, .2], [11.8, 5.2, 2.6]]
  cans.forEach(([x, z, spin], i) => mound(b, p.laid, laid.can, x, z, .09, .12, .0046, spin, .004, .0028, 20 + i, .03))
  mound(b, p.laid, laid.board, 9.6, -5.3, .5, .36, .0045, .3, .003, .0012, 30, .05); mound(b, p.laid, laid.board, -9.9, 5.25, .4, .3, .0045, 1.9, .003, .0012, 31, .05)
}

// Loose stone: chips shed by the worn surface and the trench fills, swept by wheels into the channels and left lying
// round each patch and the crazed places. Each is a real stone 4 to 10 mm across.
function grit(b: Bag, p: RoadPaints) {
  const r = random(41), stones: { p: [number, number, number], turn: number, tint: string, size: [number, number, number] }[] = []
  const tints = ['#3c3b3a', '#4a4844', '#57544e', '#2f2f30', '#6a665c']
  const drop = (x: number, z: number) => {
    if (Math.abs(x) > 13.9 || Math.abs(z) > KERB - .03) return
    const s = .004 + r() * r() * .007, flat = .45 + r() * .3
    stones.push({ p: [x, .0034 + s * flat * .45, z], turn: r() * 6.3, tint: tints[Math.floor(r() * tints.length)], size: [s * (.8 + r() * .5), s * flat, s] })
  }
  // Thick in the channels, thinning toward the wheel line.
  for (let i = 0; i < 520; i++) { const side = r() < .5 ? 1 : -1; drop(-13.9 + r() * 27.8, side * (KERB - .04 - r() * r() * .7)) }
  // Round the places that shed them: [x, z, spread along, spread across, how many].
  const sources: [number, number, number, number, number][] = [[-7.6, 4.1, 4.8, .5, 70], [-5.4, -2.3, .5, 3.7, 60], [2.6, -2.7, .9, .8, 50], [3.4, 2.2, 3.3, .45, 50], [12.3, -3.6, .6, 1.4, 40], [-11.6, -4.9, 1.8, .45, 30], [-1.2, 3.1, 1.1, .9, 60], [6.1, -1.5, .8, .8, 40]]
  for (const [x, z, sx, sz, n] of sources) for (let i = 0; i < n; i++) drop(x + (r() + r() - 1) * sx, z + (r() + r() - 1) * sz)
  b.many(p.iron, inAtlas(new T.OctahedronGeometry(.5, 0), cast.plain), stones)
}

// Dirt, wear and cracks under the paint.
function soiling(b: Bag, p: RoadPaints) {
  const r = random(5)
  // The channel along each kerb, in lengths of 3.5 m.
  for (let i = 0; i < 8; i++) { const x = -12.25 + i * 3.5; lay(b, p.marks, mark.channel, x, KERB - .32, 3.5, .64, .003); lay(b, p.marks, mark.channel, x, -KERB + .32, 3.5, .64, .003, Math.PI) }
  // Wheel tracks: two to a lane, four lanes.
  for (const z of [-4.9, -3.3, -2.2, -.7, .7, 2.2, 3.3, 4.9]) for (let i = 0; i < 4; i++) lay(b, p.marks, mark.track, -10.5 + i * 7, z, 7, .62, .0032, i % 2 ? Math.PI : 0)
  // Oil where vehicles stand in the kerb lanes, heaviest under the parked van and the lorry.
  const drops: [number, number, number][] = [[-4.6, -4.5, 1.5], [-3.4, -4.7, 1.1], [3.2, 4.6, 1.6], [4.6, 4.4, 1.0], [-10.2, 4.7, 1.2], [-11.5, -4.4, .9], [0.6, -4.6, .8], [8.2, 4.8, .7], [-7.3, 4.5, .8], [12.6, -4.6, 1.0]]
  drops.forEach(([x, z, size], i) => lay(b, p.marks, mark.oil[i % 3], x, z, size, size * (.8 + r() * .3), .0034, r() * 6))
  // Crazing where the base has failed, and long cracks wandering down the lanes.
  lay(b, p.marks, mark.crazed, -1.2, 3.1, 2.2, 1.8, .0036, .3); lay(b, p.marks, mark.crazed, 6.1, -1.5, 1.6, 1.5, .0036, 2)
  lay(b, p.marks, mark.longCracks, -9.5, -1.4, 4.4, 3.2, .0036, .2); lay(b, p.marks, mark.longCracks, 4.2, .9, 5.2, 2.4, .0036, 3.3); lay(b, p.marks, mark.longCracks, 11.4, 2.6, 3.6, 3, .0036, 1.2)
  // Rubber left by braking before the crossing, in each direction.
  lay(b, p.marks, mark.scuff, 5.2, -2.7, 4.2, 1.3, .0037); lay(b, p.marks, mark.scuff, 12.6, 2.9, 4.0, 1.2, .0037, Math.PI)
}

function paintwork(b: Bag, p: RoadPaints) {
  const r = random(8)
  // Yellow lines 0.3 m off each kerb, double on the city side toward the junction, broken off at the crossing.
  const yellow = (z: number, from: number, to: number) => {
    // Lengths of line between the gaps left for the crossing and for each gully.
    const gaps: [number, number][] = [[CROSSING.from - .9, CROSSING.to + .9], ...GULLIES.filter(g => Math.abs(g[1] - z) < .3).map(g => [g[0] - .36, g[0] + .36] as [number, number])]
    const cuts = [from, ...gaps.flat().filter(x => x > from && x < to).sort((a, c) => a - c), to]
    for (let k = 0; k < cuts.length - 1; k += 2) for (let x = cuts[k]; x < cuts[k + 1] - .01; x += 2.5) {
      const long = Math.min(2.5, cuts[k + 1] - x)
      lay(b, p.marks, r() < .5 ? mark.yellow : mark.yellowB, x + long / 2, z, long, .1, .005, z > 0 ? 0 : Math.PI)
    }
  }
  yellow(KERB - .3, -14, 14); yellow(KERB - .48, -1.5, 14); yellow(-KERB + .3, -14, 14)
  // The zebra crossing: bars 0.6 m wide with 0.6 m between, left out where the refuge island stands.
  for (let i = 0; i < 10; i++) {
    const z = -5.4 + i * 1.2
    if (Math.abs(z) < .7) continue
    const worn = [-4.9, -3.3, -2.2, 2.2, 3.3, 4.9].some(track => Math.abs(track - z) < .45)
    lay(b, p.marks, worn ? mark.barWorn : mark.barSound, (CROSSING.from + CROSSING.to) / 2, z, CROSSING.to - CROSSING.from, .6, .005, i % 2 ? Math.PI : 0)
  }
  // Stop lines before the crossing, one for each direction, and a broken centre line up to the island.
  lay(b, p.marks, mark.barSound, CROSSING.from - 1.1, -3, 5.4, .3, .005, Math.PI / 2); lay(b, p.marks, mark.barWorn, CROSSING.to + 1.1, 3, 5.4, .3, .005, -Math.PI / 2)
  for (let x = -13; x < 5; x += 6) lay(b, p.marks, mark.white, x + 1, 0, 2, .1, .005, r() < .5 ? Math.PI : 0)
}

// Fit a shape's drawing coordinates to one rectangle of the iron drawing (1024 by 512).
function inAtlas(geo: T.BufferGeometry, [rx, ry, rw, rh]: Rect) { const uv = geo.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / 1024, 1 - (ry + (1 - uv.getY(i)) * rh) / 512); return geo }

// The pit under a grating, seen in true depth though nothing may be cut below the road. The flat sheet under the bars
// is drawn by following each line of sight down from it: first past the sides of the deep cast bars (35 mm), then to
// the brick wall of the gully pot or to the silt and leaves on its floor 0.32 m down. So the view into the slots
// shifts as the walker moves, as it does over a real drain. Slot positions match the bars built in grating().
function pit(p: RoadPaints, x: number, z: number, w: number, d: number) {
  const m = new T.MeshBasicMaterial({ map: p.iron.map })
  m.name = 'road-pit'; m.userData.order = 3
  const [rx, ry, rw, rh] = cast.pit
  m.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 pitAt;\nvarying vec3 pitRay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npitAt = position;\npitRay = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 pitAt;\nvarying vec3 pitRay;')
      .replace('#include <map_fragment>', `
        vec3 ray = normalize(pitRay); ray.z = min(ray.z, -.02);
        // The slot this point lies in: between two bars along x, on one side of the cross bar along y.
        float lo = pitAt.x < -.237 ? -.26 : pitAt.x > .239 ? .239 : -.213 + floor((pitAt.x + .225) / .0565) * .0565;
        float hi = pitAt.x < -.237 ? -.237 : pitAt.x > .239 ? .26 : lo + .0325;
        float near = pitAt.y > 0. ? .01 : -.185, far = pitAt.y > 0. ? .185 : -.01;
        float tx = ((ray.x > 0. ? hi : lo) - pitAt.x) / (abs(ray.x) < 1e-5 ? 1e-5 : ray.x);
        float ty = ((ray.y > 0. ? far : near) - pitAt.y) / (abs(ray.y) < 1e-5 ? 1e-5 : ray.y);
        float tBar = min(tx, ty), deep = -ray.z * tBar;
        vec3 seen;
        if (deep < .035) {
          // The side of a bar: rusty iron, darker the further down, with a scale of rust that follows the bar.
          vec3 at = pitAt + ray * tBar;
          float scale = fract(sin(dot(floor(at.xy * 160.), vec2(12.9898, 78.233))) * 43758.5453);
          seen = mix(vec3(.05, .042, .036), vec3(.06, .03, .016), scale * .7) * (1. - .85 * deep / .035) * (tx < ty ? .8 : 1.);
        } else {
          // Past the bars: the wall of the pot, or its floor.
          vec2 half_ = vec2(.29, .21);
          vec2 tw = ((sign(ray.xy) * half_) - pitAt.xy) / vec2(abs(ray.x) < 1e-5 ? 1e-5 : ray.x, abs(ray.y) < 1e-5 ? 1e-5 : ray.y);
          float tWall = min(tw.x, tw.y), tFloor = .32 / -ray.z;
          if (tFloor < tWall) {
            vec2 on = (pitAt.xy + ray.xy * tFloor) / (half_ * 2.) + .5;
            vec4 silt = texture2D(map, vec2((${rx}. + on.x * ${rw}.) / 1024., 1. - (${ry}. + (1. - on.y) * ${rh}.) / 512.));
            // Dimmer toward the walls, where less daylight falls through the slots.
            float open = smoothstep(0., .3, 1. - max(abs(on.x - .5), abs(on.y - .5)) * 2.);
            seen = silt.rgb * silt.rgb * (.3 + 1.1 * open);
          } else {
            vec3 at = pitAt + ray * tWall;
            float down = -at.z / .32, along = tw.x < tw.y ? at.y : at.x;
            // Brick courses 75 mm high, half bond, mortar washed dark; a tide mark of slime near the floor.
            float course = floor(-at.z / .075), joint = step(.9, fract(-at.z / .075)) + step(.94, fract(along / .215 + mod(course, 2.) * .5));
            vec3 brick = mix(vec3(.05, .034, .026), vec3(.03, .025, .022), fract(sin(course * 7.3 + floor(along / .215 + mod(course, 2.) * .5) * 3.1) * 91.7));
            seen = mix(brick, vec3(.008), min(1., joint)) * (1. - .82 * down) + vec3(.003, .008, .004) * smoothstep(.6, 1., down);
          }
        }
        diffuseColor.rgb = seen;`)
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(w - .04, d - .04).rotateZ(0), m)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, .004, z)
  return mesh
}

// A gully grating in the channel: frame and bars of cast iron standing a few millimetres proud, the pit dark below.
function grating(b: Bag, p: RoadPaints, x: number, z: number) {
  const w = .6, d = .45, iron = '#4a4540'
  lay(b, p.marks, mark.wet, x + .1, z, 1.9, 1.0, .0038)
  b.group.add(pit(p, x, z, w, d))
  const bar = (bx: number, bz: number, bw: number, bd: number, high: number) => {
    const geo = new T.BoxGeometry(bw, high, bd), uv = geo.getAttribute('uv'), [rx, ry, rw, rh] = cast.plain
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw * Math.min(1, bw / .6)) / 1024, 1 - (ry + uv.getY(i) * rh * Math.min(1, bd / .6)) / 512)
    b.put(p.iron, geo, { at: [x + bx, .0045 + high / 2, z + bz], tint: iron, fixedUV: true })
  }
  for (const s of [-1, 1]) { bar(0, s * (d / 2 - .02), w, .04, .0045); bar(s * (w / 2 - .02), 0, .04, d - .08, .0044) }
  for (let i = 0; i < 9; i++) bar(-w / 2 + .075 + i * .0565, 0, .024, d - .08, .004)
  bar(0, 0, w - .08, .02, .0036)
}

// A round cover in its frame and concrete collar, a little off square to the road.
function manhole(b: Bag, p: RoadPaints, x: number, z: number) {
  lay(b, p.iron, cast.collar, x, z, .9, .9, .004, .12)
  b.put(p.iron, inAtlas(new T.CylinderGeometry(.345, .35, .004, 40), cast.plain), { at: [x, .0048, z], tint: '#4a4540', fixedUV: true })
  b.put(p.iron, inAtlas(new T.CylinderGeometry(.305, .307, .003, 40), cast.cover), { at: [x, .0063, z], fixedUV: true })
  // The studs of the pattern stand up in real iron, each over its painted place: 30 pixels of the drawing apart,
  // every other row shifted half a step, left out under the name plate and outside the inner ring.
  const studs: { p: [number, number, number], tint: string }[] = [], scale = .305 / 256
  for (let gx = 0; gx < 512; gx += 30) for (let gy = 0; gy < 512; gy += 30) {
    const px = gx + (Math.floor(gy / 30) % 2) * 15 + 8 - 256, py = gy + 8 - 256
    if (Math.hypot(px, py) > 198 || (Math.abs(px) < 104 && Math.abs(py) < 46) || (Math.abs(Math.abs(px) - 150) < 22 && Math.abs(py) < 32)) continue
    studs.push({ p: [x - py * scale, .0078 + .0009, z + px * scale], tint: '#8d857a' })
  }
  b.many(p.iron, inAtlas(new T.BoxGeometry(16 * scale, .0018, 16 * scale), cast.plain), studs)
}

export function build(): T.Object3D {
  const b = new Bag(), p = roadPaints()
  trenches(b, p); soiling(b, p); paintwork(b, p); litter(b, p); grit(b, p)
  for (const [x, z] of GULLIES) grating(b, p, x, z)
  manhole(b, p, -1.6, 1.3)
  const g = b.finish()
  // Layers are drawn in the order they lie: patches and litter, then stains and paint, then iron.
  for (const child of g.children) child.renderOrder = ((child as T.Mesh).material as T.Material).userData.order as number
  g.name = 'road-surface'
  return g
}
