import * as T from 'three'
import { pipePaint } from '../../../../materials/service-finishes'

// The short west standpipe in alley-six, in metres. The socket profile is inferred.
// Turn the straight profile first, then bend its last section back toward the wall.
export function alleyElbow(floor: number, wallDistance: number) {
  const radius = .028, bend = .05, start = .46 - bend
  const end = start + bend * Math.PI / 2
  const profile: T.Vector2[] = []
  const tones: T.Color[] = []
  function ring(height: number, width: number, tint = '#ffffff') {
    profile.push(new T.Vector2(width, height))
    tones.push(new T.Color(tint))
  }

  // Splash dirt collects at the foot and in the recess below each rolled lip.
  ring(floor, radius, '#504131')
  ring(floor + .013, radius, '#88735c')
  ring(floor + .048, radius, '#c1b49e')
  ring(floor + .095, radius)
  ring(start - .058, radius)
  ring(start - .054, radius, '#6b4933')
  ring(start - .053, .034, '#8a7863')
  ring(start - .051, .036, '#bdb8aa')
  ring(start - .046, .036, '#aaa99d')
  ring(start - .045, .034, '#79746a')
  ring(start - .043, .033, '#97968c')
  ring(start - .015, .033, '#aaa99c')
  ring(start - .013, .034, '#827c6d')
  ring(start - .012, .036, '#adae9e')
  ring(start - .007, .036, '#bdbcad')
  ring(start - .005, .034, '#aaa593')
  ring(start - .004, radius, '#84644c')
  for (let i = 0; i <= 16; i++) ring(start + (end - start) * i / 16, radius)
  ring(end + wallDistance - bend - .002, radius, '#766958')

  const geometry = new T.LatheGeometry(profile, 24)
  const { position, normal, uv } = geometry.attributes
  const colors: number[] = []
  for (let i = 0; i < position.count; i++) {
    const row = i % profile.length
    const length = profile[row].y
    const angle = T.MathUtils.clamp((length - start) / bend, 0, Math.PI / 2)
    const c = Math.cos(angle), s = Math.sin(angle)
    const radial = bend + position.getX(i)
    const x = radial * c - bend - Math.max(0, length - end)
    const y = Math.min(start, length) + radial * s
    position.setXYZ(i, x, y, position.getZ(i))
    const nx = normal.getX(i), ny = normal.getY(i)
    normal.setXYZ(i, nx * c - ny * s, nx * s + ny * c, normal.getZ(i))
    uv.setXY(i, (length - floor) / .21, uv.getX(i))
    colors.push(...tones[row].toArray())
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.Mesh(geometry, pipePaint('#b9bab2'))
}
