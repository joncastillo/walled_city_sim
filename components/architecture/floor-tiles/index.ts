// Worn tiled floors laid in the shader over a slab's own finish, so the slab keeps its shape and baked light.
// Drawn by world position at any distance: small glazed mosaic with a border, and polished terrazzo squares.
import type * as T from 'three'
import { weathered } from '../b1-parts/weather'

// [west, east, north, south] on the floor.
export type Area = [number, number, number, number]
export type TiledFloor = {
  // The top of the slab, and the room's parts. A border and the grime follow the edges of their union.
  level: number, areas: Area[],
  // Round patches as [x, z, radius]: floor gullies, dried spills, standing damp and cement repairs.
  drains?: [number, number, number][], spills?: [number, number, number][], damp?: [number, number, number][], patches?: [number, number, number][],
  // Where feet go, as points joined in order.
  path?: [number, number][],
}

const n = (v: number) => v.toFixed(3)

// Shared by both floors: where the floor is, how far to the nearest wall, how far to the walked line.
function setting({ level, areas, path = [] }: TiledFloor) {
  // Signed distance into the union of the areas; parts that touch are overlapped by the caller.
  const into = areas.map(([w, e, no, so]) => `min(min(p.x - ${n(w)}, ${n(e)} - p.x), min(p.y - ${n(no)}, ${n(so)} - p.y))`).reduce((a, b) => `max(${a}, ${b})`)
  const walked = path.slice(1).map(([x, z], i) => {
    const [ax, az] = path[i]
    return `{ vec2 a = vec2(${n(ax)}, ${n(az)}), b = vec2(${n(x)}, ${n(z)}) - a; way = min(way, length(p - a - b * clamp(dot(p - a, b) / dot(b, b), 0., 1.))); }`
  }).join('\n')
  return `
    vec2 p = wearAt.xz;
    float edge = ${into};
    if (edge > 0. && wearUp.y > .7 && abs(wearAt.y - ${n(level)}) < .012) {
    float way = 9.;
    ${walked}
    float broad = wFbm(vec3(p * 2.1, 1.3)), mid = wFbm(vec3(p * 7.5, 4.1)), fine = wNoise(vec3(p * 160., .5));
    float trod = (1. - smoothstep(.12, .55, way + (mid - .5) * .35));
    float soil = (1. - smoothstep(.02, .26, edge + (mid - .5) * .22));
  `
}

const round = ([x, z, r]: [number, number, number], ragged = .5) =>
  `length(p - vec2(${n(x)}, ${n(z)})) / ${n(r)} + (wFbm(vec3(p * ${n(1.1 / r)}, ${n(x)})) - .5) * ${n(ragged * 2)}`

// Spills, damp and cement repairs lie on either floor alike.
function marks({ spills = [], damp = [], patches = [] }: TiledFloor) {
  return [
    ...patches.map(at => `{ float d = ${round(at, .45)};
      float on = 1. - smoothstep(.96, 1., d);
      float lip = smoothstep(.86, .97, d) * on;
      colour = mix(colour, vec3(.2, .185, .155) * (.72 + .4 * mid + .22 * fine) * (1. - .45 * lip), on);
      rough = mix(rough, .92, on); height = mix(height, .0008 + fine * .0007 + mid * .001, on); }`),
    ...spills.map(at => `{ float d = ${round(at)};
      float on = 1. - smoothstep(.8, 1.05, d);
      float tide = on * smoothstep(.72, .9, d);
      float drop = step(.83, wNoise(vec3(p * 55., 7.))) * (1. - smoothstep(1.1, 1.9, d));
      colour *= mix(vec3(1.), vec3(.52, .3, .2), max(on * (.45 + .4 * mid), drop * .8));
      colour *= mix(vec3(1.), vec3(.55, .36, .24), tide * .7);
      rough = mix(rough, .55, on); }`),
    ...damp.map(at => `{ float d = ${round(at)};
      float on = 1. - smoothstep(.82, 1.02, d);
      colour *= 1. - on * .34;
      rough = mix(rough, .07, on); height *= 1. - on * .8; }`),
  ].join('\n')
}

