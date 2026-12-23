// Wear and wiring for the 3/F sewing workshop's room, laid over the shell's finishes (sewing-finish.ts).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sewingWindows } from './window-wear'
import { weather, weathered } from '../../../../components/architecture/b1-parts/weather'
import { scan } from '../../../../materials/scans'

// Old limewash under years of irons, cigarettes and leaks: flakes fallen in ragged patches to the grey screed, brown
// water rings, soot over the lamps and fans. The beams have rusted bars showing through their broken soffits.
const ceiling = `
  vec2 p = wearAt.xz;
  float beam = 1. - smoothstep(10.822, 10.832, wearAt.y);
  float ragged = wFbm(wearAt * 4.3 + 11.) + (wFbm(wearAt * 23.) - .5) * .2;
  float gone = smoothstep(.645, .652, ragged);
  float lip = smoothstep(.625, .643, ragged) * (1. - gone);
  float wobble = (wFbm(wearAt * 6.) - .5) * .26 + (wFbm(wearAt * 27.) - .5) * .05;
  vec3 leaks[4];
  leaks[0] = vec3(-7.6, 2.3, .55); leaks[1] = vec3(-3.1, 1.35, .42); leaks[2] = vec3(-5.6, .1, .24); leaks[3] = vec3(-2.3, -1.45, .33);
  float stain = 0., rim = 0.;
  for (int i = 0; i < 4; i++) {
    float d = length((p - leaks[i].xy) * vec2(.8, 1.15)) + wobble, far = leaks[i].z;
    for (int k = 0; k < 3; k++) {
      float edge = far * (1. - .3 * float(k));
      stain += (1. - smoothstep(edge - .02, edge, d)) * .28;
      rim += smoothstep(edge - .03, edge - .006, d) * (1. - smoothstep(edge - .004, edge + .008, d)) * (.85 - .2 * float(k));
    }
  }
  vec2 hot[4];
  hot[0] = vec2(-5.55, -.83); hot[1] = vec2(-3.05, -.83); hot[2] = vec2(-4.25, -.73); hot[3] = vec2(-6.45, .57);
  float soot = 0.;
  for (int i = 0; i < 4; i++) soot = max(soot, 1. - smoothstep(.08, .85, length((p - hot[i]) * vec2(.65, 1.)) + wobble));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .18, .155) * (.7 + .6 * wFbm(wearAt * 37.)), gone);
  diffuseColor.rgb *= 1. + .4 * lip;
  diffuseColor.rgb *= mix(vec3(1.), vec3(.72, .53, .3), clamp(stain, 0., 1.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .055, .018), clamp(rim, 0., .85));
  diffuseColor.rgb *= 1. - .5 * soot;
  // Speckled mould in the north-west, where the air never moves.
  float mould = smoothstep(.62, .7, wNoise(wearAt * 46.)) * (1. - smoothstep(.2, 1.3, length(p - vec2(-8.3, -1.9)) + wobble * 2.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .03, .018), mould * .9);
  if (beam > .5) {
    float under = step(wearUp.y, -.7);
    float spall = smoothstep(.6, .612, wFbm(wearAt * vec3(2.6, 9., 9.) + 3.)) * under;
    float middle = p.y < .5 ? -.62 : 1.72;
    float bar = spall * (1. - smoothstep(.006, .011, abs(abs(p.y - middle) - .036)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .17, .13) * (.55 + wNoise(wearAt * 90.)), spall);
    float bleed = smoothstep(.5, .75, wFbm(wearAt * vec3(5., 14., 30.) + 21.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.75, .5, .28), bleed * .8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .045, .012), bar);
    wearBump = -.006 * spall + .004 * bar;
    gone = max(gone, spall);
  }
  wearBump += -.0025 * gone + .0018 * lip + .0012 * wFbm(wearAt * 17.);
  wearRough = .95;
`

