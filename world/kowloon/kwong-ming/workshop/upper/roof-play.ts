import { roofShift } from './ascent'
import * as T from 'three'
import { mei } from '../../../../../components/characters/mei'

export function roofPlay(scene: T.Scene, height: number, shade: T.Texture): (time: number, active: boolean) => void {
  const children = ['#8b9d8c', '#c59b72'].map((shirt, index) => {
    const child = mei({shirt, shorts:index ? '#634c44' : '#344b5a', schoolbag:false, pigtails:index===1})
    child.model.scale.setScalar(index ? 0.91 : 0.95)
    const shadow = new T.Mesh(new T.PlaneGeometry(.81,.55),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    shadow.rotation.x = -Math.PI/2
    shadow.position.y = .011
    child.model.add(shadow)
    scene.add(child.model)
    return child
  })
  let last = 0
  return (time: number, active: boolean) => {
    for (const child of children) child.model.visible = active
    if (!active) return
    const dt = last ? Math.min(0.05, Math.max(0, time - last)) : 0
    last = time
    children.forEach((child, index) => {
      const phase = time * 0.8 - index * 0.85
      child.model.position.set(roofShift - 42.5 + 1.3 * Math.cos(phase), height, -2.1 + 0.9 * Math.sin(phase))
      child.model.rotation.y = Math.atan2(1.3 * Math.sin(phase), -0.9 * Math.cos(phase))
      child.animate(time, dt, 1.4)
    })
  }
}
