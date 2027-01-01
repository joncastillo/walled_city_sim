import * as T from 'three'
import { shopReflection } from '../../../materials/shop-reflection'

let glass: T.MeshPhongMaterial | undefined

function bottleGlass() {
  const material = new T.MeshPhongMaterial({
    color: '#33453c', transparent: true, opacity: .045, depthWrite: false,
    shininess: 155, specular: '#393631', envMap: shopReflection(), combine: T.AddOperation, reflectivity: .85,
  })
  // Let the doorway and tube show through the low face-on opacity. Keep the
  // glancing edges dense even when they reflect a dark part of the room.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
      float shine = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
      diffuseColor.a = min(.86, opacity + .73 * rim + .66 * smoothstep(.03, .72, shine));
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'dried-jar-glass'
  return material
}

// Section in mm, from the recessed underside up to the mouth and back down
// the inside. The stock settles on a 7 mm floor with 0.05 mm clearance.
export function jarGlass(radius: number) {
  const wall = radius * 1000
  const section = [
    [0, 4], [47, 3], [56, 1.4], [59, .85], [62, .85], [64, 1.4], [66, 2.3],
    [68, 4.5], [69.5, 8], [wall, 13], [wall, 146], [69.5, 151], [68, 157],
    [65, 163], [60, 169], [58, 172], [57.5, 174],
    [58, 175], [60, 176], [61, 177.5], [60.5, 179], [58, 180], [57.6, 181],
    [58, 182], [60, 183], [61, 184.5], [60, 186], [58, 187], [58, 189],
    [57.5, 190], [54, 190], [53.5, 189], [53.5, 174], [54, 171], [56, 167],
    [61, 161], [65.9, 154], [66.5, 146], [66.5, 11], [66.2, 8], [65.9, 7], [0, 7],
  ]
  const profile = section.map(([x, y]) => new T.Vector2(x / 1000, y / 1000))
  return new T.Mesh(new T.LatheGeometry(profile, 80), glass ??= bottleGlass())
}