// Surface wiring: steel conduit saddled to the slab from the switch riser, junction boxes at each branch, dipping
// under the beam where it has to cross.
function conduit(shell: T.Object3D) {
  const steel = new T.MeshStandardMaterial({ color: '#4b4a43', metalness: .45, roughness: .55 })
  const tin = new T.MeshStandardMaterial({ color: '#77735f', metalness: .35, roughness: .6 })
  // Built in the shell's 2/F frame.
  const up = 8.103, under = 8.005
  const add = (shape: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(shape, finish)
    mesh.position.set(x, y, z)
    mesh.userData.excludeFromBake = true
    shell.add(mesh)
    return mesh
  }
  const run = (...points: [number, number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector3(...points[i - 1]), b = new T.Vector3(...points[i])
      const along = b.clone().sub(a), length = along.length()
      const mid = a.add(b).multiplyScalar(.5)
      add(new T.CylinderGeometry(.011, .011, length + .012, 8), steel, mid.x, mid.y, mid.z)
        .quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
      if (length > .45 && Math.abs(along.y) < .01) for (let d = -length / 2 + .2; d < length / 2; d += .55)
        add(new T.BoxGeometry(.03, .026, .03), tin, mid.x + along.x * d, mid.y + .003, mid.z + along.z * d)
    }
  }
  const box = (x: number, z: number) => {
    add(new T.CylinderGeometry(.042, .042, .032, 14), tin, x, up + .001, z)
    add(new T.CylinderGeometry(.034, .034, .006, 14), steel, x, up - .018, z)
  }
  // Over (under) the beam at z = -.62 in a tight offset.
  const hop = (x: number, from: number, to: number) => {
    const s = Math.sign(to - from), near = -.62 - s * .09, far = -.62 + s * .09
    run([x, up, from], [x, up, near - s * .06], [x, under, near], [x, under, far], [x, up, far + s * .06], [x, up, to])
  }
  run([-7.77, 8.0, -2.0], [-7.77, up, -1.93])
  hop(-7.77, -1.93, -.34)
  run([-7.77, up, -.34], [-2.39, up, -.34], [-2.39, up, -.81])
  box(-7.77, -.34)
  for (const x of [-6.17, -3.67]) { box(x, -.34); run([x, up, -.34], [x, up, -.5]); run([x, up, -.5], [x, under, -.53], [x, under, -.71], [x, up, -.74], [x, up, -.81]); box(x, -.83) }
  box(-4.25, -.34); hop(-4.25, -.34, -.73); box(-4.25, -.73)
  box(-6.45, -.34); run([-6.45, up, -.34], [-6.45, up, .57]); box(-6.45, .57)
}

// The iron bars outside, hard against the daylight through the pressed glass, each with a lit edge. 'along' runs
// across the pane.
const barred = (along: 'x' | 'z') => `
  float across = mod(wearAt.${along} + .0675, .135) - .0675;
  float upright = 1. - smoothstep(.0085, .0102, abs(across));
  float h = wearAt.y - 9.52;
  float level = max(1. - smoothstep(.008, .0098, abs(h - .375)), 1. - smoothstep(.008, .0098, abs(h - .9)));
  float bar = max(upright, level);
  float lit = upright * smoothstep(.003, .008, across) * (1. - level);
  diffuseColor.rgb *= 1. - .8 * bar;
  wearGlow = 1. - bar * (.9 - .35 * lit);
  wearGlow *= 1. - .35 * (1. - smoothstep(.0, .35, h)) * wFbm(wearAt * 19.);
`

