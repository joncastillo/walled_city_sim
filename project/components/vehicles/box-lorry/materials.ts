// One material for each name in the model file. Paint and glass reflect the street; nothing here has a noise function.
import * as T from 'three'
import { streetReflection } from '../../../materials/shop-reflection'
import { boxEnds, boxPaint, cabFinish, cabPaint, platePaint, screenDirt } from './paint'

const cache = new Map<string, T.Material>()
function share(key: string, make: () => T.Material) {
  let m = cache.get(key)
  if (!m) cache.set(key, m = make())
  return m
}

const metal = (color: string, roughness: number, metalness: number, reflect = .7) => () =>
  new T.MeshStandardMaterial({ color, roughness, metalness, envMap: streetReflection(), envMapIntensity: reflect, vertexColors: true })
const dull = (color: string, roughness = .85, side: T.Side = T.FrontSide) => () =>
  new T.MeshStandardMaterial({ color, roughness, side, vertexColors: true })
const coat = (map: T.Texture, roughness = .36, side: T.Side = T.FrontSide) => new T.MeshPhysicalMaterial({
  map, roughness, metalness: .1, clearcoat: .5, clearcoatRoughness: .18, envMap: streetReflection(), envMapIntensity: .5, side })
// A lens: coloured, glossy, with a little of its own light so it does not go black in shade.
const lens = (color: string) => () => new T.MeshPhysicalMaterial({ color, roughness: .16, clearcoat: 1,
  envMap: streetReflection(), envMapIntensity: .9, emissive: color, emissiveIntensity: .12 })
// Glass adds what it reflects in full over what shows through it, which plain transparency would thin away.
const pane = (color: string, opacity: number, reflect: number) => () => new T.MeshStandardMaterial({
  color, roughness: .03, metalness: .55, envMap: streetReflection(), envMapIntensity: reflect, transparent: true,
  opacity, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })

export type Livery = { cab: string, box: string, number: string }

const makers: Record<string, () => T.Material> = {
  alu: metal('#989b94', .46, .75),
  chrome: metal('#c9c9c0', .2, 1, 1),
  reflector: metal('#8a8d88', .24, .92, .9),
  mirror: metal('#aebbc0', .05, 1, 1.4),
  badge: metal('#e4e2da', .35, .5),
  steel: metal('#9a9b90', .52, .45, .4),
  hub: metal('#6b6b62', .55, .5, .4),
  nut: metal('#4a453c', .6, .55, .3),
  bumper: metal('#8e8f87', .5, .35, .45),
  rubber: dull('#181817', .8),
  tyre: metal('#292826', .78, 0, .22),
  black: () => metal('#1d1e1c', .45, .2, .4)(),
  plastic: dull('#262724', .62),
  chassis: metal('#1f1e1b', .62, .4, .25),
  tank: metal('#2a2b28', .45, .45, .4),
  rust: metal('#54382a', .8, .35, .2),
  underside: dull('#11100e', .95, T.DoubleSide),
  cavity: dull('#060605', 1, T.DoubleSide),
  gap: dull('#0c100d', .9, T.DoubleSide),
  liner: dull('#4c4e46', .8, T.DoubleSide),
  trim: dull('#3b3b35', .75),
  dash: dull('#232421', .55),
  seat: dull('#3d342c', .6),
  towel: dull('#a8a492', .98, T.DoubleSide),
  paper: dull('#b9b3a0', .95),
  cloth: dull('#6e5c3c', .95),
  flask: metal('#8a2e22', .35, .3),
  red: lens('#7c0f0a'), amber: lens('#c46a0c'), white: lens('#bdbcb0'), fog: lens('#c9901a'),
  bulb: () => new T.MeshStandardMaterial({ color: '#f4eed8', roughness: .2, emissive: '#2a281e' }),
  lens: pane('#69747a', .12, .7),
  glass: pane('#56696d', .18, 1.1),
  screen: pane('#354647', .16, .8),
  film: () => new T.MeshLambertMaterial({ map: screenDirt(), transparent: true, depthWrite: false }),
}

export function material(name: string, livery: Livery): T.Material {
  const { cab, box, number } = livery
  if (name === 'cab') return share('cab' + cab, () => {
    const finish = cabFinish()
    const paint = coat(cabPaint(cab), 1, T.DoubleSide)
    paint.bumpMap = finish
    paint.bumpScale = .006
    paint.roughnessMap = paint.clearcoatRoughnessMap = finish
    paint.clearcoatRoughness = .75
    return paint
  })
  if (name === 'boxr') return share('boxr' + box, () => coat(boxPaint(box, 1), .42))
  if (name === 'boxl') return share('boxl' + box, () => coat(boxPaint(box, -1), .42))
  if (name === 'boxm') return share('boxm' + box, () => coat(boxEnds(box), .5))
  if (name === 'plate_f' || name === 'plate_r') return share(name + number, () => new T.MeshStandardMaterial({
    map: platePaint(name === 'plate_f', number), roughness: .35, envMap: streetReflection(), envMapIntensity: .3 }))
  return share(name, makers[name] ?? dull('#222320'))
}
