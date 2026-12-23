// Wear and wiring for the 3/F sewing workshop's room, laid over the shell's finishes (sewing-finish.ts).
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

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

const skins: Record<string, string> = { 'sh3-ceil': ceiling }

export function wearWorkshop(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
  conduit(shell)
}