// A deep plaster surround standing proud round each casement, so the frame sits back in a reveal, with a sill board
// and a shadowed soffit. The openings are tools-project/blender/b1/shell2f.py's, in the shell's 2/F frame.
function reveals(shell: T.Object3D) {
  // Plain surfaces with the scans' relief: the shell's own finishes speckle on boxes, which lack their attributes.
  const skin = (color: string, roughness: number) => {
    const { normalMap, roughnessMap } = scan('plastered_wall')
    return new T.MeshStandardMaterial({ color, normalMap, roughnessMap, roughness })
  }
  // Blotched and knocked like the walls they stand out from.
  const aged = `
    diffuseColor.rgb *= .5 + .95 * wFbm(wearAt * 4.5) * (.8 + .4 * wNoise(wearAt * 70.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .28, .22), smoothstep(.62, .64, wFbm(wearAt * 11. + 5.)) * .8);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .5, .34), smoothstep(.55, .75, wFbm(wearAt * vec3(9., 3., 9.) + 9.)));
    wearBump = .003 * wFbm(wearAt * 19.);
  `
  const plaster = weathered(skin('#7d8a72', 1), 'reveal', aged), stone = weathered(skin('#6d695c', .9), 'reveal-sill', aged)
  const low = 6.5, high = 7.75, deep = .085, lip = .075
  for (const [along, from, to] of [['z', -1.68, -.88], ['z', .47, 2.17], ['x', -7.5, -6.3], ['x', -3.747, -2.55]] as const) {
    const block = (a: number, b: number, y0: number, y1: number, out: number, finish: T.Material) => {
      const shape = new T.BoxGeometry(along === 'x' ? b - a : out, y1 - y0, along === 'x' ? out : b - a)
      const uv = shape.attributes.uv, at = shape.attributes.position
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + at.getZ(i) + a) / 1.8, (at.getY(i) + y0) / 1.8)
      const mesh = new T.Mesh(shape, finish)
      // South wall at z = 3.05, east wall at x = -1.6.
      if (along === 'x') mesh.position.set((a + b) / 2, (y0 + y1) / 2, 3.05 - out / 2)
      else mesh.position.set(-1.6 - out / 2, (y0 + y1) / 2, (a + b) / 2)
      mesh.userData.excludeFromBake = true
      shell.add(mesh)
    }
    block(from - lip, from, low + .007, high + lip, deep, plaster)
    block(to, to + lip, low + .007, high + lip, deep, plaster)
    block(from, to, high - .012, high + lip, deep, plaster)
    block(from - lip - .02, to + lip + .02, low - .057, low + .007, .115, stone)
  }
}

