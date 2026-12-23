// The room shell of the 3/F sewing workshop and the corner behind the stair. The floors above the stair share one
// plan, so this is the 2/F brothel's shell (tools-project/blender/b1/shell2f.py) lifted one floor and finished for a
// workshop: pale green oil paint over flaking plaster, grey tiles worn by the treadles, and a calico half curtain.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { asCloth } from '../../../../materials/grain'
import { scan } from '../../../../materials/scans'
import { frosted, scanned, type Look } from './brothel-finish'
import { shell2fParts, tagShell } from './brothel-finish'
import { floorY } from './plan'
import { paint } from '../../../../components/architecture/b1-parts/paint-skin'
import { wearStore } from './corner-wear'
import { wearWorkshop } from './workshop-wear'

const peel = 'peeling_painted_wall', crumble = 'cracked_concrete_wall', planks = 'weathered_brown_planks'
const looks: Record<string, Look> = {
  wall: { scan: peel, mean: .193, color: '#98a288', render: '#8d836f', dado: [1.1, '#3f5a49'], relief: 2.6, pocks: .8, damp: 1, smoke: 1, fill: .025, edge: 1, mottle: .8, peel: 3 },
  cwall: { scan: crumble, mean: .45, color: '#878373', contrast: .9, relief: 1.5, pocks: .7, damp: 1, smoke: .7, edge: 1, mottle: .7, fill: .01 },
  floor: { scan: 'dirty_tiles', mean: .028, color: '#5f5a4c', contrast: 1, rough: .6, relief: 2.5, fill: .02, edge: 1, mottle: 1, grout: 5 },
  cfloor: { scan: 'concrete_floor_worn_001', mean: .093, color: '#5c5a50', contrast: 2.6, rough: .8, relief: 2.5, pocks: .4, edge: 1, mottle: .9, fill: .01 },
  ceil: { scan: crumble, mean: .45, color: '#9d9580', contrast: .5, relief: .9, pocks: .35, fill: .03, edge: 1, mottle: .9, smoke: .6 },
  cceil: { scan: crumble, mean: .45, color: '#77746a', contrast: .6, relief: 1, pocks: .25, edge: .6, mottle: .8, fill: .01 },
  door: { scan: planks, mean: .084, color: '#4c6b58', contrast: .75, rough: .55, relief: 1.3, edge: .8, mottle: .7, fill: .02 },
  paint: { scan: planks, mean: .084, color: '#48685a', contrast: .6, rough: .6, relief: 1.2, edge: .8, mottle: .7, pocks: .5, fill: .02 },
  cpaint: { scan: planks, mean: .084, color: '#43604f', contrast: .65, rough: .65, relief: 1.2, edge: .8, mottle: .65, pocks: .5 },
  switch: { scan: 'plastered_wall', mean: .4, color: '#c2b99c', contrast: 2.5, rough: .5 },
  sill: { scan: 'concrete_floor_worn_001', mean: .093, color: '#817c70', contrast: 3, fill: .02 },
  gap: { scan: 'concrete_floor_worn_001', mean: .093, color: '#241a12', contrast: 3 },
}

// The workshop's panes are older: the security bars and the block across the lane show dimly through the pressed
// pattern, with soot thrown up the foot of each light and dried runs down it.
function grimyGlass() {
  const m = frosted(), ripple = m.onBeforeCompile
  m.onBeforeCompile = (shader, renderer) => {
    ripple.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), dirt * .8);', `
        float wobble = (gSoft(pane * 23.) - .5) * .022;
        float bar = max(1. - smoothstep(.0085, .0105, abs(fract((pane.x + wobble * .25) / .135) - .5) * .135),
          1. - smoothstep(.0085, .0105, abs(fract((pane.y - .1 + wobble * .15) / .52) - .5) * .52));
        float across = 1. - smoothstep(.22, .34, gSoft(floor(pane * vec2(1.7, 1.1)) * 3.1 + floor(pane * vec2(6., 4.)) * .13));
        float soot = smoothstep(.3, .75, gSoft(pane * vec2(14., 9.))) * (1. - smoothstep(0., .35, fract((pane.y - .15) / .62)));
        float streak = smoothstep(.72, .92, gNoise(vec2(pane.x * 90., pane.y * 9.))) * smoothstep(.35, .7, gSoft(pane * 4.));
        float speck = step(.985, gHash(floor(pane * 260.)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), dirt * .8);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .29, .2), clamp(soot * .9 + streak * .45 + speck, 0., 1.));`)
      .replace('* (1. - .45 * dirt) * (1. - .3 * run);', '* (1. - .45 * dirt) * (1. - .3 * run) * (1. - .86 * bar) * (1. - .45 * across) * (1. - .6 * soot) * (1. - .35 * streak);')
  }
  m.name = 'sh3-glass'
  m.customProgramCacheKey = () => 'sh3-glass'
  return m
}

let made: Map<string, T.Material> | undefined
function finishes() {
  if (made) return made
  made = new Map(Object.entries(looks).map(([name, look]) => ['sh2-' + name, scanned(name, look, 3, 'sh3', 'vec3(1., .95, .85)')]))
  const calico = new T.MeshStandardMaterial({ color: '#cfc4a4', normalMap: scan('plastered_wall').normalMap, roughness: .95, side: T.DoubleSide,
    emissive: '#1c1a14' })
  calico.name = 'sh3-cotton'
  asCloth(calico)
  made.set('sh2-cloth', calico)
  made.set('sh2-glass', grimyGlass())
  return made
}

export function sewingSurfaces(parent: T.Object3D) {
  const g = new T.Group()
  g.position.y = floorY(3) - floorY(2)
  for (const part of shell2fParts) b1Part(g, 'sh2-' + part)
  tagShell(g)
  g.traverse(o => {
    o.userData.excludeFromBake = true
    if (o instanceof T.Mesh) o.material = finishes().get((o.material as T.Material).name) ?? o.material
  })
  wearStore(g)
  wearWorkshop(g)
  // The painted ribs of the old pressed glass.
  paint(g, { picture: 'windowglass', span: .5, mix: .85, mode: 'shade' }, name => name === 'sh3-glass')
  parent.add(g)
}
