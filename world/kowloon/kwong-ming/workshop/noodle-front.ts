import * as T from 'three'
import { box, rod } from '../../../../engine/objects'

export function noodleFront(g:T.Group,tile:T.Material,wall:T.Material,steel:string) {
  box(g,[1.228,.003,-3],[.544,.018,4.65],tile)
  box(g,[1.385,3,-3],[.63,.12,4.65],wall)
  for(const z of [-.595,-5.405])
    box(g,[1.25,1.5,z],[.49,3,.16],tile)
  box(g,[1.07,2.77,-2],[.2,1.24,4],wall)
  box(g,[1.07,1.7,-4.24],[.2,3.4,.48],wall)
  box(g,[1.07,1.075,-3.94],[.2,2.15,.12],tile)
  box(g,[1.07,.438,-1.06],[.2,.876,2.12],tile)
  box(g,[1.049,.892,-1.065],[.3,.032,2.11],steel)
  for(const z of [-3.94,-2.06,-.55,-.065])
    box(g,[.952,1.12,z],[.084,2.24,.089],steel)
  for(const y of [.945,1.826,2.14])
    box(g,[.974,y,-1.06],[.062,.035,2.02],steel)
  box(g,[1.01,1.53,-.303],[.083,1.24,.418],wall)
  for(let i=0;i<9;i++)
    rod(g,[.957,.94,-1.9+i*.15],[.957,2.15,-1.9+i*.15],.009,steel,8)
  const pane=new T.MeshPhongMaterial({color:'#b6c5ab',opacity:.16,transparent:true,depthWrite:false})
  box(g,[1.03,1.53,-1.3],[.008,1.22,1.414],pane)
}