// Twenty years of one trade on the tiles: a dull path walked from the landing door to every seat, black heel scuffs
// under the treadles, and tiles cracked, chipped or lifted and made good in cement. Tile by tile off the scan's grid.
const floor = `
  vec2 p = wearAt.xz;
  vec2 cell = vMapUv * 10. - vec2(.956, .237);
  vec2 id = floor(cell), at = fract(cell);
  float pick = wHash(vec3(id, 3.)), other = wHash(vec3(id, 11.));
  float tile = smoothstep(.02, .035, min(min(at.x, 1. - at.x), min(at.y, 1. - at.y)));
  float broad = wFbm(wearAt * 2.3 + 5.), fine = wFbm(wearAt * 29.);
  diffuseColor.rgb *= mix(1., .72 + .56 * other, tile);
  if (other > .9) diffuseColor.rgb *= mix(vec3(1.), vec3(1.05, .86, .64), tile);
  // Made good in cement.
  float patched = step(.962, pick) * tile;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .115, .1) * (.6 + .8 * fine), patched);
  // Lifted and gone, down to the dirty screed.
  float lost = step(pick, .014) * step(.18, at.x + .35 * (fine - .5) + .1) * step(.3, length(at - vec2(1.)) + .5 * (fine - .5));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .038, .026) * (.5 + wNoise(wearAt * 140.)), lost);
  // Cracked across, and corners knocked off.
  float slope = wHash(vec3(id, 7.)) * 1.4 - .7;
  float line = abs(at.y - .5 - (at.x - .5) * slope + (wFbm(wearAt * 23.) - .5) * .28);
  float crack = step(.86, wHash(vec3(id, 5.))) * (1. - smoothstep(.008, .022, line)) * tile;
  float corner = step(.82, wHash(vec3(id, 9.))) * (1. - smoothstep(.13, .16, at.x + at.y + (fine - .5) * .3));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .02, .013), max(crack * .85, corner * .8));
  vec2 way[14];
  way[0] = vec2(-2.2, -2.); way[1] = vec2(-2.9, -.7);
  way[2] = vec2(-2.9, -.7); way[3] = vec2(-6.1, -.45);
  way[4] = vec2(-6.1, -.45); way[5] = vec2(-7.2, -2.1);
  way[6] = vec2(-6.1, -.45); way[7] = vec2(-7.3, 1.4);
  way[8] = vec2(-2.9, -.7); way[9] = vec2(-3.5, .9);
  way[10] = vec2(-4.4, -.55); way[11] = vec2(-4.4, 1.75);
  way[12] = vec2(-5.1, -.5); way[13] = vec2(-5.6, 1.75);
  float away = 9.;
  for (int i = 0; i < 14; i += 2) {
    vec2 a = way[i], b = way[i + 1];
    away = min(away, length(p - a - (b - a) * clamp(dot(p - a, b - a) / dot(b - a, b - a), 0., 1.)));
  }
  float path = 1. - smoothstep(.12, .62, away + (broad - .5) * .5);
  float side = min(min(p.x + 8.35, -1.6 - p.x), min(p.y + 2.03, 3.05 - p.y));
  float bank = 1. - smoothstep(.05, .55, side + (broad - .5) * .5);
  diffuseColor.rgb *= mix(.72, 1., smoothstep(.3, .7, broad));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.5, 1.42, 1.28) + .012, path * .75);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.06, .047, .03) * (.6 + .8 * fine), bank * .7);
  vec2 seat[6];
  seat[0] = vec2(-5.15, -1.3); seat[1] = vec2(-3.85, -1.1); seat[2] = vec2(-7.6, .97); seat[3] = vec2(-7.6, 2.07); seat[4] = vec2(-2.3, .2); seat[5] = vec2(-3.15, 1.6);
  float scuffed = 0.;
  for (int i = 0; i < 6; i++) scuffed = max(scuffed, 1. - smoothstep(.12, .48, length(p - seat[i]) + (broad - .5) * .4));
  float heel = smoothstep(.6, .68, wNoise(wearAt * vec3(70., 1., 19.) + wFbm(wearAt * 6.) * 5.));
  diffuseColor.rgb *= 1. - scuffed * (.28 + .5 * heel);
  diffuseColor.rgb *= 1. - .55 * smoothstep(.69, .75, wFbm(wearAt * 13. + 41.));
  wearBump = -.0035 * lost - .002 * max(crack, corner) + .0012 * patched * fine + .0007 * (other - .5) * tile;
  wearRough = mix(.6 + .3 * broad, .38, path);
  wearRough = max(wearRough, max(max(lost, patched), bank));
`

