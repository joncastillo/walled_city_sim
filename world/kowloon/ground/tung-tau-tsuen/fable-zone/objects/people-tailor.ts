import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'

// Alterations to a figure's clothes, made in the unposed mesh (metres; the figure faces -z, its left is -x).
// The shared figures are modern stock bodies: they tint their shoes with the shirt colour, have no shorts, and
// wear an overshirt or a printed sweatshirt. The cuts below turn those into the clothes of this pavement in 1989
// without touching the shared models: each works on the figure's own copy of a garment.
//
// A cut may move vertices, and may paint: fragment code that reads where the surface was in the unposed figure
// (vRest height, vAcross x, vSide |x|, vFront z, vArm a number of the cut's own) and changes diffuseColor.
// relief is fragment code run after the normal map; it may change normal (nonPerturbedNormal is the plain one).
type Cut = { key: string, vertex?: (p: T.Vector3) => void, mark?: (p: T.Vector3) => number, paint?: string, relief?: string }
type Part = 'Top' | 'Bottom' | 'Limbs'

const DECLARE = 'varying float vRest; varying float vSide; varying float vAcross; varying float vFront; varying float vArm;\n'

function alter(body: Person, part: Part, cut: Cut) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith(part)) return
    // The first cut of a garment records where every vertex was; later cuts share that record.
    const first = !mesh.geometry.getAttribute('rest')
    const geometry = first ? mesh.geometry = mesh.geometry.clone() : mesh.geometry
    const at = geometry.attributes.position, p = new T.Vector3()
    const rest = first ? new Float32Array(at.count * 4) : geometry.getAttribute('rest').array as Float32Array
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i)
      if (first) rest.set([p.x, p.y, p.z, -1], i * 4)
      if (cut.mark) rest[i * 4 + 3] = cut.mark(p)
      if (cut.vertex) { cut.vertex(p); at.setXYZ(i, p.x, p.y, p.z) }
    }
    if (first) geometry.setAttribute('rest', new T.BufferAttribute(rest, 4))
    at.needsUpdate = true
    const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + cut.key
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      if (first) {
        shader.vertexShader = 'attribute vec4 rest;\n' + DECLARE + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcross = rest.x; vSide = abs(rest.x); vRest = rest.y; vFront = rest.z; vArm = rest.w;')
        shader.fragmentShader = DECLARE + shader.fragmentShader
      }
      if (cut.paint) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{' + cut.paint + '}')
      if (cut.relief) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{' + cut.relief + '}')
    }
  })
}

const glsl = (hex: string) => { const c = new T.Color(hex); return 'vec3(' + c.r.toFixed(4) + ',' + c.g.toFixed(4) + ',' + c.b.toFixed(4) + ')' }
const f = (n: number) => n.toFixed(4)
// The skin tone painted where cloth is cut away, close to the shared hands and faces in daylight.
const SKIN = 'vec3(.60,.355,.245)'
// The cloth's own light and shade from the shared texture, without the garment's tint.
const FOLD = 'diffuseColor.rgb / max(diffuse, vec3(.02))'

// Shoes of their own colour, whatever the shirt: below top (metres) the shirt's tint is taken out again.
// Some figures keep their shoes with the shirt and some with the skin, so both are done.
export function shoes(body: Person, color: string, top = .115) {
  for (const part of ['Top', 'Limbs'] as const) alter(body, part, { key: 'shoes' + color + top, paint: `if (vRest < ${f(top)}) diffuseColor.rgb = ${FOLD} * ${glsl(color)};` })
}

// School shorts: the trouser leg is drawn in to a bare leg below the hem, with a white sock above the shoe.
// hem and sock are heights in the unposed figure; leg is how far each leg's middle is from the body's.
export function shorts(body: Person, hem: number, sock: number, leg: number) {
  alter(body, 'Bottom', {
    key: 'shorts' + hem,
    vertex: p => {
      if (p.y > hem) return
      const side = Math.sign(p.x) * leg, slim = .26 * T.MathUtils.smoothstep(hem - p.y, 0, .05)
      p.x = side + (p.x - side) * (1 - slim); p.z *= 1 - slim * .8
    },
    paint: `if (vRest < ${f(hem)}) {
      float fold = diffuseColor.g / max(diffuse.g, .02);
      diffuseColor.rgb = vRest < ${f(sock)} ? vec3(.78,.77,.72) * (.86 + .14 * step(.5, fract(vSide * 160.))) : ${SKIN} * (.92 + .1 * fold);
      diffuseColor.rgb *= mix(.55, 1., smoothstep(0., .02, ${f(hem)} - vRest));
    }`,
  })
  // The trouser folds would show on the bare leg.
  body.model.traverse(o => { const mesh = o as T.SkinnedMesh; if (mesh.isSkinnedMesh && mesh.name.endsWith('Bottom')) (mesh.material as T.MeshPhysicalMaterial).normalMap = null })
}

