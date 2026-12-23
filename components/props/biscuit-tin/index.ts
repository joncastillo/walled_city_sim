import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shopFinish } from '../../../materials/shop-finish'

// Old biscuit tins, in metres.
const steel = () => shopFinish('tinplate', .5, .4, '#ffffff', .2)

// A square tin with a printed lid facing +z. The pivot is the middle of the tin.
export function squareTin(width = .2, height = .2, depth = .11) {
  const g = new T.Group(), art = shopFinish('tinart', .34, .25, '#d8d4c8', .15)
  const add = (geometry: T.BufferGeometry, finish: T.Material, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.z = z
    g.add(mesh)
  }
  add(new RoundedBoxGeometry(width, height, depth, 3, .012), steel(), 0)
  // The lid overlaps the body and stands proud, with its picture inside the rolled edge.
  const lid = .024
  add(new RoundedBoxGeometry(width + .006, height + .006, lid, 3, .009), steel(), depth / 2 - lid / 2 + .006)
  add(new T.PlaneGeometry(width - .014, height - .014), art, depth / 2 + .0064)
  return g
}

// The pressed lid of a round tin, with its rolled rim. The pivot is the middle of the tin's top.
export function tinLid(radius: number) {
  const g = new T.Group()
  const side = [[radius + .0016, -.009], [radius + .0022, -.001], [radius + .001, .0022], [radius - .0022, .0022],
    [radius - .004, .0004], [radius * .74, .0004], [radius * .68, .0018], [radius * .5, .0018], [radius * .44, .0006], [0, .0006]]
  const geometry = new T.LatheGeometry(side.map(([x, y]) => new T.Vector2(x, y)), 28)
  // Map the metal flat from above; wrapped round the lathe it reads as a funnel.
  const { position, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / radius / 2 + .5, position.getZ(i) / radius / 2 + .5)
  g.add(new T.Mesh(geometry, steel()))
  const picture = new T.Mesh(new T.CircleGeometry(radius * .66, 28), shopFinish('tinart', .34, .25, '#d8d4c8', .15))
  picture.rotation.x = -Math.PI / 2
  picture.position.y = .0022
  g.add(picture)
  return g
}