// Snipped ends, lengths of thread and a few dropped scraps round the machines and the cutting table.
function litter(shell: T.Object3D) {
  let seed = 83
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const colours = ['#8d2f28', '#2f4d78', '#d8d2c2', '#4c6a45', '#a8802f', '#1f1d1a', '#d8d2c2', '#b06d70']
  const spots = [[-5.15, -1.3], [-3.85, -1.2], [-7.55, .97], [-7.55, 2.07], [-3.15, 1.25], [-2.3, .3], [-6, -1.6]]
  const curl = new T.CatmullRomCurve3([[-.03, 0, 0], [-.012, 0, .009], [.004, 0, -.006], [.018, 0, .004], [.032, 0, -.002]].map(v => new T.Vector3(...v)))
  const scrap = new T.BufferGeometry()
  scrap.setAttribute('position', new T.Float32BufferAttribute([-.03, 0, -.012, .024, .002, -.018, .008, .004, .022], 3))
  scrap.setIndex([0, 2, 1])
  scrap.computeVertexNormals()
  // Merged to one mesh a colour.
  const finishes = colours.map(color => new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide }))
  const sorted: T.BufferGeometry[][] = colours.map(() => [])
  for (const [shape, count, spread] of [[new T.TubeGeometry(curl, 10, .0022, 3), 520, .75], [scrap, 110, .55]] as const) {
    shape.deleteAttribute('uv')
    for (let i = 0; i < count; i++) {
      const [x, z] = spots[i % spots.length], a = random() * 7, d = spread * random() ** .8, size = .6 + random() * .8
      sorted[Math.floor(random() * colours.length)].push(shape.clone().scale(size, size, size).rotateY(random() * 7)
        .translate(x + Math.cos(a) * d, 5.603 + random() * .001, Math.max(-1.98, z + Math.sin(a) * d)))
    }
  }
  sorted.forEach((pieces, i) => {
    const mesh = new T.Mesh(mergeGeometries(pieces), finishes[i])
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    shell.add(mesh)
  })
}

// What the two fluorescent tubes throw on what is round them: a hot streak along the ceiling over each tray, and a
// cool wash that dies away down the walls and across the floor.
const tubes = `
  for (int i = 0; i < 2; i++) {
    vec3 mid = vec3(i == 0 ? -5.55 : -3.05, 10.69, -.83);
    vec3 to = mid + vec3(clamp(wearAt.x - mid.x, -.5, .5), 0., 0.) - wearAt;
    float d2 = dot(to, to);
    if (wearUp.y < -.5) wearShine += vec3(.93, .97, 1.) * .13 / (d2 + .07);
    else wearShine += vec3(.93, .97, 1.) * max(0., dot(wearUp, to * inversesqrt(d2 + .0001)) * .75 + .25) * .26 / (d2 + .45);
  }
`

