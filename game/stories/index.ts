import type * as T from 'three'
import type { Person } from '../../components/characters/people'
import { errand } from './errand'
import { channelZero, warnings } from './channel-zero'
import { trail } from './knocks'
import { shopTalk } from './shop-talk'

export interface WorldActions {
  say(id:string):void
  listen(fn:(id:string)=>boolean):void
  register(lines:{with:string,lines:{by:string,en:string,yue:string,tl:string}[]}[], sounds:Record<string,string>):void
}

export interface Chapter {
  readonly complete:boolean
  readonly busy:boolean
  readonly objective:string
  readonly notebook:boolean
  pick(ray:T.Raycaster): (()=>void) | undefined
  update(dt:number, room:string, supplies:boolean, home:boolean, available:boolean):void
}

export type ChapterFactory = (guide:()=>void)=>Chapter

export function storySession(enabled:boolean, scene:T.Scene, camera:T.PerspectiveCamera,
  mei:Person, keeper:T.Object3D, objects:WorldActions, arrival:boolean) {
  if (!enabled) return { goal:null, scenes:shopTalk, broadcast:null }
  const goal = errand(scene,camera,mei,keeper,guide=>trail(scene,camera,mei.model,objects,guide))
  const broadcast = channelZero(scene,camera,mei.model,arrival,goal.conclude)
  return { goal, scenes:warnings(goal), broadcast }
}
