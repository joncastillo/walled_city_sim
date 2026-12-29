// Only the ground floor salon and its two people, for scoring their motion. Driven by score.mjs.
import * as T from 'three'
import { configureTextures, startsLow, tier } from '../../../engine/quality'
import { loadPeople } from '../../components/characters/people'
import { loadCushions } from '../../world/kowloon/studies/hairdresser/cushions'
import { loadBarberProps, loadHairdresser, salonDay, salonShop } from '../../world/kowloon/shops/barber'
import { holdOf, palmOf } from '../../components/characters/people/pose'
import { loadPainted } from '../../materials/painted'
import { building } from '../../world/kowloon/buildings/mei-building'

const BONES = ['hips', 'torso', 'neck', 'head', 'armL', 'elbowL', 'handL', 'armR', 'elbowR', 'handR',
  'hipL', 'kneeL', 'ankleL', 'hipR', 'kneeR', 'ankleR'] as const

async function open() {
  const renderer = new T.WebGLRenderer({ antialias: !startsLow(), preserveDrawingBuffer: true })
  const ready = configureTextures(renderer.getContext() as WebGL2RenderingContext)
  await Promise.all([loadCushions(), loadBarberProps(), loadPainted(), loadHairdresser()])
  await loadPeople(true)
  const scene = new T.Scene()
  scene.background = new T.Color('#20180f')
  const shop = building.shop, low = tier === 'low' || new URLSearchParams(location.search).has('low')
  const salon = salonShop(scene, low, shop)
  const day = salonDay(shop, salon, low, [0, 0, .185])
  scene.add(day.client.model, day.model, ...day.extras)
  scene.add(new T.HemisphereLight('#fff1d8', '#3a2c20', 1.7))
  const sun = new T.DirectionalLight('#fff6e4', 1.2)
  sun.position.set(shop.x + 3, 3, shop.z + 2.4)
  sun.target.position.set(shop.x + 1, .8, shop.z + .8)
  scene.add(sun, sun.target)
  renderer.setSize(400, 400)
  document.body.append(renderer.domElement)
  const camera = new T.PerspectiveCamera(50, 1, .05, 30)
  const room = (p: T.Vector3) => [+(p.x - shop.x).toFixed(4), +p.y.toFixed(4), +(p.z - shop.z).toFixed(4)]
  const at = (o: T.Object3D, x = 0, y = 0, z = 0) => room(o.localToWorld(new T.Vector3(x, y, z)))
  const { bones } = day.person
  const eye = new T.Vector3()

  // attend: seconds into the loop when somebody comes to talk, to check the interruption.
  function sample(time: number) {
    const state = day.seek(time, 0, null, time)
    scene.updateMatrixWorld(true)
    const joints = Object.fromEntries(BONES.map(name => [name, at(bones[name])]))
    const neck = day.client.person.bones.head, chin = day.client.person.bones.chin
    const broom = day.extras[2]
    return {
      beat: state.index, t: state.t, walking: state.walking, toolR: state.toolR, toolL: state.toolL,
      joints,
      yaw: day.model.rotation.y,
      angles: {
        elbowL: bones.elbowL.rotation.x, elbowR: bones.elbowR.rotation.x, kneeL: -bones.kneeL.rotation.x, kneeR: -bones.kneeR.rotation.x,
        wristL: bones.handL.rotation.x, wristR: bones.handR.rotation.x, lean: bones.torso.rotation.x, twist: bones.torso.rotation.y, neck: bones.neck.rotation.y + bones.head.rotation.y,
      },
      // The working point of each hand and where it was meant to be.
      grip: { R: at(bones.handR, ...holdOf('R').toArray()), L: at(bones.handL, ...holdOf('L').toArray()) },
      aim: { R: room(state.pose.R()), L: room(state.pose.L()) },
      client: { head: at(neck, chin.position.x, chin.position.y + .11, chin.position.z) },
      broom: broom.visible ? [at(broom), at(broom, .076, 1.15, 0), at(broom, .079 * (1.4 - .187), 1.4, 0)] : null,
      spray: day.held.spray.visible ? at(day.held.spray) : null,
    }
  }

  const VIEWS = { door: [[3.05, 1.65, 2.2], [1.2, .95, 1.1]], back: [[.35, 1.95, 2.35], [1.45, .85, .95]], mirror: [[2.55, 1.75, .45], [1.0, .95, 1.35]] } as const
  // Close-up cameras that follow the barber: [his right, up, ahead of him] from the thing looked at, and lens angle.
  const CLOSE = { full: [[1.2, .55, .75], 60], front: [[0, .75, 1.3], 58], macro: [[.3, .16, .12], 36], under: [[-.25, -.05, .22], 40], body: [[1.15, .45, 1.0], 46], face: [[.35, .1, .8], 34], hands: [[.55, .4, .25], 42], side: [[-1.4, .25, .2], 46], feet: [[.75, .65, .75], 36], floor: [[.35, 1.35, .55], 52] } as const
  type View = keyof typeof VIEWS | keyof typeof CLOSE | 'nape' | 'her' | 'lap' | `${'L' | 'R'}-${string}` | `her-${string}`
  function aim(view: keyof typeof VIEWS | keyof typeof CLOSE | 'nape' | 'her' | 'lap') {
    if (view in VIEWS) {
      const [from, to] = VIEWS[view as keyof typeof VIEWS]
      camera.fov = 50
      camera.position.set(shop.x + from[0], from[1], shop.z + from[2])
      camera.lookAt(shop.x + to[0], to[1], shop.z + to[2])
    } else if (view === 'her' || view === 'lap') {
      // The customer from in front and to his side, and her hands in the lap.
      const to = day.client.model.localToWorld(new T.Vector3(0, view === 'her' ? 1.02 : .9, -.28))
      camera.fov = view === 'her' ? 44 : 34
      camera.position.copy(day.client.model.localToWorld(new T.Vector3(view === 'her' ? .75 : .5, view === 'her' ? 1.35 : 1.35, view === 'her' ? -.72 : -.78)))
      camera.lookAt(to)
    } else if (view === 'nape') {
      // Behind the customer's head, for what the blades and comb do there.
      const to = day.client.person.bones.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, .04, .06))
      camera.fov = 40
      camera.position.set(to.x + .42, to.y + .22, to.z + .5)
      camera.lookAt(to)
    } else {
      const [offset, fov] = CLOSE[view as keyof typeof CLOSE]
      const world = (o: T.Object3D) => o.getWorldPosition(new T.Vector3())
      const to = view === 'macro' || view === 'under' ? bones.handR.localToWorld(new T.Vector3(0, -.09, 0))
        : view === 'hands' ? world(bones.handR).add(world(bones.handL)).multiplyScalar(.5)
        : view === 'face' ? world(bones.head)
        : view === 'floor' ? day.model.localToWorld(new T.Vector3(0, .05, -.55))
        : view === 'feet' ? world(bones.ankleL).add(world(bones.ankleR)).multiplyScalar(.5).setY(.25)
        : day.model.position.clone().setY(view === 'full' || view === 'front' ? 1.0 : 1.05)
      camera.fov = fov
      camera.position.copy(to).add(new T.Vector3(offset[0], offset[1], -offset[2]).applyAxisAngle(new T.Vector3(0, 1, 0), day.model.rotation.y))
      // Keep the camera inside the room.
      camera.position.x = T.MathUtils.clamp(camera.position.x, shop.x + .08, shop.x + 3.65)
      camera.position.z = T.MathUtils.clamp(camera.position.z, shop.z + .08, shop.z + 2.45)
      camera.lookAt(to)
    }
    camera.updateProjectionMatrix()
  }
  // Close on one hand, from its palm side, its back or the thumb's side, whichever way it is turned.
  function hands(side: 'L' | 'R', from: 'palm' | 'back' | 'thumb', far = .3) {
    const hand = bones[`hand${side}`], to = hand.localToWorld(holdOf(side))
    const way = from === 'thumb' ? new T.Vector3(0, 0, -1) : palmOf(side).multiplyScalar(from === 'palm' ? 1 : -1)
    way.applyQuaternion(hand.getWorldQuaternion(new T.Quaternion())).add(new T.Vector3(0, .35, 0)).normalize()
    camera.fov = 40
    camera.position.copy(to).addScaledVector(way, far)
    camera.lookAt(to)
    camera.updateProjectionMatrix()
  }
  function shot(time: number, view: View) {
    const state = day.seek(time, 0, null, time)
    day.person.update(time, .5)
    day.face(state.pose)
    day.client.person.update(time, .5)
    // A trailing ! leaves only the barber and what he holds, so nothing stands between the camera and his grip.
    const alone = view.endsWith('!'), hidden = alone ? scene.children.filter(o => o.visible && o !== day.model && !(o as T.Light).isLight) : []
    for (const o of hidden) o.visible = false
    // her-L-top and the like: close on one of the customer's hands from above or from in front.
    const hers = /^her-(L|R)-(top|front|side)$/.exec(view)
    const near = /^(L|R)-(palm|back|thumb)(?:-([\d.]+))?!?$/.exec(view)
    if (near) hands(near[1] as 'L' | 'R', near[2] as 'palm', near[3] ? +near[3] : undefined)
    else if (hers) {
      const side = hers[1] as 'L', from = day.client.model
      const to = day.herHands.bones[`hand${side}`].localToWorld(holdOf(side))
      const way = hers[2] === 'top' ? new T.Vector3(0, .26, .06) : hers[2] === 'front' ? new T.Vector3(0, .13, -.24) : new T.Vector3(side === 'L' ? -.25 : .25, .08, -.05)
      camera.fov = 38
      camera.position.copy(to).add(way.applyQuaternion(from.getWorldQuaternion(new T.Quaternion())))
      camera.lookAt(to)
      camera.updateProjectionMatrix()
    } else aim(view as Exclude<View, `${'L' | 'R'}-${string}` | `her-${string}`>)
    renderer.render(scene, camera)
    for (const o of hidden) o.visible = true
    return renderer.domElement
  }
  // Frames of one stretch of the loop, two views, in time order left to right.
  function strip(start: number, seconds: number, title: string, views: View[] = ['mirror', 'back'], count = 7) {
    const cell = 320, sheet = document.createElement('canvas')
    sheet.width = cell * count
    sheet.height = cell * views.length + 26
    const c = sheet.getContext('2d')!
    c.fillStyle = '#111'
    c.fillRect(0, 0, sheet.width, sheet.height)
    c.font = '16px sans-serif'
    c.fillStyle = '#fff'
    c.fillText(title, 8, 19)
    for (let i = 0; i < count; i++) {
      const t = seconds * (i + .5) / count
      for (const [row, view] of views.entries()) {
        c.drawImage(shot(start + t, view), i * cell, 26 + row * cell, cell, cell)
        c.fillText(t.toFixed(1) + 's ' + view, i * cell + 6, 44 + row * cell)
      }
    }
    return sheet.toDataURL('image/jpeg', .86)
  }
  // One frame of a review clip: two views side by side.
  const both = document.createElement('canvas')
  both.width = 800
  both.height = 400
  function pair(time: number, title: string, views: View[] = ['mirror', 'back']) {
    both.width = 400 * views.length
    const c = both.getContext('2d')!
    for (const [i, view] of views.entries()) c.drawImage(shot(time, view), i * 400, 0)
    c.font = '15px sans-serif'
    c.fillStyle = '#000a'
    c.fillRect(0, 0, both.width, 24)
    c.fillStyle = '#fff'
    c.fillText(title, 8, 17)
    return both.toDataURL('image/jpeg', .85)
  }
  // The game's own step, with the player standing at `at` (in the shop's metres): what he does when someone comes up. `away` metres towards the door.
  function live(clock: number, dt: number, away: number, views: View[]) {
    const towards = new T.Vector3(shop.x + 3.05, 0, shop.z + 2.2).sub(day.model.position).setY(0).normalize()
    day.update(clock, dt, day.model.position.clone().addScaledVector(towards, away).setY(1.45))
    both.width = 400 * views.length
    const c = both.getContext('2d')!
    for (const [i, view] of views.entries()) {
      aim(view as keyof typeof VIEWS)
      renderer.render(scene, camera)
      c.drawImage(renderer.domElement, i * 400, 0)
    }
    return both.toDataURL('image/jpeg', .85)
  }
  ready()
  Object.assign(window, { stage: {
    live, pair,
    duration: day.duration,
    beats: day.beats.map((b, i) => ({ name: b.name, start: day.starts[i], seconds: b.seconds, walk: !!b.to, client: b.client })),
    targets: Object.fromEntries(Object.entries(day.targets).map(([k, p]) => [k, room(p)])),
    size: (n: number) => renderer.setSize(n, n),
    name: (t: number) => day.seek(t, 0, null, t).beat,
    sample, strip, shot: (t: number, view: View) => shot(t, view).toDataURL('image/jpeg', .9),
    eye, day, scene, T, tier,
  } })
}
open().catch(error => { console.error(error.stack || error); Object.assign(window, { stageError: String(error.stack || error) }) })
