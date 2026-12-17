import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire } from '../../../engine/objects'

export function telephone(g: T.Group, x: number, y: number, z: number, keypad=false) {
  const base = new T.Group()
  g.add(base)
  base.position.set(x, y, z)
  base.rotation.y = Math.PI - .42
  const bakelite = '#242622'
  const shell = new T.Mesh(new RoundedBoxGeometry(.205, .099, .209, 2, .024), paint(bakelite))
  shell.position.y = .05
  base.add(shell)
  if(keypad) {
    box(base,[0,.101,-.024],[.11,.01,.132],'#53524a')
    for(let i=0;i<12;i++)
      box(base,[(i%3-1)*.029,.11,Math.floor(i/3)*.03-.07],[.022,.01,.022],'#e2d8b7')
  } else {
  rod(base, [0, .098, -.024], [0, .105, -.024], .073, '#aeaa8b', 24)
  rod(base, [0, .105, -.024], [0, .106, -.024], .031, '#e2d5ad', 16)
  for (let i = 0; i < 10; i++) {
    const a = i * .51 + .22
    const dx = Math.cos(a) * .054, dz = Math.sin(a) * .054 - .024
    rod(base, [dx, .105, dz], [dx, .107, dz], .011, bakelite, 8)
  }
  }
  for (const s of [-1, 1])
    rod(base, [s * .099, .098, .066], [s * .107, .156, .066], .035, bakelite, 14)
  wire(base, [[-.11, .145, .066], [0, .161, .066], [.11, .145, .066]], .021, bakelite)
  wire(base, [[.137, .137, .066], [.174, .016, .1], [.114, .005, .159],
    [.05, .008, .147], [.067, .054, .094]], .004, '#231e1a')
  return base
}