// Where the arm bones lie in the unposed figure, read from the garment's own skeleton.
function armLines(body: Person) {
  let lines: { shoulder: T.Vector3, elbow: T.Vector3, hand: T.Vector3 }[] = []
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (lines.length || !mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const rest = new Map<string, T.Vector3>()
    mesh.skeleton.bones.forEach((bone, i) => rest.set(bone.name, new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert())))
    lines = ['L', 'R'].map(side => ({ shoulder: rest.get('arm' + side)!, elbow: rest.get('elbow' + side)!, hand: rest.get('hand' + side)! }))
  })
  return lines
}

// A short-sleeved shirt out of a long-sleeved top: past the hem (a share of the upper arm, from the shoulder) the
// sleeve is drawn in to a bare arm and painted as skin. upper and wrist are the arm's radius at the hem and wrist.
export function shortSleeves(body: Person, hemAt: number, upper: number, wrist: number) {
  const lines = armLines(body), on = new T.Vector3(), q = new T.Vector3()
  // How far down the arm a point is (metres from the shoulder, along the bones), and the nearest point on them.
  const along = (p: T.Vector3) => {
    let best = Infinity, far = -1
    for (const { shoulder, elbow, hand } of lines) {
      let run = 0
      for (const [a, b] of [[shoulder, elbow], [elbow, hand]]) {
        const long = a.distanceTo(b), t = T.MathUtils.clamp(q.copy(p).sub(a).dot(b.clone().sub(a)) / (long * long), 0, 1.15)
        const d = q.copy(a).lerp(b, t).distanceTo(p)
        if (d < best) { best = d; far = run + t * long; on.copy(a).lerp(b, t) }
        run += long
      }
    }
    return best < .075 ? far : -1
  }
  const { shoulder, elbow, hand } = lines[0], hem = shoulder.distanceTo(elbow) * hemAt, whole = shoulder.distanceTo(elbow) + elbow.distanceTo(hand)
  alter(body, 'Top', {
    key: 'short-sleeves' + hemAt,
    mark: along,
    vertex: p => {
      const far = along(p)
      if (far < hem) return
      const most = T.MathUtils.lerp(upper, wrist, T.MathUtils.smoothstep(far, hem, whole)), r = p.distanceTo(on)
      // The sleeve's mouth stands open round the arm for a centimetre, then there is only the arm.
      const drawn = T.MathUtils.lerp(r, Math.min(r, most), T.MathUtils.smoothstep(far, hem, hem + .012))
      if (r > 1e-5) p.sub(on).multiplyScalar(drawn / r).add(on)
    },
    paint: `if (vArm > ${f(hem)}) {
      float fold = diffuseColor.g / max(diffuse.g, .02);
      // Bare arm, in the shade of the sleeve for the first two centimetres.
      diffuseColor.rgb = ${SKIN} * (.95 + .06 * fold) * mix(.5, 1., smoothstep(0., .022, vArm - ${f(hem)}));
    } else if (vArm > ${f(hem - .014)}) {
      // The turned and stitched hem.
      diffuseColor.rgb *= vArm > ${f(hem - .0125)} && vArm < ${f(hem - .011)} ? .8 : .96;
    }`,
    relief: `if (vArm > ${f(hem)}) normal = nonPerturbedNormal;`,
  })
}

