//<caged-bulb
import { wire } from '../../../../../../engine/objects'
import { cagedBulb } from '../../../../../components/electrical/caged-bulb'
//caged-bulb>
//<standpipe
import { standpipeFittings } from './standpipe-fittings'
//standpipe>
import * as T from 'three'
import { hungTube } from '../../../../../components/household/hung-tube'
import { originalShop } from '../../../shops/shared/original-shops'
import { fitDentist, repaint } from '../../../shops/dentist'
import { studyShops, studyShopsInto } from './study-shops'
import { laneGoods } from './lane-goods'
import { fitWahSing } from '../../../shops/wah-sing'
import { align, mid } from '../../../survey/south'
import { street } from './plan'
import { tag } from '../../../../../../engine/tag'
import { laneStudyGoods } from './lane-studies-goods'
import { clinic, laneShops, wahSing } from './lane-shops'
import { jambSign } from '../../../studies/shops/signboards'
import { toothpasteBill } from '../../../../../components/signs/toothpaste-bill'

// Fits the two South Street shops with the north block's models and keeper. They stay outside the merged shell, and the
// keeper's ticker is left on the returned group.
// The four study shops hold the most by far: 53 MB of shapes and 75 MB of pictures. A phone leaves them out here and
// builds them as an area of their own ('studyArea'), as an iPhone closed the page with them in hand on the loading screen.
export async function studyArea(low: boolean, fit?: (shop: T.Object3D) => void) {
  const root = new T.Group()
  await studyShopsInto(root, low, 300, fit)
  align(root)
  root.updateMatrixWorld(true)
  return root
}

export async function laneRooms(scene: T.Object3D, low: boolean, withStudies = true) {
  const root = new T.Group(), fitted: Promise<void>[] = []
  scene.add(root)
  const rooms = new Map<typeof clinic, T.Group>()
  for (const s of laneShops) {
    const room = new T.Group()
    room.position.set(s.x, 0, s.z)
    room.rotation.y = Math.atan2(s.nx, s.nz)
    rooms.set(s, room)
    root.add(room)
    // The Wah Sing keeper arrives later, untagged, and takes the room's own name. Everything else gets its own.
    if (s === wahSing) room.userData.doc = 'shop-wahsing-keeper'
    fitted.push(originalShop(room, s.kind, low, repaint))
    const front = new T.Group()
    front.position.copy(room.position)
    front.rotation.y = room.rotation.y
    const lamp = hungTube(Math.min(1.2, s.width - .6), .7, .54)
    lamp.position.set(0, 2.6, -.12)
    lamp.rotation.y = Math.PI / 2
    front.add(tag(lamp, 'shop-tube-light'))
    root.add(front)
  }
  await Promise.all(fitted)
  root.updateMatrixWorld(true)
  const dentist = rooms.get(clinic)!, store = rooms.get(wahSing)!
  const pavement = fitDentist(dentist, low, clinic.x + clinic.width / 2 - .1)
  fitWahSing(store)
  // One weak caged bulb over the end opening, bracketed off the shutter housing; its short range stays clear of the lane.
  const bulb = new T.Group()
  bulb.position.set(23.52, 2.73, mid)
  //<caged-bulb
  bulb.add(cagedBulb(.3))
  //caged-bulb>
  //!caged-bulb bulb.add(new T.Mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: '#ffe2ae' })))
  const glow = new T.PointLight('#ffd7a0', 5, 7, 1.6)
  glow.position.set(-.45, -.05, 0)
  bulb.add(glow)
  // Its flex leaves the back plate for a junction box on the housing and runs along the housing in clips to the jamb.
  const joint = new T.Mesh(new T.CylinderGeometry(.04, .04, .03, 20), new T.MeshStandardMaterial({ color: '#8d8572', roughness: .6 }))
  joint.rotation.z = Math.PI / 2
  joint.position.set(.322, .25, .16)
  bulb.add(joint)
  wire(bulb, [[.292, .2, .02], [.27, .215, .06], [.295, .21, .11], [.317, .24, .145]], .007, '#1b1a17')
  wire(bulb, [[.322, .26, .19], [.318, .255, .45], [.324, .245, .72], [.318, .25, 1.02], [.326, .24, 1.3]], .007, '#1b1a17')
  for (const z of [.45, .72, 1.02]) wire(bulb, [[.34, .235, z], [.312, .251, z], [.34, .268, z]], .004, '#8a877c')
  tag(bulb, 'shop-caged-bulb')
  // P14's dentist jamb and lamp box, on the plain west end wall beside the arrival passage.
  const jamb = tag(jambSign(true), 'lane-sign-ng')
  jamb.position.set(street.west, 0, 5.33)
  jamb.rotation.y = Math.PI / 2
  // The pier between the dentist's front wall and the arrival passage is under half a metre, so the narrow form is used.
  // A little under full size, so the tin awning above does not cut off the lamp box.
  jamb.scale.setScalar(.92)
  // P18's toothpaste bill, pasted on the strip of wall between the small dentist's jamb and the barred window.
  const paste = toothpasteBill()
  paste.position.set(street.west + .27, 1.17, street.north + .004)
  paste.rotation.z = -.018
  root.add(paste, bulb, laneGoods(), pavement, laneStudyGoods(), jamb)
  if (withStudies) root.add(await studyShops(low))
  ;(root.userData.tickers ??= []).push(...pavement.userData.tickers ?? [])
  align(root)
  //<standpipe
  root.updateMatrixWorld(true)
  root.attach(standpipeFittings())
  //standpipe>
  root.updateMatrixWorld(true)
  if (import.meta.env.DEV && scene instanceof T.Scene) lookCamera(scene)
  return root
}

// Capture only: ?look=x,y,z,tx,ty,tz[,fov[,light]] fixes the camera for reference studies.
function lookCamera(scene: T.Scene) {
  const v = new URLSearchParams(location.search).get('look')?.split(',').map(Number)
  if (!v) return
  const [x, y, z, tx, ty, tz, fov = 45, light = 0] = v
  if (light) {
    const fill = new T.PointLight('#ffe6c6', light, 6)
    fill.position.set(x * .6 + tx * .4, Math.max(y, ty) + .5, z * .6 + tz * .4)
    scene.add(fill)
  }
  scene.onBeforeRender = (_r, _s, camera) => {
    const k = camera as T.PerspectiveCamera
    k.position.set(x, y, z)
    k.near = .1
    k.fov = fov
    k.lookAt(tx, ty, tz)
    k.updateProjectionMatrix()
    k.updateMatrixWorld()
  }
}
