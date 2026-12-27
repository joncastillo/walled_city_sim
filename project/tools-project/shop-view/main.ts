import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { configureTextures } from '../../../engine/quality'
import { lens } from '../../../engine/lens'
import { studies } from '../../world/kowloon/studies/shops'

// /tools-project/shop-view/?shop=tobacco&pos=0,1.3,1.8&look=0,1,-1&fov=50
const query = new URLSearchParams(location.search)
const numbers = (key: string, fallback: string) => (query.get(key) ?? fallback).split(',').map(Number) as [number, number, number]
const renderer = new T.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true })
renderer.setSize(innerWidth, innerHeight)
await configureTextures(renderer.getContext() as WebGL2RenderingContext)
const scene = new T.Scene(), camera = new T.PerspectiveCamera(Number(query.get('fov') ?? 55), innerWidth / innerHeight, .03, 40)
camera.position.set(...numbers('pos', '0,1.4,2.2'))
camera.lookAt(...numbers('look', '0,1,-1'))
scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture
scene.environmentIntensity = .16
scene.add(new T.HemisphereLight('#aab4b8', '#2a2018', .45))
scene.userData.exposure = Number(query.get('exposure') ?? 1.5)
// Some reference photographs are black and white; mono=1 shows a study the same way so the two can be compared.
if (query.has('mono')) document.querySelector('canvas')!.style.filter = 'grayscale(1) contrast(1.12) brightness(1.06)'
const shop = await studies[query.get('shop') ?? 'tobacco'].build()
scene.add(shop.group)
// The extent of the whole study, and of anything that stands out into the street below head height.
const whole = new T.Box3(), proud = new T.Box3()
shop.group.updateMatrixWorld(true)
shop.group.traverse(part => {
  if (!(part instanceof T.Mesh)) return
  const size = new T.Box3().setFromObject(part)
  whole.union(size)
  if (size.max.z > .02 && size.min.y < 2.1) proud.union(size)
})
const round = (box: T.Box3) => [box.min.toArray(), box.max.toArray()].map(v => v.map(n => Math.round(n * 100) / 100))
Object.assign(window, { fit: { whole: round(whole), proud: proud.isEmpty() ? null : round(proud) } })
const view = lens(renderer, camera)
const draw = () => { view.draw(scene); requestAnimationFrame(draw) }
draw()
;(window as unknown as { ready: boolean }).ready = true
