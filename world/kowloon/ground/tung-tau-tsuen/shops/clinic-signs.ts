import type { Group } from 'three'
import { tag } from '../../../../../engine/tag'
import { light } from '../../../../../engine/objects'
import { projecting, type Board } from '../../../../../components/signs/projecting'
import { gateHalfWidth, bayWidth } from './plan'

// Girard and Lambot, City of Darkness, p. 178. Near pair, next pair,
// lower overlapping signs. Fronts face along the street. The assignment
// to these bays and the depth of each support are inferred.
const signs:Board[]=[
  {x:4.19,y:5.52,z:-2.61,width:.55,height:2.64,lines:['\u694a\u6c38\u5149\u7259\u79d1'],light:.58},
  {x:4.04,y:3.68,z:-2.20,width:1.26,height:.62,lines:['\u79d1\u3000\u7259','\u5149 \u6c38 \u694a']},
  {x:-2.5,y:5.56,z:-2.29,width:.58,height:2.50,lines:['\u8a31\u71be\u660c\u7259\u79d1'],light:.65},
  {x:-2.90,y:3.99,z:-2.46,width:1.18,height:.42,lines:['\u79d1\u7259\u660c\u71be\u8a31']},
  {x:4.58,y:2.77,z:-1.83,width:1.34,height:.48,lines:['\u591a\u58eb\u660c\u6cf0\u694a'],ink:'#982f1c',light:1.2},
  {x:7.24,y:3.62,z:-2.6,width:.36,height:1.06,lines:['\u592b\u5a66\u5730\u4e0b'],ink:'#e3b67a',paper:'#9f3326',light:.46},
  {x:7.85,y:2.84,z:-2.14,width:.33,height:.85,lines:['\u8a3a\u6240'],ink:'#f7d49d',paper:'#a9311d'},
  {x:2.04,y:3.03,z:-2.10,width:.97,height:.92,lines:['\u8a3a\u6240','\u5167\u5916\u79d1','\u5a66\u79d1'],ink:'#862921',light:1.22},
  {x:-5.46,y:3.10,z:-2.83,width:.98,height:.82,lines:['\u6c7d\u6c34','\u51b0\u5ba4'],ink:'#fff4ce',paper:'#bb4832'},
  {x:-3.02,y:3.31,z:-2.10,width:1.04,height:.43,lines:['\u897f\u91ab\u9673'],ink:'#6f1f18'},
  {x:-6.75,y:3.87,z:-1.82,width:.52,height:1.42,lines:['\u4e2d\u91ab\u8a3a\u6240'],light:1.1},
  {x:-10.38,y:2.96,z:-2.91,width:1.56,height:.67,lines:['\u7cb5\u3000\u897f'],ink:'#664639'},
  {x:-13.27,y:4.26,z:-2.23,width:.39,height:1.61,lines:['\u7259\u79d1']},
  {x:-15.69,y:3.22,z:-1.94,width:1.21,height:.59,lines:['\u5927\u85e5\u623f']},
]

export function clinicSigns(g:Group) {
  for(const board of signs){
    const bay=Math.floor((Math.abs(board.x)-gateHalfWidth)/bayWidth)
    const wall=[.09,.01,.23,.12,.26][bay]+.08
    g.add(tag(projecting(board,wall),'road-sign-brackets'))
  }
  light(g,[-13.62,10.2,-4.5],'#ffc096',51,15)
  light(g,[3.31,3.76,-2.17],'#ff9155',13,6.4)
  light(g,[-3.75,3.48,-2.86],'#ffb17a',16,7.8)
  light(g,[-10.27,4.7,-3.55],'#f3c9a6',19,9.4)
}
