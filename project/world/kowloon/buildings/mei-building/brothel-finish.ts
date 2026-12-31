// The room shell of the 2/F brothel and the corner behind the stair: walls, floors, ceilings, casement windows and
// the corner door, modelled by tools/blender/b1/shell2f.py after the 1/F home's shell. The surfaces are the
// scans the lane already uses (public/surfaces), tinted to the rooms, with the dado, damp, smoke and pockmarks
// drawn here. Every mesh stays out of the floor's light bake, which is matched by mesh count.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { tag } from '../../../../../engine/tag'
import { painted, scan } from '../../../../materials/scans'
import cornerFloor from '../../../../components/architecture/b1-parts/paint/painted-cornerfloor-color.webp'
import type { ScanId } from '../../../../materials/scan-catalog'
import { brothelSouthWall } from './brothel-south-wall'
import { reliefLight } from './clinic-walls'
import { floorY } from './plan'

export const shell2fParts = ['wall-north', 'wall-south', 'wall-west', 'wall-east', 'floor', 'ceiling', 'window-east',
  'window-south', 'corner-walls', 'corner-floor', 'corner-ceiling', 'corner-window', 'corner-door']

export type Look = {
  scan: ScanId, color: string,
  // The scan's mean linear brightness, so 'color' is what the surface averages, and how much of its contrast to keep.
  mean: number, contrast?: number, rough?: number, relief?: number,
  // Oil paint dado up to this height in metres; bare render colour where the scan's paint has gone.
  dado?: [number, string], render?: string,
  // Pockmarks, damp at the foot and smoke under the ceiling, 0 to 1. Fill stands in for the room's lamps: the
  // shell is not in the light bake, and the booths and the back rooms get little light of their own.
  pocks?: number, damp?: number, smoke?: number, fill?: number,
  // Dirt along the foot of the walls and in the corners; uneven tone over half a metre; how deep the scan's flaked
  // patches sit, in mm.
  edge?: number, mottle?: number, peel?: number,
  // Sunk grout round the floor tiles, in mm, on the scan's own 22.6 cm grid.
  grout?: number,
  // A repainted picture that takes the scan's place; its mean brightness matches.
  picture?: string,
  // Leaks from the floor above: brown tide rings, and plaster fallen away to the slab round rusting bars. 0 to 1.
  leak?: number,
  // Tiles that have cracked, lost a corner or been patched with cement, and a path walked pale.
  broken?: number,
}
const peel = 'peeling_painted_wall', crumble = 'cracked_concrete_wall', planks = 'weathered_brown_planks'
const looks: Record<string, Look> = {
  wall: { scan: peel, mean: .193, color: '#c08581', render: '#a99c86', dado: [1.1, '#74363a'], relief: 2.6, pocks: 1, damp: 1, smoke: 1, fill: .13, edge: .7, mottle: .5, peel: 3 },
  cwall: { scan: crumble, mean: .45, color: '#b4b1a0', contrast: .75, relief: 1.5, pocks: .7, damp: 1, smoke: .7, edge: .7, mottle: .25 },
  floor: { scan: 'dirty_tiles', mean: .028, color: '#8d5645', contrast: 1, rough: .6, relief: 2.5, fill: .09, edge: 1, mottle: .7, grout: 5, broken: 1 },
  cfloor: { scan: 'concrete_floor_worn_001', picture: cornerFloor, mean: .093, color: '#85857a', contrast: 2.6, rough: .8, relief: 2.5, pocks: .4, edge: 1, mottle: .45 },
  ceil: { scan: crumble, mean: .45, color: '#b7a78a', contrast: .35, relief: .7, pocks: .1, fill: .08, edge: .6, mottle: .6, smoke: .5, leak: 1 },
  cceil: { scan: crumble, mean: .45, color: '#9b988a', contrast: .45, relief: 1, pocks: .25, edge: .6, mottle: .5 },
  door: { scan: planks, mean: .084, color: '#6e2f29', contrast: .75, rough: .55, relief: 1.3, edge: .8, mottle: .7, pocks: .3, fill: .08 },
  // Frames, casings and skirting: the same old gloss over timber, brushed, chipped and grimed by hands.
  paint: { scan: planks, mean: .084, color: '#672a26', contrast: .6, rough: .6, relief: 1.2, edge: .8, mottle: .7, pocks: .5, fill: .09 },
  cpaint: { scan: planks, mean: .084, color: '#557868', contrast: .65, rough: .65, relief: 1.2, edge: .8, mottle: .65, pocks: .5 },
}

