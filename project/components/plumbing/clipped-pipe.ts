import * as T from 'three'
import { grime } from '../../../engine/objects'

// A 28 mm pipe against a wall at x = 0, facing +x. Height in metres.
// The cut ends and clip profile are inferred. Preview behind the drum in the No. 6 lane.
export function clippedPipe(height: number, finish: string) {
  const group = new T.Group()
  const clipY = height - .06
  const levels = [0, .006, .022, .055, .11, .19, .32, .48, .65, .81, .96, 1.1, 1.2]
    .filter(y => y < clipY - .05)
  levels.push(clipY - .05, clipY - .016, clipY + .016, height - .008)
  // Turn the outer skin over the cut lip and back down the bore.
  const profile = [
    ...levels.map(y => new T.Vector2(.014, y)),
    new T.Vector2(.014, height - .0006),
    new T.Vector2(.0136, height),
    new T.Vector2(.0118, height),
    new T.Vector2(.0114, height - .0004),
    ...levels.slice().reverse().map(y => new T.Vector2(.0114, y)),
    new T.Vector2(.014, 0),
  ]
  const shell = new T.LatheGeometry(profile, 24)
  const { position, normal, uv } = shell.attributes
  const paint = new T.Color(finish)
  const mud = new T.Color('#403521')
  const colors: number[] = []
  for (let i = 0; i < position.count; i++) {
    const y = profile[i % profile.length].y
    const angle = uv.getX(i) * Math.PI * 2
    // Let the lower length bow away from the wall. Keep both skins concentric through the clip.
    const t = Math.max(0, 1 - y / (clipY - .05))
    position.setX(i, position.getX(i) + .03 + .05 * t ** 1.6)
    position.setZ(i, position.getZ(i) - .02 * Math.sin(Math.PI * t))
    // Correct the lathe normals for the changing slope of the pipe.
    if (t > 0) {
      const dx = -.08 * t ** .6 / (clipY - .05)
      const dz = .02 * Math.PI * Math.cos(Math.PI * t) / (clipY - .05)
      const n = new T.Vector3().fromBufferAttribute(normal, i)
      n.y -= dx * n.x + dz * n.z
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    uv.setXY(i, y / .24, uv.getX(i))
    const row = i % profile.length
    const stain = .08 + .033 * Math.sin(3 * angle) + .015 * Math.sin(7 * angle + y * 31)
    const color = paint.clone().lerp(mud, .88 * Math.exp(-y / stain))
    if (row >= levels.length + 3) color.multiplyScalar(.09 + .36 * Math.exp((y - height) / .018))
    else if (y === height) color.lerp(new T.Color('#d2bf81'), .55)
    else color.multiplyScalar(1 - .32 * Math.exp(-Math.abs(y - clipY) / .025))
    colors.push(color.r, color.g, color.b)
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  group.add(new T.Mesh(shell, new T.MeshStandardMaterial({ map: grime, vertexColors: true, roughness: .54 })))

  // A single D-shaped saddle with a through hole. The flat back clears the wall by 0.8 mm.
  const strap = new T.Shape()
  strap.moveTo(.001, -.018)
  strap.lineTo(.03, -.018)
  strap.absarc(.03, 0, .018, -Math.PI / 2, Math.PI / 2, false)
  strap.lineTo(.001, .018)
  strap.closePath()
  const hole = new T.Path()
  hole.absarc(.03, 0, .0145, 0, Math.PI * 2, true)
  strap.holes.push(hole)
  const clip = new T.ExtrudeGeometry(strap, {
    depth: .02, curveSegments: 16, bevelSegments: 1, bevelSize: .0002, bevelThickness: .0004,
  })
  clip.rotateX(-Math.PI / 2).translate(0, clipY - .01, 0)
  const iron = new T.MeshStandardMaterial({ color: '#564533', metalness: .35, roughness: .72, map: grime })
  group.add(new T.Mesh(clip, iron))
  return group
}

