import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../../engine/objects'
import { extrude, type Point } from './profile'

// Subtle tarnish and fine tool marks break up the reflection on the brass case.
function caseFinish(seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#aa8549'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 128, radius = 2 + r() * 18
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, 'rgba(62,47,24,.18)')
      stain.addColorStop(1, 'rgba(62,47,24,0)')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    for (let i = 0; i < 450; i++) {
      c.fillStyle = i % 3 ? 'rgba(53,39,18,.14)' : 'rgba(245,218,152,.35)'
      c.fillRect(r() * 128, r() * 128, r() ** 3 * 24, .6)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .025, roughness: .45, metalness: .62 })
}

// Dimensions in metres relative to the street face of the bottom rail.
export function hangings(g: T.Group, x: number, y: number, z: number, seed: number) {
  const steel = new T.MeshStandardMaterial({ color: '#a5a398', roughness: .32, metalness: .7 })
  const brass = new T.MeshStandardMaterial({ color: '#b18a48', roughness: .43, metalness: .64 })
  const recess = new T.MeshStandardMaterial({ color: '#291e13', roughness: .8 })
  const lock = new T.Group()
  lock.position.set(x, y, z)
  g.add(lock)

  // The shackle bears on the lower arm of a bent staple. Leave the throat open.
  const staple: Point[] = [
    [-.0004, -.005], [-.027, -.005], [-.031, -.001], [-.031, .012], [-.027, .016], [-.0004, .016],
    [-.0004, .011], [-.024, .011], [-.026, .009], [-.026, .002], [-.024, 0], [-.0004, 0],
  ]
  lock.add(new T.Mesh(extrude(staple, -.006, .006, .0006), steel))
  const shackle = wire(lock, [
    [-.021, -.0286, -.014], [-.021, -.009, -.014], [-.021, .002, -.012], [-.021, .0046, -.007],
    [-.021, .0046, 0], [-.021, .0046, .007], [-.021, .002, .012], [-.021, -.009, .014], [-.021, -.017, .014],
  ], .0042, steel)
  // The free end of the tube is visible from below.
  const end = new T.Mesh(new T.CircleGeometry(.0042, 6), steel)
  const path = shackle.geometry as T.TubeGeometry
  end.position.copy(path.parameters.path.getPoint(1))
  end.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.parameters.path.getTangent(1))
  lock.add(end)
  const body = new T.Mesh(new RoundedBoxGeometry(.022, .04, .049, 3, .004), caseFinish(seed))
  body.position.set(-.021, -.049, 0)
  lock.add(body)
  rod(lock, [-.021, -.0288, .014], [-.021, -.0284, .014], .005, recess, 16)
  rod(lock, [-.0323, -.051, 0], [-.034, -.051, 0], .009, steel, 24)
  const slot: Point[] = [[-.005, -.001], [.001, -.001], [.001, -.002], [.005, -.002], [.005, .001], [-.005, .001]]
  const keyway = new T.Mesh(extrude(slot, .0002, .0006).rotateY(-Math.PI / 2), recess)
  keyway.position.set(-.034, -.051, 0)
  lock.add(keyway)

  // The string loops behind a screw head and through the hole in the key.
  const key = new T.Group()
  key.position.set(0, 0, .056)
  lock.add(key)
  rod(key, [-.0004, 0, 0], [-.008, 0, 0], .003, steel, 12)
  rod(key, [-.0082, 0, 0], [-.011, 0, 0], .007, steel, 16)
  const cord = new T.MeshStandardMaterial({ color: '#8a3925', roughness: .94 })
  wire(key, [
    [-.004, -.004, -.005], [-.004, .002, -.004], [-.004, .0045, 0], [-.004, .002, .004],
    [-.004, -.004, .005], [-.005, -.101, .005], [-.006, -.112, .002], [-.010, -.111, 0], [-.014, -.112, 0],
    [-.014, -.101, -.003], [-.004, -.004, -.005],
  ], .0011, cord)
  const blank = new T.Shape()
  blank.absarc(0, 0, .010, -1.27, Math.PI + 1.27, false)
  blank.lineTo(-.003, -.043)
  blank.lineTo(.007, -.043)
  blank.lineTo(.007, -.039)
  blank.lineTo(.003, -.037)
  blank.lineTo(.006, -.035)
  blank.lineTo(.006, -.032)
  blank.lineTo(.003, -.032)
  blank.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, .006, 0, Math.PI * 2, true)
  blank.holes.push(hole)
  const blade = new T.Mesh(new T.ExtrudeGeometry(blank, {
    depth: .002, bevelSize: .0003, bevelThickness: .0003, bevelSegments: 2,
  }).rotateY(-Math.PI / 2), brass)
  blade.position.set(-.009, -.115, 0)
  key.add(blade)
}
