import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A lidded metal can for soya milk or congee, as carried on handcarts: straight body, pulled-in shoulder, a lid with
// a knob and two ear handles. Metres, standing on y 0.
let skin: T.MeshStandardMaterial | undefined
export function milkChurn(radius = .13, height = .4) {
  skin ??= new T.MeshStandardMaterial({ roughness: .3, metalness: .45, map: canvasMap(256, 256, c => {
    const r = random(412)
    c.fillStyle = '#d9dcd6'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(235,238,232,.2)' : 'rgba(60,62,54,.16)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 20, 1) }
    const grime = c.createLinearGradient(0, 180, 0, 256)
    grime.addColorStop(0, 'rgba(60,48,30,0)'); grime.addColorStop(1, 'rgba(60,48,30,.6)')
    c.fillStyle = grime; c.fillRect(0, 180, 256, 76)
  }) })
  const g = new T.Group(), R = radius, h = height
  const turned = (profile: [number, number][]) => g.add(new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 32), skin!))
  turned([[0, .012], [R * .9, .012], [R * .93, 0], [R * 1.03, .006], [R, .028], [R, h * .7], [R * 1.035, h * .72], [R, h * .74],
    [R * .72, h * .86], [R * .68, h * .93], [R * .75, h * .945]])
  turned([[R * .75, h * .945], [R * .7, h * .975], [R * .3, h * .99], [R * .09, h], [R * .12, h * 1.035], [0, h * 1.045]])
  for (const s of [-1, 1]) wire(g, [[s * R * .98, h * .68, -.028], [s * (R + .035), h * .72, -.02], [s * (R + .035), h * .72, .02], [s * R * .98, h * .68, .028]], .006, '#8d918b')
  return g
}