// A primary school shirt out of a printed sweatshirt: the print is taken off, the tail is tucked into the shorts,
// and a buttoned front and a breast pocket with a school badge are drawn on. The badge is invented.
// waist: the height of the waistband; neck: the height of the top button; chest: half the chest's width.
export function schoolShirt(body: Person, waist: number, neck: number, chest: number) {
  const pocket = { x: -chest * .56, y: neck - .135, half: .029, tall: .062 }
  const front = `vFront < 0. && vSide < ${f(chest)}`
  alter(body, 'Top', {
    key: 'school-shirt' + waist,
    // Tucked in: the tail is drawn inside the waistband and the cloth blouses a little above it.
    vertex: p => {
      if (Math.abs(p.x) > chest * 1.35 || p.y > waist + .07) return
      const tuck = T.MathUtils.smoothstep(waist + .04 - p.y, 0, .04), blouse = Math.sin(Math.PI * T.MathUtils.clamp((p.y - waist - .02) / .05, 0, 1))
      const s = 1 - .34 * tuck + .03 * blouse
      p.x *= s; p.z *= s
    },
    paint: `
      float fold = clamp(dot(${FOLD}, vec3(.3333)), 0., 1.3);
      // The printed motif and its outline are in the shared texture: plain cotton takes their place on the body.
      if (vRest > ${f(waist - .05)}) diffuseColor.rgb = diffuse * mix(fold, .97, .8);
      if (${front} && vRest > ${f(waist)} && vRest < ${f(neck + .012)}) {
        // The front band, its two stitched edges, and four-hole buttons every six centimetres.
        float band = abs(vAcross + .002);
        if (band < .0135) diffuseColor.rgb *= band > .0115 && band < .0125 ? .8 : 1.03;
        if (vAcross > .0135 && vAcross < .0165) diffuseColor.rgb *= .88;
        float row = (${f(neck)} - vRest) / .06, d = length(vec2(vAcross + .002, (row - floor(row + .5)) * .06));
        if (d < .0052) {
          diffuseColor.rgb = vec3(.74,.72,.64) * (d > .0038 ? .78 : 1.);
          vec2 hole = abs(vec2(vAcross + .002, (row - floor(row + .5)) * .06)) - .0012;
          if (length(hole) < .0006) diffuseColor.rgb = vec3(.25,.24,.22);
        }
        // The breast pocket on his left, with a pointed foot, and the school's badge sewn to it.
        vec2 q = vec2(vAcross - ${f(pocket.x)}, vRest - ${f(pocket.y)});
        float foot = -${f(pocket.tall * .5)} - (${f(pocket.half)} - abs(q.x)) * .3;
        float edge = min(${f(pocket.half)} - abs(q.x), min(q.y - foot, ${f(pocket.tall * .5)} - q.y));
        if (edge > 0.) {
          diffuseColor.rgb *= edge < .0012 ? .7 : edge > .0022 && edge < .003 ? .84 : 1.02;
          if (q.y > ${f(pocket.tall * .5 - .011)} && q.y < ${f(pocket.tall * .5 - .010)}) diffuseColor.rgb *= .82;
          vec2 b = vec2(q.x, q.y + .006);
          float shield = min(.0125 - abs(b.x), min(.014 - b.y, b.y + .02 - abs(b.x) * abs(b.x) * 60.));
          if (shield > 0.) {
            diffuseColor.rgb = shield < .0016 ? vec3(.62,.47,.12) : vec3(.035,.06,.17);
            if (shield > .0016 && abs(b.y - .003 + abs(b.x) * .7) < .0022) diffuseColor.rgb = vec3(.62,.47,.12);
            if (shield > .0016 && abs(b.y - .0095) < .0012 && abs(b.x) < .0075) diffuseColor.rgb = vec3(.7,.68,.6);
          }
        }
      }`,
    // The print is embossed in the shared normal map too: keep only a little of it on the body.
    relief: `if (vRest > ${f(waist - .05)}) normal = normalize(mix(normal, nonPerturbedNormal, .7));`,
  })
}

