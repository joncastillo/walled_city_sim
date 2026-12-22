// The room shell of the 2/F brothel and the corner behind the stair: walls, floors, ceilings, casement windows and
// the corner door, modelled by tools-project/blender/b1/shell2f.py after the 1/F home's shell. The surfaces are the
// scans the lane already uses (public/surfaces), tinted to the rooms, with the dado, damp, smoke and pockmarks
// drawn here. Every mesh stays out of the floor's light bake, which is matched by mesh count.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { scan } from '../../../../materials/scans'
import type { ScanId } from '../../../../materials/scan-catalog'
import { floorY } from './plan'

export const shell2fParts = ['wall-north', 'wall-south', 'wall-west', 'wall-east', 'floor', 'ceiling', 'window-east',
  'window-south', 'corner-walls', 'corner-floor', 'corner-ceiling', 'corner-window', 'corner-door']

type Look = {
  scan: ScanId, color: string,
  // The scan's mean linear brightness, so 'color' is what the surface averages, and how much of its contrast to keep.
  mean: number, contrast?: number, rough?: number, relief?: number,
  // Oil paint dado up to this height in metres; bare render colour where the scan's paint has gone.
  dado?: [number, string], render?: string,
  // Pockmarks, damp at the foot and smoke under the ceiling, 0 to 1. Fill stands in for the room's lamps: the
  // shell is not in the light bake, and the booths and the back rooms get little light of their own.
  pocks?: number, damp?: number, smoke?: number, fill?: number,
}
const peel = 'peeling_painted_wall', crumble = 'cracked_concrete_wall', planks = 'weathered_brown_planks'
const looks: Record<string, Look> = {
  wall: { scan: peel, mean: .193, color: '#c08581', render: '#a99c86', dado: [1.1, '#74363a'], relief: 1.6, pocks: 1, damp: 1, smoke: 1, fill: .16 },
  cwall: { scan: crumble, mean: .45, color: '#b4b1a0', contrast: .75, relief: 1.2, pocks: .7, damp: 1, smoke: .7 },
  floor: { scan: 'dirty_tiles', mean: .028, color: '#8d5645', contrast: .8, rough: .6, fill: .1 },
  cfloor: { scan: 'concrete_floor_worn_001', mean: .093, color: '#85857a', contrast: 2.2, rough: .8 },
  ceil: { scan: crumble, mean: .45, color: '#b7a78a', contrast: .35, relief: .7, pocks: .25, fill: .1 },
  cceil: { scan: crumble, mean: .45, color: '#9b988a', contrast: .45, relief: .8, pocks: .25 },
  door: { scan: planks, mean: .084, color: '#6e2f29', contrast: .65, rough: .55, relief: .6 },
  paint: { scan: planks, mean: .084, color: '#672a26', contrast: .5, rough: .55, relief: .6, fill: .1 },
  cpaint: { scan: planks, mean: .084, color: '#557868', contrast: .7, rough: .6, relief: .6 },
}

// Ironmongery, switches, stone and shadow gaps: scans too, so nothing is one flat colour up close.
const rust = 'rusty_metal_02', plaster = 'plastered_wall', concrete = 'concrete_floor_worn_001'
Object.assign(looks, {
  steel: { scan: rust, mean: .31, color: '#77736a', contrast: .7, rough: .55 },
  brass: { scan: rust, mean: .31, color: '#97793c', contrast: .8, rough: .45 },
  iron: { scan: rust, mean: .31, color: '#54372a', rough: .8 },
  conduit: { scan: rust, mean: .31, color: '#7f7d70', contrast: .45, rough: .65 },
  switch: { scan: plaster, mean: .4, color: '#c2b99c', contrast: 2.5, rough: .5 },
  // Frosted panes: the grime and pitting of a scan, faintly lit from outside.
  glass: { scan: concrete, mean: .093, color: '#93a89e', contrast: 2.5, rough: .25, relief: 2, fill: .12 },
  sill: { scan: concrete, mean: .093, color: '#817c70', contrast: 3, fill: .08 },
  gap: { scan: concrete, mean: .093, color: '#241a12', contrast: 3 },
} satisfies Record<string, Look>)

const vec = (color: string) => `vec3(${new T.Color(color).toArray().map(v => v.toFixed(4)).join(',')})`

