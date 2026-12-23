import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { junctionBox } from '../../../../components/electrical/junction-box'
import { box, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { laneEnd, laneStart } from '../../survey/map'

export const waterRuns = [
  {x:-1.3,y:2.85,radius:.04,finish:'#6a3f2b'},
  {x:-1.14,y:3.01,radius:.052,finish:'#353b35'},
  {x:-.96,y:2.85,radius:.064,finish:'#78776a'},
]

export function pipeReturns(g:T.Group,i:number) {
  const {x,y,radius,finish}=waterRuns[i]
  const collar=aged('#705840'), metal=aged(finish)
  const z=laneEnd-.18-.31*i
  wire(g,[[x,y,laneEnd],[x,y,z+.11],[x-.05,y,z+.03],[x-.16,y,z],[-1.55,y,z]],radius,metal)
  rod(g,[-1.507,y,z],[-1.41,y,z],radius*1.38,collar,14)
  rod(g,[x,y,laneEnd+.04],[x,y,laneEnd-.02],radius*1.21,collar,14)

  if(i===2){
    rod(g,[x,y,laneStart-.06],[x,y,laneStart+.05],radius*1.23,collar,16)
    rod(g,[x,y,laneStart+.05],[x,y,laneStart+.079],radius*1.1,metal,6)
  } else {
    const bend=laneStart+.29+.3*i
    wire(g,[[x,y,laneStart],[x,y,bend-.08],[x,y+.024,bend-.023],
      [x,y+.09,bend],[x,3.23,bend]],radius,metal)
    rod(g,[x,3.14,bend],[x,3.19,bend],radius*1.45,collar,16)
  }

  if(i!==1) return
  const lift = g.children.length
  // A separate lift line climbs beside the blank strip between windows.
  const at=-10.48
  rod(g,[x,y,at-.06],[x,y,at+.06],.078,collar,14)
  wire(g,[[x,y,at],[x,3.12,at],[-.723,3.29,at],[-.768,3.55,at]],.036,metal)
  rod(g,[-.768,3.55,at],[-.768,8.94,at],.036,metal,14)
  for(const height of [3.73,6.45,8.94]){
    rod(g,[-.768,height,at],[-.93,height,at],.022,metal,10)
    rod(g,[-.768,height-.042,at],[-.768,height+.042,at],.047,collar,12)
    rod(g,[-.875,height,at],[-.904,height,at],.051,collar,12)
  }
  for (const part of g.children.slice(lift)) tag(part, 'lane-lift-line')
}

export const trunkX=.79
export const trunkY=2.7
export const northBox=laneEnd-.44
export const southBox=laneStart+.44

export function cableEnds(g:T.Group) {
  const steel=aged('#665e4d'), jacket=aged('#3c423c')
  const x=-trunkX
  rod(g,[x,trunkY,northBox],[x,trunkY,southBox],.033,jacket)
  for(let z=laneEnd+2.35;z<laneStart;z+=1.7){
    rod(g,[x,trunkY,z-.024],[x,trunkY,z+.024],.042,steel)
    rod(g,[x,trunkY,z],[x,3.32,z],.009,steel,6)
  }
  const boxes = g.children.length
  for(const z of [northBox,southBox]){
    // The screwed cover looks down at whoever walks under it.
    const joint = junctionBox(.554, .174, .167, { seed: z < 0 ? 2 : 5, tails: 3 })
    joint.position.set(-.568, 2.644, z)
    joint.rotation.x = Math.PI / 2
    g.add(joint)
  }
  for (const part of g.children.slice(boxes)) tag(part, 'lane-junction-box')
  const hangers = g.children.length
  rod(g,[-1.53,3.13,laneEnd+.24],[-.34,3.13,laneEnd+.24],.024,steel)
  for(const run of waterRuns)
    rod(g,[run.x,run.y,laneEnd+.24],[run.x,3.13,laneEnd+.24],.011,steel)
  for (const part of g.children.slice(hangers)) tag(part, 'lane-pipe-hanger')
  rod(g,[-1.54,2.66,northBox],[-.83,2.66,northBox],.043,jacket)
  const wallBox = junctionBox(.253, .263, .105, { seed: 7 })
  wallBox.position.set(-1.464, 2.66, northBox)
  wallBox.rotation.y = Math.PI / 2
  g.add(tag(wallBox, 'lane-junction-box'))
  wire(g,[[x,2.72,southBox],[x,2.848,southBox],[x,3.23,southBox]],.037,jacket)
  rod(g,[x,3.136,southBox],[x,3.2,southBox],.064,steel,12)
}