// Switches, stone and shadow gaps: scans too, so nothing is one flat colour up close. Joinery and ironmongery come
// from the shared part library (components/architecture/b1-parts/materials.ts).
const plaster = 'plastered_wall', concrete = 'concrete_floor_worn_001'
Object.assign(looks, {
  switch: { scan: plaster, mean: .4, color: '#c2b99c', contrast: 2.5, rough: .5 },
  sill: { scan: concrete, mean: .093, color: '#817c70', contrast: 3, fill: .08 },
} satisfies Record<string, Look>)

const vec = (color: string) => `vec3(${new T.Color(color).toArray().map(v => v.toFixed(4)).join(',')})`

// The 3/F sewing workshop has the same shell, one floor up, in its own colours (sewing-finish.ts).
export function scanned(name: string, look: Look, floor = 2, key = 'sh2', tint = 'vec3(1., .5, .55)') {
  const { contrast = 1, rough = 1, relief = 1, pocks = 0, damp = 0, smoke = 0, fill = 0, edge = 0, mottle = 0, peel = 0, grout = 0, leak = 0, broken = 0, dado, render } = look
  // Walls show both sides of their lifted flakes.
  const m = new T.MeshStandardMaterial({ ...scan(look.scan, look.picture ? painted(look.picture) : undefined), color: look.color, roughness: rough, side: name.endsWith('wall') ? T.DoubleSide : T.FrontSide,
    normalScale: new T.Vector2(relief, relief) })
  m.name = key + '-' + name
  // For the Unreal export: only the brightness of the scan shows (`tone` below).
  m.userData.chunkGrey = true
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float roomHeight; varying vec2 roomPlan;\n' + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      vec4 roomPoint = modelMatrix * vec4(transformed, 1.);
      roomHeight = roomPoint.y - ${floorY(floor).toFixed(3)};
      roomPlan = roomPoint.xz;`)
    shader.fragmentShader = `varying float roomHeight; varying vec2 roomPlan;
      // How near the point is to where two faces of the brothel or the corner room meet, 0 to 1.
      float shNook(vec2 p, float h) {
        float x = min(abs(p.x + 8.35), min(abs(p.x + 1.6), p.y < -2.09 ? abs(p.x + 6.07) : 9.));
        float z = p.y < -2.09 ? min(abs(p.y + 4.15), abs(p.y + 2.15)) : min(abs(p.y + 2.03), abs(p.y - 3.05));
        float y = min(abs(h), abs(h - 2.52));
        float second = x + z + y - min(x, min(y, z)) - max(x, max(y, z));
        return 1. - smoothstep(0., .22, second);
      }
      float shHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float shNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
        return mix(mix(shHash(i), shHash(i + vec2(1, 0)), f.x), mix(shHash(i + vec2(0, 1)), shHash(i + 1.), f.x), f.y);
      }
      // Chips, one to a cell at most: a ragged, stretched outline, a flat floor 1 deep and a lip of paint (below 0)
      // standing round it.
      float shPit(vec2 p, float cell, float share) {
        vec2 q = p / cell, i = floor(q), f = fract(q) - .5;
        float pick = shHash(i + 7.3);
        if (pick > share) return 0.;
        float r = .09 + .17 * shHash(i + 3.1), turn = 6.28 * shHash(i + 5.9);
        vec2 at = f - (vec2(shHash(i), shHash(i + 1.7)) - .5) * .3;
        at = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * at * vec2(1., 1.5 + shHash(i + 2.2));
        at += (vec2(shNoise(p * 55.), shNoise(p * 55. + 5.)) - .5) * r * 2. + (shNoise(p * 170.) - .5) * r * .7;
        float d = length(at) / r;
        return smoothstep(1.04, .84, d) * (.75 + .25 * shNoise(p * 310.)) - .3 * smoothstep(.98, 1.08, d) * smoothstep(1.4, 1.1, d);
      }
      // The grout lines of dirty_tiles, ten tiles across the picture: 1 in the joint, 0 on the tile.
      float shGrout(vec2 uv) {
        vec2 d = abs(fract(uv * 10. - vec2(.956, .237) + .5) - .5) * .226;
        // The joint runs wide where the arris has crumbled and closes where dirt has packed it.
        return 1. - smoothstep(.002, .0075, min(d.x, d.y) + (shNoise(uv * 700.) - .5) * .0012 + (shNoise(uv * 55.) - .5) * .006);
      }
      float shDepth(vec2 p, float cloud) {
        return clamp(shPit(p, .13, ${(.11 * pocks).toFixed(3)}) * (.7 + .3 * cloud) + shPit(p + 4.2, .047, ${(.022 * pocks).toFixed(3)})
          + shPit(p + 9.6, .29, ${(.14 * pocks).toFixed(3)}), -.3, 1.);
      }
      ` + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 pigment = texture2D(map, vMapUv).rgb;
        float tone = max(0., 1. + (dot(pigment, vec3(.31, .57, .12)) / ${look.mean.toFixed(4)} - 1.) * ${contrast.toFixed(2)});
        vec2 metres = vMapUv * ${(name.endsWith('wall') ? (name === 'wall' ? 1.8 : 2.2) : 2.4).toFixed(2)};
        float cloud = shNoise(metres * 2.3) * .65 + shNoise(metres * 9.) * .35;
        float pit = shDepth(metres, cloud);
        float gone = ${peel ? '1. - smoothstep(.02, .1, pigment.r - pigment.g)' : '0.'};
        float high = roomHeight + (cloud - .5) * .35 + (shNoise(metres * 27.) - .5) * .12;
        vec3 finish = diffuse;
        ${dado ? `{
          // A painted line: ruled by hand, so it wanders a few millimetres but stays sharp, with a dark band over the
          // join whose upper edge catches the light.
          float above = roomHeight - ${dado[0].toFixed(2)} + (shNoise(metres * 1.6) - .5) * .007 + (shNoise(metres * 75.) - .5) * .0016;
          finish = mix(${vec(dado[1])}, finish, smoothstep(-.0012, .0012, above));
          float band = 1. - smoothstep(.0072, .0088, abs(above));
          finish = mix(finish, ${vec('#4a2220')} * (.85 + .3 * shNoise(metres * 40.)), band * (.95 - .5 * smoothstep(.7, .9, shNoise(metres * 17.))));
          finish *= 1. + .5 * (1. - smoothstep(.0012, .0024, abs(above - .0095))) - .3 * (1. - smoothstep(.0012, .0026, abs(above + .0105)));
          // Years of the dado: newer paint slapped over old damage, chalky fading, the rub of shoulders and
          // bundles, and drips of the last coat running down from the line.
          float dadoIn = 1. - smoothstep(-.012, -.009, above);
          float repaint = shNoise(metres * vec2(2.3, 3.1) + 31.) + (shNoise(metres * 38.) - .5) * .09;
          finish *= mix(vec3(1.), vec3(1.3, 1.16, 1.02), dadoIn * smoothstep(.66, .672, repaint));
          float chalk = smoothstep(.45, .8, shNoise(metres * 3.4 + 5.) * .7 + shNoise(metres * 13.) * .3);
          finish = mix(finish, finish * .6 + ${vec('#8d6a68')} * .42, dadoIn * chalk * .6);
          float rub = exp(-pow((roomHeight - .82 - (shNoise(metres * 2.) - .5) * .25) / .13, 2.));
          finish *= mix(vec3(1.), vec3(.55, .47, .42), dadoIn * rub * smoothstep(.35, .75, shNoise(metres * vec2(5., 14.))) * .85);
          float run = floor(metres.x / .023), reach = shHash(vec2(run, 4.));
          float drip = step(.8, shHash(vec2(run, 9.))) * (1. - smoothstep(.0022, .0038, abs(fract(metres.x / .023) - .5) * .023))
            * (1. - smoothstep(.04 + .2 * reach, .05 + .2 * reach, -above)) * step(above, -.008);
          finish *= 1. - .3 * drip;
        }` : ''}
        ${render ? `{
          float bare = 1. - smoothstep(.03, .09, pigment.r - pigment.g);
          // Where paint has gone the sandy render shows its grain, with darker grit and pale lime.
          float grit = shNoise(metres * 190.), sand = shNoise(metres * 55.) * .6 + grit * .4;
          vec3 under = ${vec(render)} * 1.25 * (.62 + .76 * sand);
          under = mix(under, ${vec('#3f362b')}, smoothstep(.74, .86, shNoise(metres * 120. + 3.)) * .8);
          // In the middle of the bigger falls the render has come away too, down to the brick and its mortar.
          float core = bare;
          for (int k = 0; k < 4; k++) {
            vec3 next = texture2D(map, vMapUv + vec2(k < 2 ? (k == 0 ? .012 : -.012) : 0., k > 1 ? (k == 2 ? .012 : -.012) : 0.)).rgb;
            core += 1. - smoothstep(.03, .09, next.r - next.g);
          }
          core = smoothstep(.58, .66, core / 5. * (.45 + 1.1 * shNoise(metres * 5. + 8.)));
          vec2 lay = vec2(metres.x / .22 + .5 * mod(floor(metres.y / .068), 2.), metres.y / .068), in1 = fract(lay);
          float joint = max(1. - smoothstep(.02, .05, min(in1.x, 1. - in1.x) + (sand - .5) * .05), 1. - smoothstep(.08, .18, min(in1.y, 1. - in1.y) + (sand - .5) * .15));
          vec3 brick = mix(${vec('#86432c')}, ${vec('#a8684a')}, shHash(floor(lay))) * (.6 + .8 * sand);
          under = mix(under, mix(brick, ${vec('#8f867a')} * (.7 + .6 * sand), joint), core);
          finish = mix(finish, under, bare);
          // The lip of the old paint throws its shadow into the hollow.
          vec3 over = texture2D(map, vMapUv + vec2(-.0012, .004)).rgb;
          finish *= 1. - .5 * bare * smoothstep(.03, .09, over.r - over.g);
        }` : ''}
        finish *= tone * (.86 + .28 * cloud);
        finish = mix(finish, ${vec('#8d7d66')} * (.6 + .8 * shNoise(metres * 300.)), smoothstep(.05, .35, pit) * .85);
        finish *= (1. - .22 * smoothstep(.5, 1., pit)) * (1. + .7 * max(0., -pit));
        // Brush marks in the paint, along the run, and uneven fading a hand or two across.
        ${name === 'wall' ? `// A wall is rolled and slapped on in short strokes every way, never ruled sideways.
        vec2 swirl = metres + vec2(shNoise(metres * 6.), shNoise(metres * 6. + 7.)) * .16;
        float brush = mix(shNoise(swirl * vec2(95., 17.)), shNoise(swirl.yx * vec2(70., 21.) + 3.), smoothstep(.35, .65, shNoise(metres * 5. + 2.))) * .65 + shNoise(metres * 130.) * .35,` :
        'float brush = shNoise(metres * vec2(9., 240.) + shNoise(metres * 4.) * 3.),'} wash = shNoise(metres * 4.3 + 21.) * .6 + shNoise(metres * 17.) * .4;
        finish *= (.91 + .18 * brush) * mix(vec3(.86, .84, .8), vec3(1.14, 1.12, 1.12), smoothstep(.25, .75, wash));
        finish *= clamp(1. + .9 * (shDepth(metres + vec2(0., .005), cloud) - shDepth(metres - vec2(0., .005), cloud)), .45, 1.5);
        ${peel ? `{
          vec3 over = texture2D(map, vMapUv + vec2(0., .0025)).rgb, under = texture2D(map, vMapUv - vec2(0., .0025)).rgb;
          float a = 1. - smoothstep(.02, .1, over.r - over.g), b = 1. - smoothstep(.02, .1, under.r - under.g);
          finish *= 1. + .4 * (a - b);
        }` : ''}
        ${grout ? `finish *= .8 + .4 * shHash(floor(vMapUv * 10. - vec2(.956, .237)) + 3.);
        finish = mix(finish, ${vec('#3b2c22')} * (.7 + .6 * shNoise(metres * 90.)), shGrout(vMapUv) * .85);
        finish *= 1. + .45 * (shGrout(vMapUv + vec2(0., .0022)) - shGrout(vMapUv - vec2(0., .0022)));` : ''}
        ${broken ? `{
          vec2 q = vMapUv * 10. - vec2(.956, .237), tile = floor(q), f = fract(q);
          float pick = shHash(tile + 11.), jag = (shNoise(metres * 45.) - .5) * .12 + (shNoise(metres * 160.) - .5) * .04;
          vec3 cement = ${vec('#6a5646')} * (.75 + .5 * shNoise(metres * 60.)) * (.85 + .3 * shNoise(metres * 11.));
          // A tile lifted and the hole filled with mortar.
          if (pick < .045) finish = mix(finish, cement, smoothstep(.02, .05, min(min(f.x, f.y), 1. - max(f.x, f.y)) + jag * .5));
          // Cracks run edge to edge, forking off the straight.
          float turn = 6.28 * shHash(tile + 2.), line = dot(f - .5, vec2(cos(turn), sin(turn))) - (shHash(tile + 4.) - .5) * .5 + jag;
          float crack = (pick > .045 && pick < .24) ? 1. - smoothstep(.006, .022, abs(line)) : 0.;
          finish = mix(finish, ${vec('#2a1c14')}, crack * .85);
          if (pick > .045 && pick < .1) finish *= 1. + .16 * sign(line);
          // Corners knocked off down to the bed.
          vec2 near = min(f, 1. - f), corner = tile * 3. + step(.5, f);
          float chip = shHash(corner + 31.) < .1 ? 1. - smoothstep(-.01, .015, near.x + near.y - .1 - .2 * shHash(corner + 5.) + jag) : 0.;
          finish = mix(finish, cement * .55, chip);
          // Feet have worn the glaze off a way through from the stair to the rooms.
          float path = (1. - smoothstep(.15, .65, abs(roomPlan.y - .45 - .3 * sin(roomPlan.x * 1.3)))) * smoothstep(.3, .7, shNoise(metres * 2.6));
          finish = mix(finish, finish * 1.3 + ${vec('#5a463a')} * .12, path * .55 * (1. - shGrout(vMapUv)));
        }` : ''}
        finish = mix(finish, finish * vec3(.42, .34, .24), ${damp.toFixed(2)} * (1. - smoothstep(.05, .5, high)));
        finish = mix(finish, finish * vec3(.62, .48, .32), ${damp.toFixed(2)} * (1. - smoothstep(0., .07, abs(high - .52))) * .35 * smoothstep(.35, .65, shNoise(metres * 3.1)));
        float blotch = shNoise(metres * 1.7 + 11.) * .6 + shNoise(metres * 6.3) * .4;
        finish *= mix(vec3(1.), vec3(.62, .55, .47), ${mottle.toFixed(2)} * smoothstep(.45, .75, blotch));
        finish *= mix(vec3(1.), vec3(.38, .3, .22), ${edge.toFixed(2)} * shNook(roomPlan, roomHeight) * (.45 + .55 * shNoise(metres * 14.)));
        finish = mix(finish, finish * vec3(.66, .55, .38), ${smoke.toFixed(2)} * smoothstep(1.9, 2.55, high));
        ${leak ? `{
          vec2 wander = vec2(shNoise(metres * 7.), shNoise(metres * 7. + 9.)) * .22 + vec2(shNoise(metres * 29.), shNoise(metres * 29. + 4.)) * .045;
          float wet = shNoise((metres + wander) * 1.35 + 3.7) * .8 + shNoise((metres + wander) * 4.1) * .2;
          // Each drying leaves its own tide line inside the last.
          finish *= mix(vec3(1.), vec3(.82, .68, .46), smoothstep(.6, .63, wet) * ${leak.toFixed(2)});
          float tide = (1. - smoothstep(.004, .016, abs(wet - .612))) + .6 * (1. - smoothstep(.003, .012, abs(wet - .668)));
          finish = mix(finish, ${vec('#4e321c')}, min(1., tide) * .6 * ${leak.toFixed(2)});
          float fallen = shNoise((metres + wander * 1.6) * 1.9 + 17.) * .75 + shNoise((metres + wander) * 6.) * .25;
          float open = smoothstep(.742, .748, fallen) * smoothstep(.45, .6, wet);
          vec3 slab = ${vec('#6d675c')} * (.55 + .9 * shNoise(metres * 85.)) * (.8 + .4 * shNoise(metres * 19.));
          // Reinforcing bars rusting through, and the shadow under the broken edge of the render.
          float bar = 1. - smoothstep(.006, .009, abs(fract((metres.x + metres.y * .08) / .15) - .5) * .15);
          slab = mix(slab, ${vec('#6a3318')} * (.6 + .8 * shNoise(metres * 160.)), bar);
          slab = mix(slab, slab * .35 * vec3(1., .9, .8), 1. - smoothstep(.748, .764, fallen));
          finish = mix(finish, slab, open);
          finish *= 1. + .35 * (smoothstep(.728, .736, fallen) - smoothstep(.742, .748, fallen)) * smoothstep(.45, .6, wet);
        }` : ''}
        diffuseColor.rgb = finish;
      `)
      // Soft light ignores a normal map; the clinic's chunk puts the tilt back.
      .replace('#include <lights_fragment_maps>', reliefLight)
      // A little of the surface's own colour, rose in the brothel.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * ${tint} * ${fill.toFixed(3)};`)
      // The pits are bent into the light from the same field that colours them, about 4 mm deep. The slope is read
      // from the field itself, so it stays smooth up close.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
          vec2 s0 = dFdx(metres), s1 = dFdy(metres);
          float way = sign(s0.x * s1.y - s1.x * s0.y);
          vec3 east = normalize(q0 * s1.y - q1 * s0.y) * way, up = normalize(q1 * s0.x - q0 * s1.x) * way;
          vec2 slope = vec2(shDepth(metres + vec2(.0012, 0.), cloud) - pit, shDepth(metres + vec2(0., .0012), cloud) - pit) * (-.009 / .0012);
          ${grout ? `float t0 = shGrout(vMapUv);
          slope += vec2(shGrout(vMapUv + vec2(.0006, 0.)) - t0, shGrout(vMapUv + vec2(0., .0006)) - t0)
            * (-${(grout / 1000).toFixed(4)} / (.0006 * 2.26));` : ''}
          ${peel ? `vec2 east1 = vec2(.0016, 0.), up1 = vec2(0., .0016);
          vec3 a0 = texture2D(map, vMapUv).rgb, a1 = texture2D(map, vMapUv + east1).rgb, a2 = texture2D(map, vMapUv + up1).rgb;
          float g0 = 1. - smoothstep(.02, .1, a0.r - a0.g);
          slope += vec2(1. - smoothstep(.02, .1, a1.r - a1.g) - g0, 1. - smoothstep(.02, .1, a2.r - a2.g) - g0)
            * (-${(peel / 1000).toFixed(4)} / (.0016 * 1.8));
          // Grain on the bare render.
          float grain0 = shNoise(metres * 120.);
          slope += g0 * vec2(shNoise((metres + vec2(.002, 0.)) * 120.) - grain0, shNoise((metres + vec2(0., .002)) * 120.) - grain0) * (.0022 / .002);` : ''}
          normal = normalize(normal - slope.x * east - slope.y * up);
        }`)
  }
  m.customProgramCacheKey = () => key + floor + name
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

// Frosted panes: pressed ripples that catch the lamps, a dim uneven glow from outside, run marks and grime.
export function frosted() {
  const m = new T.MeshStandardMaterial({ color: '#6f8580', roughness: .07, normalMap: scan(plaster).normalMap,
    normalScale: new T.Vector2(.9, .9) })
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 paneAt;\n' + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      paneAt = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = `varying vec3 paneAt;
      float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
        return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + 1.), f.x), f.y);
      }
      // Octaves turned against each other so the lattice never shows.
      float gSoft(vec2 p) {
        mat2 turn = mat2(.8, -.6, .6, .8);
        return gNoise(turn * p) * .55 + gNoise(turn * turn * p * 2.1 + 7.) * .3 + gNoise(turn * turn * turn * p * 4.3 + 13.) * .15;
      }\n` + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 pane = vec2(paneAt.x + paneAt.z, paneAt.y);
        float sky = gSoft(pane * 3.2), ripple = gSoft(pane * 55.);
        float run = smoothstep(.55, .8, gNoise(vec2(pane.x * 45., pane.y * 3.)));
        float dirt = smoothstep(.45, .8, gSoft(pane * 8.));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), dirt * .8);
        totalEmissiveRadiance += vec3(.05, .085, .095) * (.35 + 1.3 * sky) * (.88 + .24 * ripple) * (1. - .45 * dirt) * (1. - .3 * run);`)
  }
  m.customProgramCacheKey = () => 'sh2-glass'
  return m
}

