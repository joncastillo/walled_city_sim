import * as T from 'three'
import { noodleFactory } from '../lane-workshops'
import { shopScene } from '../shop-bake'

export async function bakeScene() {
  const model = new T.Group()
  noodleFactory(model, new T.Group(), true)
  const size = 768
  const room = shopScene(model, size)
  return { room, size, samples: 96, lamp: 22, lampColor: [1, .86, .61], sky: [.14, .17, .23] }
}
