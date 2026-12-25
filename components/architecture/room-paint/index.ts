// Old paint laid in the shader over a wall's own plaster, which keeps its grain, cracks, shape and baked light:
// distemper above, and an optional oil-paint dado with a lining band and a skirting.
import * as T from 'three'
import { weathered } from '../b1-parts/weather'

export type RoomPaint = {
  // The rooms' inside faces as [west, east, north, south]; only wall faces within these are painted.
  areas: [number, number, number, number][], floor: number, ceiling: number,
  upper: string,
  // Colour and height of the gloss dado. Without one the distemper runs to the floor.
  dado?: { colour: string, height: number },
  // Places water gets in from above, as [x, z].
  leaks?: [number, number][],
}

const n = (v: number) => v.toFixed(3)
const rgb = (hex: string) => { const c = new T.Color(hex); return `vec3(${n(c.r)}, ${n(c.g)}, ${n(c.b)})` }

export function paintedRoom<M extends T.Material>(source: M, paint: RoomPaint): M {
  const { areas, floor, ceiling, upper, dado, leaks = [] } = paint
  const inside = areas.map(([w, e, no, so]) =>
    `step(${n(w - .012)}, wearAt.x) * step(wearAt.x, ${n(e + .012)}) * step(${n(no - .012)}, wearAt.z) * step(wearAt.z, ${n(so + .012)})`).join(' + ')
  return weathered(source, 'room paint ' + JSON.stringify(paint), `
    float inRoom = ${inside};
    float up = wearAt.y - ${n(floor)}, high = ${n(ceiling - floor)};
    if (inRoom > 0. && abs(wearUp.y) < .5 && up > 0. && up < high + .02) {
    // Along the wall, whichever way it runs.
    float along = abs(wearUp.x) > abs(wearUp.z) ? wearAt.z : wearAt.x;
    vec3 p = wearAt;
    float broad = wFbm(p * 1.3 + 5.), mid = wFbm(p * 6.), fine = wNoise(p * 190.);
    // What the plaster below already shows of its grain and cracks.
    float grain = clamp(dot(diffuseColor.rgb, vec3(.3333)) * 2.4, .35, 1.3);
    vec3 colour = ${rgb(upper)} * (.86 + .26 * broad) * mix(1., grain, .45);
    float rough = .94, height = (mid - .5) * .0012;
    // Smoke and grime gather under the ceiling.
    colour *= mix(vec3(1.), vec3(.68, .6, .46), smoothstep(high - .75, high, up + (broad - .5) * .7));
    ${dado ? `
    float gloss = 1. - smoothstep(-.002, .002, up - ${n(dado.height)});
    vec3 oil = ${rgb(dado.colour)} * (.82 + .34 * wFbm(p * 2.6 + 11.)) * mix(1., grain, .25);
    // Brush marks run upright.
    oil *= .95 + .1 * wNoise(vec3(along * 230., up * 6., 1.));
    colour = mix(colour, oil, gloss);
    rough = mix(rough, .34 + .3 * mid, gloss);
    float band = 1. - smoothstep(.011, .013, abs(up - ${n(dado.height + .012)}));
    colour = mix(colour, vec3(.085, .045, .028) * (.8 + .5 * mid), band); rough = mix(rough, .4, band);
    ` : 'float gloss = 0.;'}
    // Coats come away in flakes to the lime and the grey render under it.
    float torn = wFbm(p * 4.2 + 31.) + (wFbm(p * 23.) - .5) * .2 + (1. - smoothstep(.1, .8, up)) * .05 + smoothstep(high - .5, high, up) * .025;
    float flake = smoothstep(.668, .675, torn), lip = smoothstep(.652, .668, torn) * (1. - flake);
    float deep = smoothstep(.71, .717, torn);
    vec3 under = mix(vec3(.45, .42, .33), vec3(.2, .18, .145) * (.7 + .6 * fine), deep);
    colour = mix(colour, under, flake);
    colour *= 1. + lip * .28;
    height += lip * .0011 - flake * .0008 - deep * .0012;
    rough = mix(rough, .95, flake);
    // Leaks from the floor above run down and dry with a brown edge.
    float streak = 0., mark = 0.;
    ${leaks.map(([x, z]) => `{ float d = length(p.xz - vec2(${n(x)}, ${n(z)}));
      float reach = (.3 + .7 * wNoise(vec3(along * 13., 3., ${n(x)}))) * 1.25;
      float wet = (1. - smoothstep(.22, .5, d + (mid - .5) * .3)) * smoothstep(high - reach - .12, high - reach * .45, up);
      streak = max(streak, wet); mark = max(mark, wet * (1. - smoothstep(.02, .09, abs(wet - .3)))); }`).join('\n')}
    colour *= mix(vec3(1.), vec3(.72, .56, .33), streak * .75);
    colour *= mix(vec3(1.), vec3(.55, .4, .24), mark);
    // Black mould freckles the damp.
    float mould = smoothstep(.66, .8, wNoise(p * 38.) * .6 + wNoise(p * 101.) * .4) * max(streak, smoothstep(high - .4, high, up) * smoothstep(.45, .65, broad));
    colour = mix(colour, vec3(.035, .042, .028), mould * .85);
    // Damp climbs from the floor, hands and chair backs leave a greasy band, and feet scuff the foot of the wall.
    float tide = .2 + .34 * wFbm(p * 2.2 + 19.);
    float damp = 1. - smoothstep(tide - .03, tide + .02, up);
    colour *= mix(vec3(1.), vec3(.66, .6, .46), damp * .7);
    float salt = smoothstep(tide - .05, tide, up) * (1. - smoothstep(tide, tide + .03, up)) * smoothstep(.4, .65, wFbm(p * 30.));
    colour = mix(colour, vec3(.52, .5, .42), salt * .6); height += salt * .0008 * fine;
    float hands = (1. - smoothstep(0., .34, abs(up - 1.02))) * smoothstep(.48, .7, wFbm(p * 9. + 3.));
    colour *= mix(vec3(1.), vec3(.66, .56, .42), hands * .7);
    float scuff = smoothstep(.7, .78, wNoise(vec3(along * 11. + up * 25., up * 130. - along * 30., 2.))) * (1. - smoothstep(.25, .7, up));
    colour *= 1. - scuff * .6;
    // Old nail holes, each with a little broken plaster round it.
    vec2 cell = floor(vec2(along, up) / .42), at = (fract(vec2(along, up) / .42) - .2 - .6 * vec2(wHash(vec3(cell, 1.)), wHash(vec3(cell, 2.)))) * .42;
    float nail = step(.86, wHash(vec3(cell, 3.))) * step(1.1, up);
    float hole = nail * (1. - smoothstep(.003, .005, length(at)));
    colour = mix(colour, colour * 1.25 + .04, nail * (1. - smoothstep(.006, .016, length(at) + (fine - .5) * .006)));
    colour = mix(colour, vec3(.03, .02, .014), hole); height -= hole * .002;
    ${dado ? `
    // A painted skirting, knocked by the broom.
    float skirt = 1. - smoothstep(.098, .1, up);
    colour = mix(colour, vec3(.06, .036, .024) * (.7 + .8 * mid) + vec3(.09, .07, .05) * step(.72, wNoise(p * 55.)), skirt);
    rough = mix(rough, .5, skirt); height += skirt * .002;
    ` : ''}
    diffuseColor.rgb = colour;
    wearRough = rough;
    wearBump = height;
  }`)
}
