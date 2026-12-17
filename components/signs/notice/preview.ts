import * as T from 'three'
import { notice } from './index'

const scene = new T.Scene()
scene.background = new T.Color('#262925')
scene.add(new T.HemisphereLight('#c7c2ad', '#34372f', 2))
const key = new T.DirectionalLight('#e0cfaa', 2.5)
key.position.set(-2, 3, 4)
scene.add(key)
const board = notice()
board.position.y = 0.65
scene.add(board)
const floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshLambertMaterial({ color: '#393a33' }))
floor.rotation.x = -Math.PI / 2
floor.position.y = -0.25
scene.add(floor)
export { scene }
