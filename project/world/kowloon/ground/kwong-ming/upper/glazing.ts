import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { fromSky } from '../../../../../../engine/lighting/day-sources'
import { casements } from './casement'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

export function glazing(g: T.Group, x: number, y: number, z: number, width: number, height: number, laundry: boolean, scene:T.Scene) {
  const rng = random(laundry ? 71 : 91)
  const map = canvasMap(640, 512, c => {
    for (let i = 0; i < 10; i++) {
      c.save()
      c.translate(i % 5 * 128, Math.floor(i / 5) * 256)
      c.beginPath()
      c.rect(0, 0, 128, 256)
      c.clip()
      const sky = c.createLinearGradient(0, 0, 105, 256)
      sky.addColorStop(0, '#c5ddd835')
      sky.addColorStop(.46, '#96bdb51a')
      sky.addColorStop(1, '#94a29827')
      c.fillStyle = sky
      c.fillRect(0, 0, 128, 256)
      c.strokeStyle = '#d7c9a426'
      for (const w of [12, 20, 28]) {
        c.lineWidth = w
        c.strokeRect(0, 0, 128, 256)
      }
      for (let j = 0; j < 90; j++) {
        c.fillStyle = j % 4 ? '#c8d4cd24' : '#433a292a'
        c.fillRect(rng() * 128, 251 - rng() ** 3 * 102, .6 + rng(), 2 + rng() * 14)
      }
      if (laundry && i === 5) {
        const chip = new Path2D('M 0 198 L 17 214 L 14 222 L 44 239 L 53 256 L 0 256 Z')
        c.globalCompositeOperation = 'destination-out'
        c.fillStyle = '#fff'
        c.fill(chip)
        c.globalCompositeOperation = 'source-over'
        c.lineWidth = 1.5
        c.strokeStyle = '#eefbedd4'
        c.stroke(chip)
        c.stroke(new Path2D('M 17 214 L 39 194 L 42 174 L 66 156 M 39 194 L 57 187'))
      }
      c.restore()
    }
  })
  const glass = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide })
  glass.forceSinglePass = true
  fromSky(glass)
  if (laundry) {
    for (const i of [0,1,2,3,4]) {
      const full = i%2===0
      const pane = new T.Mesh(new T.PlaneGeometry(width/5,full?height:height/2),glass)
      const uv = pane.geometry.attributes.uv
      for(let j=0;j<uv.count;j++)
        uv.setXY(j,(i+uv.getX(j))/5,full?uv.getY(j):.5+.5*uv.getY(j))
      pane.position.set(x+(i-2)*width/5,y+(full?0:height/4),z)
      g.add(tag(pane, 'home-window-laundry'))
    }
    casements(scene,glass,x,y,z,width,height)
    return
  }
  const panes = new T.Mesh(new T.PlaneGeometry(width, height), glass)
  panes.position.set(x, y, z)
  g.add(tag(panes, 'home-window-flat'))
}
