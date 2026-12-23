// Wear and wiring for the 3/F sewing workshop's room, laid over the shell's finishes (sewing-finish.ts).
import * as T from 'three'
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

const skins: Record<string, string> = { 'sh3-ceil': ceiling }

export function wearWorkshop(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
  conduit(shell)
  for (const [part, along] of [['sh2-window-east', 'z'], ['sh2-window-south', 'x']] as const) {
    const window = shell.getObjectByName(part)
    if (window) weather(window, 'sh3-bars-' + along, barred(along), name => name === 'sh3-glass')
  }
  reveals(shell)
}