// A workman's cotton jacket worn open out of a buttoned overshirt: the front is parted to show a white vest
// hanging over the trousers, the two edges get buttons and buttonholes, and three patch pockets are stitched on.
// neck is where the fronts part, hem the jacket's foot, vestHem where the vest ends over the trousers.
export function openJacket(body: Person, neck: number, hem: number, vestHem: number, trousers: string) {
  // Half the width of the parting at a height: the fronts hang apart, wider toward the hem.
  const partJs = (y: number) => T.MathUtils.lerp(.05, .021, T.MathUtils.smoothstep(y, hem, neck)) * T.MathUtils.smoothstep(neck + .035 - y, 0, .07)
  const part = `(mix(.05, .021, smoothstep(${f(hem)}, ${f(neck)}, vRest)) * smoothstep(0., .07, ${f(neck + .035)} - vRest))`
  // The middle of the chest front at each height, averaged over the parting in bands two centimetres tall.
  const bands: number[][] = []
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (bands.length || !mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const at = mesh.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
      if (z < 0 && y > hem - .05 && y < neck + .06 && Math.abs(x) < Math.max(partJs(y), .012)) (bands[Math.floor((y - hem + .05) / .02)] ??= []).push(z)
    }
  })
  const mean = (band: number) => { const z = bands[T.MathUtils.clamp(band, 0, bands.length - 1)]; return z?.length ? z.reduce((a, b) => a + b, 0) / z.length : NaN }
  const level = (y: number) => {
    const at = (y - hem + .05) / .02 - .5, low = Math.floor(at), a = mean(low), b = mean(low + 1)
    return Number.isNaN(a) ? b : Number.isNaN(b) ? a : T.MathUtils.lerp(a, b, at - low)
  }
  alter(body, 'Top', {
    key: 'open-jacket' + neck,
    // The vest lies a centimetre behind the jacket's edges, and is one smooth surface: the overshirt's buttoned
    // band and its buttons are modelled in the shared mesh and would stand out of the vest as white lumps, so
    // everything in the parting is pressed onto one sheet.
    vertex: p => {
      if (p.z < 0 && p.y > hem - .03 && p.y < neck + .035) p.z = T.MathUtils.lerp(p.z, level(p.y), T.MathUtils.smoothstep(partJs(p.y) + .005 - Math.abs(p.x), 0, .005))
      // (Not near the collar: the figure's undershirt is a separate surface just behind the cloth there.)
      if (p.z > 0 || p.y < hem - .03 || p.y > neck - .09) return
      p.z += .011 * T.MathUtils.smoothstep(partJs(p.y) + .006 - Math.abs(p.x), 0, .014) * T.MathUtils.smoothstep(p.y, hem - .03, hem + .01) * T.MathUtils.smoothstep(neck - .09 - p.y, 0, .08)
    },
    paint: `
      if (vFront < 0. && vRest > ${f(hem - .04)} && vRest < ${f(neck + .035)} && vSide < .2) {
        float gap = ${part}, inside = gap - vSide;
        vec3 fold = ${FOLD};
        if (inside > 0.) {
          // The vest: ribbed white cotton gone grey with washing, then the trousers below its hem.
          float rib = .93 + .07 * step(.5, fract(vAcross * 420.));
          diffuseColor.rgb = vRest > ${f(vestHem)} ? vec3(.74,.73,.68) * rib * mix(.8, 1., smoothstep(0., .012, vRest - ${f(vestHem)})) : ${glsl(trousers)} * mix(.6, 1., smoothstep(0., .03, ${f(vestHem)} - vRest));
          diffuseColor.rgb *= mix(.8, 1.05, dot(fold, vec3(.3333)));
          // The jacket's own shade on what is behind it.
          diffuseColor.rgb *= mix(.42, 1., smoothstep(0., .014, inside));
          // And the collar's shade where the fronts meet.
          diffuseColor.rgb *= mix(.3, 1., smoothstep(0., .1, ${f(neck + .035)} - vRest));
        } else {
          // The turned edge of each front, and its line of stitching.
          if (inside > -.004) diffuseColor.rgb *= 1.18;
          if (inside < -.0125 && inside > -.0138) diffuseColor.rgb *= .72;
          // Four buttons down his right front, four worked holes down his left.
          float row = (${f(neck - .05)} - vRest) / .105, y = (row - floor(row + .5)) * .105;
          if (row > -.5 && row < 3.5) {
            float d = length(vec2(inside + .024, y));
            if (vAcross > 0. && d < .0085) { diffuseColor.rgb = vec3(.035,.045,.07) * (d > .0062 ? 1.9 : 1.); if (length(abs(vec2(inside + .024, y)) - .002) < .0009) diffuseColor.rgb = vec3(.01); }
            if (vAcross < 0. && abs(y) < .0016 && abs(inside + .024) < .0095) diffuseColor.rgb *= .5;
          }
          // Patch pockets: one at each hip and one on the left breast, the top edge hemmed.
          vec2 hip = vec2(vSide - .112, vRest - ${f(hem + .105)}), breast = vec2(-vAcross - .105, vRest - ${f(neck - .13)});
          float low = min(.05 - abs(hip.x), .062 - abs(hip.y)), high = min(.04 - abs(breast.x), .046 - abs(breast.y));
          float edge = max(low, high);
          if (edge > 0.) {
            diffuseColor.rgb *= edge < .0014 ? .62 : edge > .004 && edge < .005 ? .78 : 1.04;
            float top = low > 0. ? .062 - hip.y : .046 - breast.y;
            if (top > .014 && top < .0152) diffuseColor.rgb *= .76;
          }
        }
      }`,
    relief: `if (vFront < 0. && vRest > ${f(hem - .04)} && vRest < ${f(neck + .035)} && ${part} - vSide > 0.) normal = nonPerturbedNormal;`,
  })
  // The pressed sheet is shaded as the one surface it now is, not by the normals of the band and buttons it was
  // made from: every vertex in the parting looks straight out of the chest, tipped by the chest's own slope.
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const rest = mesh.geometry.getAttribute('rest'), normal = mesh.geometry.getAttribute('normal'), n = new T.Vector3()
    for (let i = 0; i < rest.count; i++) {
      const x = rest.getX(i), y = rest.getY(i)
      if (rest.getZ(i) > 0 || y < hem - .03 || y > neck + .035 || Math.abs(x) > partJs(y) + .002) continue
      n.set(0, (level(y + .02) - level(y - .02)) / .04, -1).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    normal.needsUpdate = true
  })
}

