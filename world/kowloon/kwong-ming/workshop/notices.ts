import * as T from 'three'

export type Notice = { id:string, label:string, at:T.Vector3, normal:T.Vector3, width:number, height:number }
const lists = new WeakMap<T.Object3D, Notice[]>()

export function notice(shell:T.Group, sign:T.Object3D, id:string, label:string, width:number, height:number) {
  const list = lists.get(shell) ?? []
  list.push({ id,label,width,height,at:sign.position.clone(),normal:new T.Vector3(0,0,1).applyQuaternion(sign.quaternion) })
  lists.set(shell,list)
}

export function notices(scene:T.Scene) {
  return scene.children.flatMap(o => lists.get(o) ?? [])
}
