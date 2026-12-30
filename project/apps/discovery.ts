import type * as T from 'three'
import { nearbyObjects } from '../../engine/nearby'
import type { Subject } from '../../engine/tag'
import { documentary } from '../game/documentary'
import { chatting } from '../game/dialogue/chat'
import { photosFor } from '../game/location-photos/subjects'
import { locationPhotos } from './location-photos'
import './surroundings.css'

// standing: photos that belong to the spot itself, listed ahead of those on nearby objects.
export function discovery(scene: T.Scene, camera: T.Camera, mei: T.Object3D, standing: (at: T.Vector3) => string[] = () => []) {
  const narration = documentary(document.querySelector('main')!)
  const photos = locationPhotos(narration.stop)
  const references = ({id, references}: Subject) => references?.length ? [...references, ...photosFor(id)] : photosFor(id)
  const nearby = nearbyObjects(scene, camera, mei, s => !!(s.id && narration.near(s.id)) || references(s).some(photos.has), 2.3,
    s => !!(s.id && narration.reads(s.id)))
  let delay = 0
  // Milliseconds a frame for indexing large meshes near Mei ahead of her sight lines. The indexes take memory, so on
  // a phone they are built only for meshes a sight line really reaches.
  const phone = matchMedia('(pointer:coarse)').matches, aheadMs = phone ? .5 : 1.5
  return {
    narration, intersections: nearby.intersections, surface: nearby.surface,
    get open() { return photos.open },
    stop() { narration.stop(); photos.update([]); delay = 0 },
    seen(ray: T.Raycaster) {
      const id = nearby.pick(ray)?.id
      return id && narration.title(id) ? id : undefined
    },
    update(dt: number, busy = false) {
      narration.update(dt)
      // Keep actual sight lines responsive while the street is catching up.
      const recovering = scene.userData.streamRecovery
      nearby.prepareAhead(recovering ? .5 : aheadMs, phone || recovering)
      // What someone is saying to Mei comes before anything she would remark on.
      if (busy || chatting()) { photos.update([]); delay = 0; nearby.forget(); return }
      // A look around starts every .3 s and takes a few frames. Its answer comes on the frame it ends.
      const due = (delay -= dt) <= 0
      if (due) delay = .3
      camera.updateMatrixWorld()
      const subjects = nearby.around(due)
      if (!subjects) return
      photos.update([...standing(mei.position), ...subjects.flatMap(references)])
      // Mei's introduction comes before anything nearby. Like every near line it is heard once; ?fresh repeats it.
      narration.approach(['intro-demolition', ...subjects.flatMap(s => s.id ? [s.id] : [])])
    },
  }
}