// A singlet that has been worked in all morning, for a figure in the shared working vest: the knit's fine ribs,
// sweat soaked through down the spine, at the breastbone and under the arms, each patch with a paler tide line
// where it has begun to dry, and the grey-brown rub of cartons across the belly. The shared shader paints the
// skin over this afterwards, so only the cloth keeps it. shoulder and waist are heights in the unposed figure.
export function workedSinglet(body: Person, shoulder: number, waist: number) {
  const tall = shoulder - waist, at = (share: number) => f(waist + tall * share)
  alter(body, 'Top', {
    key: 'worked-singlet' + shoulder,
    paint: `
      if (vRest > ${at(-.3)} && vRest < ${at(1.3)}) {
        // Ribs a millimetre and a half apart, faded out where they are finer than the screen can show.
        float rib = vAcross * 660., fine = clamp(fwidth(rib) * 1.5, 0., 1.);
        diffuseColor.rgb *= mix(.94 + .08 * smoothstep(-.4, .4, sin(rib * 6.2832)), .98, fine);
        // A ragged edge for every patch.
        float ragged = sin(vAcross * 43. + sin(vRest * 31.) * 1.7) * sin(vRest * 37. + sin(vAcross * 23.) * 1.9) + .5 * sin(vAcross * 131. + vRest * 97.);
        float spine = (1. - smoothstep(.01, .11, vSide - .06 * smoothstep(${at(.45)}, ${at(1.)}, vRest))) * smoothstep(${at(.1)}, ${at(.3)}, vRest) * (1. - smoothstep(${at(.95)}, ${at(1.15)}, vRest));
        float breast = (1. - smoothstep(.025, .085, vSide)) * smoothstep(${at(.42)}, ${at(.6)}, vRest) * (1. - smoothstep(${at(.85)}, ${at(1.02)}, vRest));
        float pits = smoothstep(.115, .155, vSide) * smoothstep(${at(.3)}, ${at(.5)}, vRest) * (1. - smoothstep(${at(.78)}, ${at(.92)}, vRest));
        float soak = max(vFront > 0. ? spine : breast, pits) + ragged * .13;
        float wet = smoothstep(.4, .62, soak), tide = smoothstep(.3, .4, soak) * (1. - smoothstep(.4, .5, soak));
        // Wet cotton is darker and lets the skin's warmth through; the tide line is a little yellow.
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.66, .63, .6), wet * (.5 + .35 * smoothstep(.6, 1., soak)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.96, .93, .85), tide);
        // Dirt off the load where he leans on it, and along the hem.
        float rub = (vFront < 0. ? 1. : .35) * (1. - smoothstep(${at(.0)}, ${at(.42)}, vRest)) * (.6 + .4 * ragged);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .7, .62), clamp(rub, 0., 1.) * .55);
      }`,
  })
}