// The brothel's panes are pressed glass: small dimpled cells, each a weak lens, with the window bars dim behind and
// one old crack.
function pressedGlass() {
  const m = frosted(), ripple = m.onBeforeCompile
  m.onBeforeCompile = (shader, renderer) => {
    ripple.call(m, shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), dirt * .8);', `
        // Rolled cathedral glass: uneven dimples of two sizes with bright ridges between, none on a grid.
        vec2 bent = pane + (vec2(gSoft(pane * 41.), gSoft(pane * 41. + 19.)) - .5) * .014;
        vec2 cell = bent / .0165, at = floor(cell);
        float near = 9., next = 9.; vec2 lean = vec2(0.);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 c = at + vec2(i, j);
          vec2 away = cell - c - vec2(gHash(c), gHash(c + 17.3));
          float d = length(away);
          if (d < near) { next = near; near = d; lean = away; } else next = min(next, d);
        }
        float ridge = 1. - smoothstep(.02, .14, next - near);
        float press = .82 + .34 * dot(lean, vec2(-.5, .8)) + .48 * ridge;
        // The iron bars outside stand sharp enough to count, and one rail crosses them.
        float bar = 1. - smoothstep(.0065, .0095, abs(fract(pane.x / .135 + (gSoft(pane * 30.) - .5) * .06) - .5) * .135);
        bar = max(bar, 1. - smoothstep(.008, .011, abs(pane.y - 7.12 + (gSoft(pane * 30.) - .5) * .008)));
        press *= 1. - .66 * bar;
        // Blows that starred the glass: straight splits running from a crushed eye, joined by short chords.
        float split = 0., eye = 0., tape = 0.;
        for (int n = 0; n < 3; n++) {
          vec2 hit = n == 0 ? vec2(.2, 7.34) : n == 1 ? vec2(-1.62, 7.5) : vec2(-.31, 6.92);
          vec2 q = pane - hit; float far = length(q), turn = atan(q.y, q.x) / 6.2832 + .5;
          float spoke = floor(turn * 9.), pick = gHash(vec2(spoke, float(n)));
          float aim = (spoke + .2 + .6 * pick) / 9., off = abs(turn - aim) * 6.2832 * far + (gNoise(q * 90.) - .5) * .0022;
          split = max(split, (1. - smoothstep(.0007, .0022, abs(off))) * (1. - smoothstep(.07 + .15 * pick, .1 + .18 * pick, far)));
          float hoop = abs(far - .034 - .012 * pick);
          split = max(split, (1. - smoothstep(.0003, .0013, hoop)) * step(.4, gHash(vec2(spoke, 7. + float(n)))));
          eye = max(eye, 1. - smoothstep(.004, .012, far + (gNoise(q * 300.) - .5) * .008));
          if (n == 0) {
            vec2 strip = mat2(.83, -.55, .55, .83) * q;
            tape = (1. - smoothstep(.017, .019, abs(strip.y + (gNoise(strip * 200.) - .5) * .003))) * (1. - smoothstep(.092, .096, abs(strip.x) + (gNoise(strip * 120.) - .5) * .01));
          }
        }
        press = mix(press, 2.4, split * .9);
        press *= 1. - .75 * eye;
        // A pane or two replaced with a different glass.
        press *= .86 + .28 * gHash(floor(vec2(pane.x / .405, pane.y / .52)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), dirt * .8);`)
      .replace('* (1. - .45 * dirt) * (1. - .3 * run);', `* (1. - .45 * dirt) * (1. - .3 * run) * press;
        // Yellowed paper tape holding the star together: it blocks the daylight and takes the room's own.
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .27, .14) * (.8 + .4 * gSoft(pane * 160.)), tape);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.05, .032, .016), tape);`)
  }
  m.customProgramCacheKey = () => 'sh2-pressed-glass'
  return m
}

let made: Map<string, T.Material> | undefined
function finishes() {
  if (made) return made
  made = new Map(Object.entries(looks).map(([name, look]) => ['sh2-' + name, scanned(name, look)]))
  const cotton = flowered()
  made.set('sh2-cloth', new T.MeshStandardMaterial({ map: cotton, normalMap: scan('plastered_wall').normalMap, roughness: .95, side: T.DoubleSide,
    emissive: '#6a5055', emissiveMap: cotton }))
  made.set('sh2-glass', pressedGlass())
  return made
}

// What a tap on a part of the shell is narrated as, where it is not plain wall. Call before the finishes replace
// the modelled materials, whose names it reads.
export function tagShell(g: T.Object3D) {
  for (const part of g.children) part.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const material = (o.material as T.Material).name, name = part.name
    const doc = material === 'sh2-cloth' ? 'room-halfcurtain' : material === 'sh2-switch' ? 'room-switch'
      : name.includes('window') ? 'room-window' : name.endsWith('floor') ? 'room-floor' : name.endsWith('ceiling') ? 'room-ceiling'
      : name.endsWith('door') ? 'home-doorframe' : undefined
    if (doc) tag(o, doc)
  })
}

export function brothelSurfaces(parent: T.Object3D) {
  const g = new T.Group()
  for (const part of shell2fParts) b1Part(g, 'sh2-' + part)
  tagShell(g)
  g.traverse(o => {
    o.userData.excludeFromBake = true
    if (o instanceof T.Mesh) o.material = finishes().get((o.material as T.Material).name) ?? o.material
  })
  brothelSouthWall(g, name => finishes().get(name))
  parent.add(g)
}