const finishOff = `
    diffuseColor.rgb = colour;
    wearRough = rough;
    wearBump = height;
  }`

/** Square glazed mosaic a finger wide, off-white with a scattered green flower and a double green border, the grout
 *  gone black, tiles lost here and there and patched with cement. */
export function mosaicFloor<M extends T.Material>(source: M, floor: TiledFloor): M {
  const drains = (floor.drains ?? []).map(([x, z, r]) => `{ vec2 q = p - vec2(${n(x)}, ${n(z)}); float d = length(q);
      float wet = 1. - smoothstep(${n(r * 1.6)}, ${n(r * 4.5)}, d + (mid - .5) * ${n(r * 3)});
      colour *= mix(vec3(1.), vec3(.72, .66, .5), wet); rough = mix(rough, .16, wet * .7);
      float cement = 1. - smoothstep(${n(r * 1.45)}, ${n(r * 1.55)}, max(abs(q.x), abs(q.y)));
      colour = mix(colour, vec3(.13, .12, .1) * (.7 + .5 * mid + .25 * fine), cement); height = mix(height, .0003 * fine, cement); rough = mix(rough, .8, cement);
      float grate = 1. - smoothstep(${n(r)} - aa, ${n(r)} + aa, d);
      float slot = step(.55, fract(q.x / ${n(r * .36)} + .25)) * step(d, ${n(r * .72)});
      vec3 iron = mix(vec3(.062, .052, .038), vec3(.105, .05, .022), smoothstep(.45, .7, wNoise(vec3(p * 130., 3.)))) * (.7 + .6 * fine);
      colour = mix(colour, mix(iron, vec3(.004), slot), grate);
      float ring = grate * smoothstep(${n(r * .84)}, ${n(r * .9)}, d);
      colour = mix(colour, iron * 1.5 + vec3(.02, .016, .006), ring * .8);
      // Scum and a few hairs of lint caught at the rim, and two screw heads.
      colour *= 1. - .6 * (1. - smoothstep(${n(r * .05)}, ${n(r * .16)}, abs(d - ${n(r)}))) * smoothstep(.35, .65, mid);
      colour = mix(colour, vec3(.16, .11, .05), 1. - smoothstep(${n(r * .07)}, ${n(r * .1)}, length(vec2(abs(q.x) - ${n(r * .66)}, q.y - ${n(r * .42)}))));
      rough = mix(rough, mix(.45, .95, slot), grate); height = mix(height, -.003 * slot + .0008 * ring, grate); }`).join('\n')
  return weathered(source, 'mosaic ' + JSON.stringify(floor), setting(floor) + `
    const float size = .0245;
    vec2 g = p / size, cell = floor(g), f = fract(g);
    float blur = max(fwidth(g.x), fwidth(g.y));
    float aa = blur * size;
    float seam = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) + (wNoise(vec3(p * 260., 2.)) - .5) * .045;
    float far = smoothstep(.35, .9, blur);
    float face = mix(smoothstep(.05 - blur * .6, .05 + blur * .6, seam), .84, far);
    float pick = wHash(vec3(cell, 3.)), tone = wHash(vec3(cell, 11.));
    vec3 tile = mix(vec3(.37, .355, .28), vec3(.48, .455, .36), tone);
    if (pick > .93) tile = vec3(.36, .33, .23) * (.8 + .4 * tone);
    // A flower of five green tiles round a dark heart, every dozen tiles, offset on alternate rows.
    vec2 block = floor(cell / vec2(12., 12.));
    vec2 q = mod(cell + vec2(mod(block.y, 2.) * 6., 0.), 12.) - 5.;
    float d = abs(q.x) + abs(q.y);
    if (d > .5 && d < 1.5) tile = vec3(.055, .17, .12) * (.8 + .5 * tone);
    if (d < .5) tile = vec3(.12, .045, .03);
    if (abs(q.x) == 2. && abs(q.y) == 2.) tile = vec3(.055, .17, .12) * (.8 + .5 * tone);
    // The border: two rows of green a hand in from every wall, chosen tile by tile.
    vec2 mc = (cell + .5) * size;
    { vec2 p = mc; float in_ = ${floor.areas.map(([w, e, no, so]) => `min(min(p.x - ${n(w)}, ${n(e)} - p.x), min(p.y - ${n(no)}, ${n(so)} - p.y))`).reduce((a, b) => `max(${a}, ${b})`)};
      if (in_ > .095 && in_ < .12) tile = vec3(.05, .15, .11) * (.8 + .5 * tone);
      if (in_ > .145 && in_ < .17) tile = vec3(.05, .15, .11) * (.8 + .5 * tone); }
    // Each tile is laid a little out of true, so its glaze catches the light on its own.
    vec2 lean = vec2(wHash(vec3(cell, 21.)), wHash(vec3(cell, 31.))) - .5;
    float height = mix(face * (.0011 + dot(lean, f - .5) * .0009), 0., far);
    float rough = .2 + .16 * wHash(vec3(cell, 41.));
    tile = mix(tile, vec3(.35, .34, .28), far * .4);
    // Glaze crazed, chipped at a corner, or the tile gone and the bed showing.
    float chip = step(.965, wHash(vec3(cell, 51.))) * (1. - smoothstep(.3, .38, length(f - step(.5, vec2(tone, pick))) + (fine - .5) * .3));
    tile = mix(tile, vec3(.2, .16, .11), chip * (1. - far)); rough = mix(rough, .85, chip); height -= chip * .0006;
    float lost = step(.9965 - .012 * smoothstep(.6, .75, broad), wHash(vec3(cell, 61.)));
    tile = mix(tile, vec3(.085, .072, .05) * (.6 + .8 * fine), lost); rough = mix(rough, .95, lost); height = mix(height, fine * .0004 - .0004, lost);
    vec3 grout = mix(vec3(.125, .11, .08), vec3(.028, .022, .015), smoothstep(.3, .65, broad + soil * .3));
    vec3 colour = mix(grout, tile, max(face, lost));
    rough = mix(.92, rough, face);
    // Grey film off the mop, yellow soap scum and trodden grit.
    colour *= mix(vec3(1.), vec3(.72, .66, .52), smoothstep(.38, .72, broad) * .8);
    colour *= .9 + .2 * mid;
    // Mop water dries in overlapping swirls that leave their dirt at the edge.
    float swirl = 1. - smoothstep(.01, .05, abs(wFbm(vec3(p * 3.3, 23.)) - .47));
    colour *= 1. - swirl * .16 * smoothstep(.4, .65, broad);
    colour = mix(colour, vec3(.085, .066, .042), soil * (.55 + .4 * fine));
    rough = mix(rough, .88, soil * .8);
    colour = mix(colour, colour * vec3(.72, .68, .6) + vec3(.012), trod * .65 * (.4 + mid));
    rough = mix(rough, .5, trod * .6);
    float speck = step(.855, wNoise(vec3(p * 95., 9.))) * step(.5, mid + soil);
    colour *= 1. - speck * .7;
    // A settlement crack wandering through tile and grout alike.
    float crack = (1. - smoothstep(.0003, .0017, abs(wFbm(vec3(p * .8, 12.)) - .5 + (wNoise(vec3(p * 45., 4.)) - .5) * .008))) * smoothstep(.56, .66, wFbm(vec3(p * .9, 19.))) * (1. - far);
    colour = mix(colour, vec3(.07, .055, .035), crack * .7); height -= crack * .0005; rough = mix(rough, .9, crack);
    ` + marks(floor) + drains + finishOff)
}