// The four walls share one finish, so each is told apart by where it stands and marked in its own way.
const walls = `
  float h = wearAt.y - 8.32;
  float east = step(-1.68, wearAt.x), west = step(wearAt.x, -8.28);
  float north = step(wearAt.z, -1.96) * (1. - east) * (1. - west), south = step(1.74, wearAt.z) * (1. - east) * (1. - west);
  float broad = wFbm(wearAt * 1.6 + 9.), ragged = (wFbm(wearAt * 23.) - .5) * .2, fine = wFbm(wearAt * 41.);
  // Grime packed into the upright corners and under the slab, wider in some places than others.
  float corner = min(min(wearAt.x + 8.35, -1.6 - wearAt.x), 9.) * (1. - east) * (1. - west) + 9. * max(east, west);
  corner = min(corner, 9. * max(north, south) + min(wearAt.z + 2.03, 3.05 - wearAt.z) * max(east, west));
  float nook = 1. - smoothstep(.0, .42, corner + (wFbm(wearAt * vec3(9., 4., 9.)) - .5) * .5);
  float top = smoothstep(2.1, 2.52, h + (broad - .5) * .7);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .36, .27), max(nook * .8, top * .65));
  if (east > .5) {
    // Peeling in clumps: whole stretches gone to the plaster, others still sound.
    float clump = smoothstep(.45, .68, wFbm(wearAt * 1.15 + 27.));
    float field = wFbm(wearAt * 5.2 + 2.) + ragged + .16 * clump;
    float gone = smoothstep(.715, .722, field), lip = smoothstep(.693, .715, field) * (1. - gone);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .18, .095) * (.5 + .8 * fine + .5 * wFbm(wearAt * 9.)), gone * .92);
    diffuseColor.rgb *= 1. + .45 * lip;
    wearBump += -.004 * gone + .003 * lip;
    // Rain has got in at both windows and run down from the sills.
    float below = (1. - smoothstep(.82, .9, h)) * max(1. - smoothstep(.25, .7, abs(wearAt.z + .9)), 1. - smoothstep(.3, .8, abs(wearAt.z - 1.5)));
    float run = smoothstep(.5, .72, wFbm(vec3(wearAt.z * 26., h * 1.4, 3.)));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .33, .2), below * run * smoothstep(-.1, .75, h));
    float patching = smoothstep(.66, .668, wFbm(wearAt * 2.4 + 61.) + (wNoise(wearAt * 36.) - .5) * .05);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .19, .17) * (.7 + .6 * fine), patching);
    wearBump += .005 * patching;
  }
  if (north > .5) {
    // The dado brushed on by hand: its top edge climbs and dips, with drips below and slops above.
    float edge = 1.1 + (wFbm(vec3(wearAt.x * 3.4, 1., 0.)) - .5) * .1 + (wNoise(vec3(wearAt.x * 31., 2., 0.)) - .5) * .016;
    float slop = (1. - smoothstep(edge - .004, edge + .004, h)) * smoothstep(1.085, 1.11, h);
    float drip = smoothstep(.68, .76, wNoise(vec3(wearAt.x * 62., 5., 0.))) * smoothstep(1.02, 1.09, h) * (1. - smoothstep(1.1, 1.17 + .1 * wNoise(vec3(wearAt.x * 17., 0., 0.)), h));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .07, .046) * (.8 + .4 * fine), max(slop, drip * .8));
    // Chalky distemper over old repairs, darker grey cement over newer ones, none the same shape.
    float chalk = smoothstep(.62, .625, wFbm(wearAt * 1.35 + 71.) + ragged * .5);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .4, .3) * (.75 + .45 * wFbm(wearAt * 11.)), chalk * .55);
    float cement = 0.;
    vec4 made[3];
    made[0] = vec4(-4.75, 1.62, .2, .34); made[1] = vec4(-2.85, .55, .34, .2); made[2] = vec4(-6.05, 2.02, .27, .16);
    for (int i = 0; i < 3; i++) {
      vec2 d = abs(vec2(wearAt.x, h) - made[i].xy) / made[i].zw;
      cement = max(cement, 1. - smoothstep(.93, .96, max(d.x, d.y) + (wFbm(wearAt * 8.) - .5) * .7));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .16, .14) * (.65 + .7 * fine), cement);
    wearBump += .004 * cement + .0015 * chalk;
  }
  if (south > .5) {
    // The two door posts are caught with shoulders, buckets and wet hands: rubbed to old coats and blackened.
    float post = 9.;
    float jamb[4];
    jamb[0] = -6.14; jamb[1] = -5.22; jamb[2] = -4.78; jamb[3] = -3.82;
    for (int i = 0; i < 4; i++) post = min(post, abs(wearAt.x - jamb[i]));
    float near = 1. - smoothstep(.02, .2, post + (wFbm(wearAt * vec3(13., 6., 13.)) - .5) * .2);
    float hands = near * smoothstep(.55, .85, h) * (1. - smoothstep(1.45, 1.75, h));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .29, .2), hands * smoothstep(.25, .7, wFbm(wearAt * 19.)));
    float knocked = step(.56, wFbm(wearAt * vec3(30., 17., 30.) + 13.)) * (1. - smoothstep(.01, .07, post + ragged * .2)) * (1. - smoothstep(1.3, 2.1, h));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .22, .14) * (.6 + .8 * fine), knocked);
    // A greasy smear round each switch on the middle pier.
    float smear = 1. - smoothstep(.03, .2, length(vec2(wearAt.x + 5., (h - 1.27) * .7)) + ragged * .5);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.4, .32, .22), smear * .85);
    float scuff = (1. - smoothstep(.05, .34, h + (broad - .5) * .3)) * smoothstep(.45, .6, wNoise(wearAt * vec3(16., 55., 16.)));
    diffuseColor.rgb *= 1. - .6 * scuff;
    wearBump += -.004 * knocked;
  }
  if (west > .5) {
    // Flakes with thickness: a curled edge that catches light, a shadow tucked under its lower side, two coats deep.
    #define FLAKE(p) (wFbm((p) * 4.1 + 47.) + (wFbm((p) * 19.) - .5) * .24)
    float field = FLAKE(wearAt), under = FLAKE(wearAt + vec3(0., .016, 0.)), over = FLAKE(wearAt - vec3(0., .012, 0.));
    float gone = smoothstep(.655, .66, field);
    float deep = smoothstep(.715, .72, field);
    float lip = smoothstep(.628, .652, field) * (1. - gone);
    float shade = gone * (1. - smoothstep(.655, .66, under));
    float glint = gone * (1. - smoothstep(.655, .66, over));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25, .2, .12) * (.6 + .8 * fine), gone);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .115, .1) * (.6 + .9 * fine), deep);
    diffuseColor.rgb *= 1. + .55 * lip + .4 * glint;
    diffuseColor.rgb *= 1. - .7 * shade;
    wearBump += .006 * lip - .004 * gone - .003 * deep;
    // Cracks that start somewhere and die out: one long settlement crack, forks off it, and short ones by the hatch.
    float along = wearAt.z + (wFbm(vec3(h * 3.1, wearAt.z * 2., 4.)) - .5) * .42 + (wNoise(vec3(h * 23., wearAt.z * 9., 1.)) - .5) * .035;
    float crack = 0.;
    vec4 cracks[6]; // start along, start height, slope, length
    cracks[0] = vec4(-1.5, 2.45, .5, 2.2); cracks[1] = vec4(-1.05, 1.55, -.9, .7); cracks[2] = vec4(1.35, 2.4, -.18, .95);
    cracks[3] = vec4(1.2, .95, .75, .55); cracks[4] = vec4(2.5, 1.9, .35, 1.5); cracks[5] = vec4(-.1, .75, -.4, .7);
    for (int i = 0; i < 6; i++) {
      float t = (cracks[i].y - h) / cracks[i].w;
      float width = .0042 * (1. - t * .75) * (i == 0 || i == 4 ? 1.4 : .8);
      if (t > 0. && t < 1.) crack = max(crack, 1. - smoothstep(width * .4, width, abs(along - cracks[i].x - cracks[i].z * (cracks[i].y - h))));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022, .017, .012), crack * .9);
    wearBump -= .004 * crack;
  }
`

