// A person in a room who goes on moving: posed just before they are drawn, so nobody out of sight costs anything.
import * as T from 'three'
import { person, type Clothes, type PersonName } from '../people'
import { player, type Clip, type Plan } from '../people/clip'
import { describe, onlyBody } from '../../../../engine/entities'

// Runs tick, at most once a frame, whenever any skin under g is about to be drawn.
export function onDraw(g: T.Object3D, tick: (time: number, dt: number) => void) {
  const skins: T.SkinnedMesh[] = []
  g.traverse(o => { if (o instanceof T.SkinnedMesh) skins.push(o) })
  let last = -1
  const step = (time: number) => {
    if (Math.abs(time - last) < .008) return
    const dt = last < 0 ? .5 : Math.min(.1, Math.abs(time - last))
    last = time
    g.updateWorldMatrix(true, true)
    tick(time, dt)
    g.updateMatrixWorld(true)
  }
  step(0)
  last = -1
  for (const skin of skins) {
    // Anything already done as this skin is drawn goes on: a person's own face is fetched there (people/faces.ts).
    const before = skin.onBeforeRender
    skin.onBeforeRender = (...drawn) => {
      before.apply(skin, drawn)
      step(performance.now() / 1000)
    }
    skin.skeleton.update()
    skin.computeBoundingSphere()
    // Room for arms that reach further than in the first pose.
    skin.boundingSphere!.radius += .35
    skin.frustumCulled = true
  }
}

// Faces +Z from its own origin, like figure(). tick runs at most once a frame.
export function living(who: PersonName, clothes: Clothes, clip: Clip, y = 0, plan?: Plan) {
  const g = new T.Group()
  const self = person(who, clothes), { model } = self
  model.position.y = y
  model.rotation.y = Math.PI
  g.add(model)
  onlyBody(model)
  describe(g, 'person', who)
  const motion = player(self, clip, plan)
  const faces: T.Mesh[] = []
  model.traverse(o => {
    if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh)
  })
  // Set face shapes over what speech and blinking left there.
  const face = (weights: Record<string, number>) => {
    for (const o of faces) for (const key in weights)
      if (key in o.morphTargetDictionary!) o.morphTargetInfluences![o.morphTargetDictionary![key]] = weights[key]
  }
  const run = (tick: (time: number, dt: number) => void) => onDraw(g, tick)
  return { g, self, motion, face, run }
}
