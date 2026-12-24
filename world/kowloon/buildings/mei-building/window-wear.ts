// The shell's windows made to read as openings in a thick wall: iron bars hard against the daylight, and a plaster
// surround with a board sill that stands the casements back from the face. Heights and places are given in the
// shell's 2/F frame for the geometry and in the world for the bars.
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

/** Weathers a window part's glass. along is the wall's run; from a bar's place on it; sill the opening's foot. */
export function barWindows(window: T.Object3D, key: string, along: 'x' | 'z', from: number, sill: number, flats: [number, number]) {
  const glsl = `
    float across = mod(wearAt.${along} - ${from.toFixed(3)} + .085, .17) - .085;
    float upright = 1. - smoothstep(.0095, .0112, abs(across));
    float h = wearAt.y - ${sill.toFixed(3)};
    float flat_ = max(1. - smoothstep(.0085, .0102, abs(h - ${flats[0].toFixed(3)})), 1. - smoothstep(.0085, .0102, abs(h - ${flats[1].toFixed(3)})));
    float bar = max(upright, flat_);
    float lit = upright * smoothstep(.004, .009, across) * (1. - flat_);
    diffuseColor.rgb *= 1. - .85 * bar;
    wearGlow = 1. - bar * (.93 - .3 * lit);
    float soot = 1. - smoothstep(.0, .14, mod(h + .02, .31));
    wearGlow *= 1. - .45 * soot * wFbm(wearAt * 23.);
    if (bar > .5) wearRough = .5;
  `
  weather(window, key, glsl, name => name === 'sh3-glass')
}

export const materialNamed = (root: T.Object3D | undefined, name: string) => {
  let found: T.Material | undefined
  root?.traverse(o => { if (o instanceof T.Mesh && o.material.name === name) found ??= o.material })
  return found
}

/** A surround round an opening from a0 to a1 along a wall whose room face is at `face`; inward is towards the room. */
export function surround(shell: T.Object3D, along: 'x' | 'z', face: number, inward: 1 | -1, a0: number, a1: number,
  y0: number, y1: number, plaster: T.Material, stone: T.Material) {
  const block = (from: number, to: number, low: number, high: number, deep: number, finish: T.Material) => {
    const wide = to - from
    const shape = new T.BoxGeometry(along === 'x' ? wide : deep, high - low, along === 'x' ? deep : wide)
    const uv = shape.attributes.uv, at = shape.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + at.getZ(i)) / 2.2 + from, (at.getY(i) + at.getZ(i)) / 2.2)
    const mesh = new T.Mesh(shape, finish), mid = (from + to) / 2, out = face + inward * deep / 2
    mesh.position.set(along === 'x' ? mid : out, (low + high) / 2, along === 'x' ? out : mid)
    mesh.userData.excludeFromBake = true
    shell.add(mesh)
  }
  block(a0 - .09, a0, y0, y1 + .09, .085, plaster)
  block(a1, a1 + .045, y0, y1 + .09, .085, plaster)
  block(a0, a1, y1, y1 + .09, .085, plaster)
  block(a0 - .09, a1 + .045, y0 - .045, y0, .12, stone)
}