function scanned(name: string, look: Look) {
  const { contrast = 1, rough = 1, relief = 1, pocks = 0, damp = 0, smoke = 0, fill = 0, dado, render } = look
  // Walls show both sides of their lifted flakes.
  const m = new T.MeshStandardMaterial({ ...scan(look.scan), color: look.color, roughness: rough, side: name.endsWith('wall') ? T.DoubleSide : T.FrontSide,
    normalScale: new T.Vector2(relief, relief) })
  m.name = 'sh2-' + name
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float roomHeight;\n' + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      roomHeight = (modelMatrix * vec4(transformed, 1.)).y - ${floorY(2).toFixed(3)};`)
    shader.fragmentShader = `varying float roomHeight;
      float shHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float shNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
        return mix(mix(shHash(i), shHash(i + vec2(1, 0)), f.x), mix(shHash(i + vec2(0, 1)), shHash(i + 1.), f.x), f.y);
      }
      // Ragged pits, one to a cell at most: depth 0 to 1.
      float shPit(vec2 p, float cell, float share) {
        vec2 q = p / cell, i = floor(q), f = fract(q) - .5;
        float pick = shHash(i + 7.3);
        if (pick > share) return 0.;
        float r = .1 + .3 * shHash(i + 3.1) * shHash(i + 9.7);
        vec2 at = f - (vec2(shHash(i), shHash(i + 1.7)) - .5) * (1. - 2. * r);
        r *= .7 + .6 * shNoise(p * 260.);
        return smoothstep(1., .25, length(at) / r);
      }
      float shDepth(vec2 p, float cloud) {
        return max(shPit(p, .085, ${(.07 * pocks).toFixed(3)}) * (.6 + .4 * cloud), shPit(p + 4.2, .031, ${(.05 * pocks).toFixed(3)}));
      }
      ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 pigment = texture2D(map, vMapUv).rgb;
        float tone = max(0., 1. + (dot(pigment, vec3(.31, .57, .12)) / ${look.mean.toFixed(4)} - 1.) * ${contrast.toFixed(2)});
        vec2 metres = vMapUv * ${(name.endsWith('wall') ? (name === 'wall' ? 1.8 : 2.2) : 2.4).toFixed(2)};
        float cloud = shNoise(metres * 2.3) * .65 + shNoise(metres * 9.) * .35;
        float pit = shDepth(metres, cloud);
        float high = roomHeight + (cloud - .5) * .35;
        vec3 finish = diffuse;
        ${dado ? `finish = mix(${vec(dado[1])}, finish, smoothstep(-.004, .004, roomHeight - ${dado[0].toFixed(2)} + (cloud - .5) * .012));
        finish = mix(finish, ${vec('#4a2220')}, 1. - smoothstep(.007, .012, abs(roomHeight - ${dado[0].toFixed(2)})));` : ''}
        ${render ? `finish = mix(finish, ${vec(render)} * 1.25, 1. - smoothstep(.03, .09, pigment.r - pigment.g));` : ''}
        finish *= tone * (.86 + .28 * cloud);
        finish = mix(finish, ${vec('#8d7d66')} * (.6 + .8 * shNoise(metres * 300.)), smoothstep(.05, .35, pit) * .85);
        finish *= 1. - .45 * smoothstep(.5, 1., pit);
        finish = mix(finish, finish * vec3(.42, .34, .24), ${damp.toFixed(2)} * (1. - smoothstep(.05, .5, high)));
        finish = mix(finish, finish * vec3(.62, .48, .32), ${damp.toFixed(2)} * (1. - smoothstep(0., .035, abs(high - .52))) * .6);
        finish = mix(finish, finish * vec3(.66, .55, .38), ${smoke.toFixed(2)} * smoothstep(1.9, 2.55, high));
        diffuseColor.rgb = finish;
      `)
      // A little of the surface's own colour, rose in the brothel.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .5, .55) * ${fill.toFixed(3)};`)
      // The pits are bent into the light from the same field that colours them, about 4 mm deep. The slope is read
      // from the field itself, so it stays smooth up close.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
          vec2 s0 = dFdx(metres), s1 = dFdy(metres);
          float way = sign(s0.x * s1.y - s1.x * s0.y);
          vec3 east = normalize(q0 * s1.y - q1 * s0.y) * way, up = normalize(q1 * s0.x - q0 * s1.x) * way;
          vec2 slope = vec2(shDepth(metres + vec2(.0012, 0.), cloud) - pit, shDepth(metres + vec2(0., .0012), cloud) - pit) * (-.004 / .0012);
          normal = normalize(normal - slope.x * east - slope.y * up);
        }`)
  }
  m.customProgramCacheKey = () => 'sh2-' + name
  return m
}

// The half curtain's red flowered cotton, the one picture no scan has.
function flowered() {
  const size = 512, data = new Uint8Array(size * size * 4), wrap = (v: number) => ((v % 128) + 128) % 128 - 64
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = wrap(x + Math.floor(y / 128) * 64), v = wrap(y), r = Math.hypot(u, v), turn = Math.atan2(v, u)
    const petal = 25 + 12 * Math.cos(5 * turn), edge = (at: number) => Math.min(1, Math.max(0, at - r + .5))
    // Warp and weft, slubs and a little printing wear.
    const weave = 9 * Math.sin(x * 1.9) * Math.sin(y * 1.9) + 7 * Math.sin(y * .71 + Math.sin(x * .05) * 3) + ((x * 37 + y * 91) % 17) - 8
    const shade = 1 - .16 * Math.min(1, r / petal) * Math.abs(Math.sin(turn * 15))
    const cloth = [146, 40, 46].map((ground, c) => {
      const flower = [212, 146, 126][c] * shade, heart = [222, 184, 90][c]
      return ground + (flower - ground) * edge(petal) + (heart - flower) * edge(10)
    })
    data.set([...cloth.map(c => c + weave), 255], (y * size + x) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

let made: Map<string, T.Material> | undefined
function finishes() {
  if (made) return made
  made = new Map(Object.entries(looks).map(([name, look]) => ['sh2-' + name, scanned(name, look)]))
  const cotton = flowered()
  made.set('sh2-cloth', new T.MeshStandardMaterial({ map: cotton, normalMap: scan('plastered_wall').normalMap, roughness: .95, side: T.DoubleSide,
    emissive: '#6a5055', emissiveMap: cotton }))
  // Metal takes some shine, as the plain finishes did.
  for (const [name, metalness] of [['steel', .55], ['brass', .7], ['iron', .3], ['conduit', .25]] as const)
    (made.get('sh2-' + name) as T.MeshStandardMaterial).metalness = metalness
  return made
}

export function brothelSurfaces(parent: T.Object3D) {
  const g = new T.Group()
  for (const part of shell2fParts) b1Part(g, 'sh2-' + part)
  g.traverse(o => {
    o.userData.excludeFromBake = true
    if (o instanceof T.Mesh) o.material = finishes().get((o.material as T.Material).name) ?? o.material
  })
  parent.add(g)
}
