// The unfinished stretcher bond at the stair exit: red clay bricks, each a little out of true, on a lumpy bed of
// mortar that squeezes from the joints. Building metres, the wall facing south. All of it is inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

function fired(tone: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 112, c => {
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 112)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < .5 ? '#3a170c1c' : '#f0b58a18'
      c.beginPath(); c.ellipse(r() * 256, r() * 112, 8 + r() * 40, 5 + r() * 22, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = r() < .65 ? '#2a120a88' : '#e8d8c077'
      c.fillRect(r() * 256, r() * 112, 1 + r() * r() * 4, 1 + r() * r() * 3)
    }
    // Mortar smeared over the edges by a hurried trowel.
    for (let i = 0; i < 18; i++) {
      c.fillStyle = '#a9a08c80'
      c.beginPath(); c.ellipse(r() * 256, r() < .5 ? r() * 6 : 112 - r() * 6, 5 + r() * 26, 2 + r() * 7, 0, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: .94 })
}

function mortar() {
  const r = random(91)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = '#8f8775'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < .5 ? '#2c261d66' : '#d4ccb655'
      c.beginPath(); c.arc(r() * 512, r() * 512, .6 + r() * r() * 4, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: 1 })
}

export function brickWall(g: T.Object3D, left: number, right: number, y: number, z: number) {
  const bricks = ['#9c4f34', '#8a4630', '#a65c3d', '#72402f'].map((tone, i) => fired(tone, 17 + i))
  const bed = mortar(), r = random(303)
  const lay = (geometry: T.BufferGeometry, finish: T.Material, x: number, at: number, depth: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, at, depth)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = mesh.castShadow = true
    g.add(mesh)
    return mesh
  }
  for (let row = 0; row < 24; row++) {
    for (let j = 0; j < 10; j++) {
      const x = left + (j - .5 * (row % 2)) * .256
      const a = Math.max(x, left), b = Math.min(x + .246, right)
      if (b <= a || row > 18 + j % 5 && j > 4) continue
      // The bed under this brick, and what has oozed out of its joint.
      lay(new T.PlaneGeometry(b - a + .011, .106), bed, (a + b) / 2, y + row * .105 + .049, z + .009 + (j % 2) * .0002)
      if (r() < .4) {
        const lump = new T.IcosahedronGeometry(.006 + r() * .007, 0).scale(1 + r() * 2, .55, .8)
        lay(lump, bed, a + r() * (b - a), y + row * .105 + .101, z + .013)
      }
      const shape = new RoundedBoxGeometry(b - a, .093 + r() * .005, .024, 1, .0045)
      const brick = lay(shape, bricks[(j * 7 + row * 5 + (r() < .1 ? 1 : 0)) % 4], (a + b) / 2, y + row * .105 + .049, z + .008 + r() * .006)
      brick.rotation.set((r() - .5) * .03, (r() - .5) * .035, (r() - .5) * .014)
    }
  }
}