/** Polished terrazzo squares with brass-brown joints: stone chips in cement, dulled where walked, crazed and soiled. */
export function terrazzoFloor<M extends T.Material>(source: M, floor: TiledFloor): M {
  return weathered(source, 'terrazzo ' + JSON.stringify(floor), setting(floor) + `
    const float size = .305;
    vec2 g = p / size, cell = floor(g), f = fract(g);
    float aa = max(fwidth(g.x), fwidth(g.y));
    float seam = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) * size;
    float joint = 1. - smoothstep(.0016 - aa * size * .5, .0016 + aa * size * .5, seam);
    float tone = wHash(vec3(cell, 5.));
    // A checker of two mixes: warm grey and a brick red, as cheap precast squares came.
    float odd = mod(cell.x + cell.y, 2.);
    vec3 colour = mix(vec3(.25, .215, .165), vec3(.17, .075, .05), odd) * (.85 + .3 * tone) * (.9 + .2 * mid);
    // Chips of broken stone, two sizes, each a ragged cell of its own.
    for (int k = 0; k < 2; k++) {
      float grain = k == 0 ? .016 : .0065;
      vec2 s = p / grain + float(k) * 17.3, base = floor(s);
      float near = 9.; vec2 own = base;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 c = base + vec2(i, j), seed = c + .5 + (vec2(wHash(vec3(c, 1.)), wHash(vec3(c, 2.))) - .5) * .9;
        vec2 to = abs(s - seed);
        float d = max(to.x + to.y * .5, to.y + to.x * .3) * (.7 + .6 * wHash(vec3(c, 3.)));
        if (d < near) { near = d; own = c; }
      }
      float kind = wHash(vec3(own, 4.));
      vec3 stone = kind < .4 ? vec3(.52, .49, .4) : kind < .62 ? vec3(.045, .042, .037) : kind < .8 ? vec3(.36, .22, .095) : vec3(.2, .24, .2);
      float soft = max(fwidth(s.x), .06);
      float on = (1. - smoothstep(.44 - soft, .44 + soft, near)) * step(.3, wHash(vec3(own, 6.)));
      colour = mix(colour, stone * (.8 + .4 * wHash(vec3(own, 8.))), mix(on, .3, smoothstep(.6, 1.5, fwidth(s.x))));
    }
    float height = (1. - joint) * .0005;
    float rough = .16 + .12 * broad;
    colour = mix(colour, vec3(.05, .037, .018), joint);
    rough = mix(rough, .75, joint);
    // A square or two cracked across.
    float split = step(.9, wHash(vec3(cell, 9.)));
    float line = 1. - smoothstep(.0012, .0026, abs(f.y - .35 - f.x * (tone - .2) * .8 + (mid - .5) * .25 + (fine - .5) * .015) * size);
    colour = mix(colour, vec3(.025, .018, .01), split * line); height -= split * line * .0007;
    // Old wax gone yellow at the sides, the walked line scratched matt and grey.
    colour *= mix(vec3(1.), vec3(.74, .63, .42), smoothstep(.42, .7, broad) * (1. - trod) * .75);
    float scratch = smoothstep(.62, .8, wNoise(vec3(p.x * 30. + p.y * 9., p.y * 240. - p.x * 60., 2.))) * trod;
    colour = mix(colour, vec3(.3, .27, .21), scratch * .35);
    colour = mix(colour, colour * .8 + vec3(.022, .018, .012), trod * .6);
    rough = mix(rough, .6, trod * (.4 + .6 * mid));
    colour = mix(colour, vec3(.055, .042, .026), soil * (.6 + .4 * fine));
    rough = mix(rough, .9, soil);
    // Heel marks, gum and the odd cigarette burn.
    float heel = smoothstep(.79, .83, wNoise(vec3(p.x * 22. - p.y * 17., p.x * 75. + p.y * 110., 14.))) * step(.55, mid);
    colour *= 1. - heel * .65;
    float gum = 1. - smoothstep(.16, .2, length(fract(p / .23) - .5 - (vec2(wHash(vec3(floor(p / .23), 1.)), wHash(vec3(floor(p / .23), 2.))) - .5) * .5) + (fine - .5) * .08);
    gum *= step(.9, wHash(vec3(floor(p / .23), 3.)));
    colour = mix(colour, vec3(.04, .037, .032), gum * .85); rough = mix(rough, .7, gum); height += gum * .0006;
    ` + marks(floor) + finishOff)
}
