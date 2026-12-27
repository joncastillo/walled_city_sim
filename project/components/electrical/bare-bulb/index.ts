import * as T from 'three'
import { glow, wire } from '../../../../engine/objects'
import { nut, turned } from '../../plumbing/bib-tap'

// A bare pendant bulb in metres. The origin is the flex entry at the top of the holder; it hangs 0.17 m below.
export function bareBulb(p: T.Object3D, at: [number, number, number]) {
  const g = new T.Group()
  g.position.set(...at)
  p.add(g)
  const bakelite = new T.MeshStandardMaterial({ color: '#2b211b', roughness: .32 })
  const skirt = new T.Mesh(new T.LatheGeometry([[0, -.062], [.019, -.062], [.0215, -.058], [.0215, -.042], [.0245, -.038], [.0245, -.03],
    [.019, -.026], [.018, -.012], [.009, -.004], [.0065, .012], [0, .012]].map(([r, y]) => new T.Vector2(r, y)), 28), bakelite)
  g.add(skirt)
  // Brass screw cap with its pressed thread.
  turned(g, [0, -.088, 0], [[0, 0], [.0125, 0], [.0145, .004], [.0128, .008], [.0145, .012], [.0128, .016], [.0145, .02], [.0135, .028], [0, .028]])
  nut(g, [0, -.064, 0], .016, .006)
  // Clear soda glass: it glows when lit and reads as empty glass in daylight.
  const glass = new T.MeshStandardMaterial({ color: '#d8ddd6', roughness: .04, metalness: 0, transparent: true, opacity: .34,
    depthWrite: false, emissive: '#ffbe6a', emissiveIntensity: 1.3, userData: { lamp: true } })
  const envelope = new T.Mesh(new T.LatheGeometry([[0, -.172], [.012, -.17], [.022, -.163], [.029, -.152], [.031, -.14], [.029, -.128],
    [.022, -.115], [.015, -.103], [.0128, -.087]].map(([r, y]) => new T.Vector2(r, y)), 36), glass)
  g.add(envelope)
  // The glass stem, two lead wires and the coiled filament between them.
  const stem = new T.Mesh(new T.CylinderGeometry(.0028, .006, .035, 10), glass)
  stem.position.y = -.106
  g.add(stem)
  for (const side of [-1, 1]) wire(g, [[side * .003, -.09, 0], [side * .005, -.122, 0], [side * .011, -.142, 0]], .0007, '#6e675a')
  wire(g, Array.from({ length: 17 }, (_, i) => [-.011 + i * .001375, -.142 + (i % 2 ? .0028 : -.0008), i % 4 < 2 ? .0015 : -.0015] as [number, number, number]),
    .0008, glow('#ffd79a', 3))
}
