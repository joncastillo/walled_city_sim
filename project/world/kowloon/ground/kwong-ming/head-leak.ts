import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, smooth } from '../../../../materials/lattice-noise'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'

// Opening limits along z and height above the lane, in metres. The leak is inferred.
// Use one continuous stain across the head, its underside and both jambs.
export function repairPlaster(from: number, to: number, height: number, stallFace: number) {
  const plaster = withRelief(wallFinish('plaster', 45))
  const prepare = plaster.onBeforeCompile, key = plaster.customProgramCacheKey()
  plaster.customProgramCacheKey = () => key + '-repair-head'
  plaster.onBeforeCompile = (shader, renderer) => {
    prepare.call(plaster, shader, renderer)
    shader.uniforms.opening = { value: new T.Vector4(from, to, height, stallFace) }
    shader.fragmentShader = 'uniform vec4 opening;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Follow the two ends of the head and the longer run on the stall side of the pier.
        float dropBelow = opening.z - wallPosition.y;
        float south = wallPosition.z - opening.y;
        float corner = min(abs(wallPosition.z - opening.x), abs(south));
        float pierRun = abs(south - .26) + max(0., opening.w - wallPosition.x);
        vec2 bed = vec2(wallPosition.z + .43 * wallPosition.x, wallPosition.y - .71 * wallPosition.x);
        float pores = texture2D(wear, bed * 1.23).r - .5;
        float bleed = texture2D(wear, bed * vec2(.38, .51)).r - .5;
        float tracks = texture2D(wear, bed * vec2(2.15, .16)).r - .5;
        float spread = min(corner * .72, pierRun * .55);
        float fall = max(-dropBelow * .85, dropBelow * .39);
        float front = .105 - length(vec2(spread, fall)) + .16 * bleed + .046 * pores + .065 * tracks;
        float soak = smoothstep(-.058, .048, front);
        float seep = smoothstep(.005, .098, front) * (.77 + .42 * tracks);
        float tide = (1. - smoothstep(.002, .014, abs(front))) * smoothstep(.01, .24, pores);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.51, .48, .36), soak) * (1. - .33 * seep);
        diffuseColor.rgb += vec3(.085, .076, .059) * tide;
      `)
      .replace('#include <metalnessmap_fragment>', `
        roughnessFactor = mix(roughnessFactor, .32, seep);
        #include <metalnessmap_fragment>
      `)
  }
  return plaster
}

// Inferred seepage. Work in metres so a run on the broad stall wall has the same grain as one on a narrow reveal.
export function headLeak(width: number, height: number, seed: number) {
  const r = random(seed)
  const w = Math.round(width * 600), h = Math.round(height * 600)
  const surface = new ImageData(w, h)
  const count = Math.ceil(width / .045)
  const runs = Array.from({ length: count }, (_, i) => ({
    centre: width * (.12 + .76 * (i + .2 + .6 * r()) / count),
    radius: .004 + .009 * r(),
    length: height * (i === Math.floor(count / 2) ? .91 : .17 + .61 * r() ** 1.4),
    phase: r(),
  }))

  const map = canvasMap(w, h, c => {
    const colour = c.createImageData(w, h)
    for (let j = 0; j < h; j++) {
      const v = j / (h - 1), y = v * height
      // The damp fans out under the head, then follows a few paths through the pores.
      const paths = runs.map(run => ({
        x: run.centre + .015 * (fbm(run.phase, v, 7, 9, seed) - .5),
        radius: run.radius * (1 - .65 * Math.min(1, y / run.length)),
        end: y - run.length,
      }))
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1), x = u * width
        const cloud = fbm(u, v, count, Math.round(height * 22), seed + 1)
        const grit = fbm(u, v, Math.round(width * 130), Math.round(height * 130), seed + 2, 2)
        const grain = grit - .5 + .45 * (r() - .5)
        let distance = y - .105 * cloud
        for (const path of paths) {
          const across = Math.abs(x - path.x + .008 * (cloud - .5))
          distance = Math.min(distance, Math.hypot(across, Math.max(0, path.end)) - path.radius)
        }
        // The outer drying line traps dirt. Only scattered grains of salt stand proud of it.
        distance += .006 * grain
        const damp = 1 - smooth(-.008, .016, distance)
        const rim = 1 - smooth(0, .004, Math.abs(distance))
        const salt = rim * smooth(.08, .36, grain) * smooth(.08, .45, v)
        const wet = (1 - smooth(-.012, .003, distance)) * (1 - v)
        // Let the runs emerge gradually from the damp plaster instead of outlining the top of the decal.
        const source = smooth(0, .045 + .095 * (1 - cloud), y)
        const fade = source * smooth(0, .014, Math.min(x, width - x)) * (1 - smooth(.94, 1, v))
        const tone = 85 + 30 * grain - 21 * rim - 12 * wet + 150 * salt
        const k = (j * w + i) * 4
        colour.data[k] = tone
        colour.data[k + 1] = tone - 15
        colour.data[k + 2] = tone - 32
        colour.data[k + 3] = 255 * fade * (.32 * damp + .16 * rim + .13 * wet + .32 * salt)
        surface.data[k] = 100 + 44 * grain + 120 * salt
        surface.data[k + 1] = 238 - 126 * wet
        surface.data[k + 3] = 255
      }
    }
    c.putImageData(colour, 0, 0)
  })
  // Red carries height, green carries roughness. Clamp so the wet head cannot bleed into the dry tail.
  const relief = canvasMap(w, h, c => c.putImageData(surface, 0, 0))
  relief.colorSpace = T.NoColorSpace
  for (const texture of [map, relief]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    map, roughnessMap: relief, bumpMap: relief, bumpScale: .0008, transparent: true, depthWrite: false,
  })
}