// What has been fixed to the walls over the years, in the shell's 2/F frame (floor at 5.6).
function fixtures(shell: T.Object3D) {
  const finishes = new Map<string, T.MeshStandardMaterial>()
  const finish = (color: string, roughness = .7, metalness = 0) => {
    const key = color + roughness
    if (!finishes.has(key)) finishes.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }))
    return finishes.get(key)!
  }
  const add = (shape: T.BufferGeometry, color: string, x: number, y: number, z: number, roughness?: number, turn = 0) => {
    const mesh = new T.Mesh(shape, finish(color, roughness))
    mesh.position.set(x, y, z)
    mesh.rotation.z = turn
    mesh.userData.excludeFromBake = true
    shell.add(mesh)
  }
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, roughness?: number, turn = 0) =>
    add(new T.BoxGeometry(w, h, d), color, x, y, z, roughness, turn)
  const wire = (color: string, radius: number, points: [number, number, number][]) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .15), points.length * 8, radius, 5), color, 0, 0, 0, .6)

  // North wall: the fuse board, fed from the conduit, with a tear-off calendar and the order slips on a nail.
  const n = -2.03
  box(.26, .2, .02, '#4a2f1c', -3.5, 7.2, n + .012)
  for (const x of [-3.565, -3.5, -3.435]) {
    box(.042, .072, .026, '#d6d0bc', x, 7.21, n + .034, .3)
    box(.026, .024, .016, '#2a2521', x, 7.21, n + .05, .35)
  }
  box(.2, .012, .006, '#9a7a3a', -3.5, 7.14, n + .025, .4)
  wire('#1f1d1a', .006, [[-3.565, 7.25, n + .03], [-3.58, 7.42, n + .012], [-3.56, 7.75, n + .008], [-3.62, 8.02, n + .012], [-3.67, 8.1, n + .1]])
  wire('#1f1d1a', .005, [[-3.435, 7.25, n + .03], [-3.41, 7.36, n + .01], [-3.2, 7.38, n + .008], [-2.6, 7.36, n + .008], [-2.42, 7.3, n + .008], [-2.4, 7.0, n + .008]])
  box(.17, .24, .006, '#e4dcc4', -3.93, 6.94, n + .005, .95)
  box(.17, .058, .008, '#8d2f28', -3.93, 7.04, n + .006)
  box(.05, .062, .002, '#2c2a26', -3.93, 6.955, n + .0095)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) box(.011, .008, .002, c ? '#3c3a34' : '#8d2f28', -3.99 + c * .02, 6.895 - r * .022, n + .009)
  const slips = ['#d9cfae', '#c9b98e', '#d8d2c2', '#b9a57c']
  for (let i = 0; i < 4; i++) box(.075, .105, .002, slips[i], -4.14 - i * .012, 6.99 - i * .024, n + .004 + i * .0022, .95, (i - 1.5) * .09)
  for (let k = 0; k < 4; k++) box(.042, .004, .001, '#2c2a26', -4.175, 6.945 - k * .016, n + .0125, .9, .13)
  add(new T.SphereGeometry(.009, 8, 6), '#5e4434', -4.155, 7.02, n + .016)

  // South wall: the two lavatory switches on their block on the middle pier, fed down from the beam, a notice about
  // the water above them, and a nail with a duster.
  const f = 1.8
  box(.085, .15, .016, '#4a2f1c', -5, 6.87, f - .009)
  for (const [y, tip] of [[6.905, .5], [6.835, -.45]]) {
    add(new T.CylinderGeometry(.026, .03, .02, 16).rotateX(Math.PI / 2), '#231a14', -5, y, f - .027, .35)
    add(new T.SphereGeometry(.008, 8, 6), '#9a7a3a', -5, y, f - .039, .35)
    box(.007, .032, .007, '#9a7a3a', -5, y + tip * .02, f - .046, .35, tip)
  }
  wire('#1f1d1a', .006, [[-5, 6.945, f - .012], [-5.004, 7.3, f - .007], [-4.996, 7.7, f - .007], [-5, 8.05, f - .01]])
  for (const y of [7.1, 7.45, 7.8]) box(.028, .012, .008, '#3a332b', -5, y, f - .01)
  box(.12, .17, .002, '#d9cfae', -5.01, 7.19, f - .012, .95, .03)
  box(.07, .012, .001, '#8d2f28', -5.012, 7.245, f - .0135, .9, .03)
  for (let k = 0; k < 5; k++) box(.078 - (k % 2) * .02, .006, .001, '#2c2a26', -5.008 - k * .001, 7.21 - k * .019, f - .0135, .9, .03)
}

const skins: Record<string, string> = { 'sh3-ceil': ceiling + tubes, 'sh3-floor': floor + tubes, 'sh3-wall': walls + tubes }

export function wearWorkshop(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
  sewingWindows(shell)
  conduit(shell)
  for (const [part, along] of [['sh2-window-east', 'z'], ['sh2-window-south', 'x']] as const) {
    const window = shell.getObjectByName(part)
    if (window) weather(window, 'sh3-bars-' + along, barred(along), name => name === 'sh3-glass')
  }
  reveals(shell)
  fixtures(shell)
  litter(shell)
}
