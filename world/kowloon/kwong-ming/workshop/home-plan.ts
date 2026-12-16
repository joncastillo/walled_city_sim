import { halfWidth,laneStart } from './map'

export const front=laneStart+halfWidth
export const partition=front+3.3
export const back=partition+3
export const gap={left:-1.42,right:-.38}

// The fictional family opened the partition after moving in.
export const joined=new URLSearchParams(location.search).get('home')!=='original'
export const furnishings=[
  [-1.92,-.85,front+.22,front+2.31],
  [.92,1.97,front+1.63,partition-.1],
  [.34,1.95,back-1.02,back-.12]
]

export function insideHome(x:number,z:number,r:number) {
  if(Math.abs(x)<.62-r && z>front-.6 && z<front+.6)return true
  if(Math.abs(x)>=1.93-r||z<=front+.07+r||z>=back-.07-r)return false
  if(Math.abs(z-partition)<.075+r&&(!joined||x<gap.left+r||x>gap.right-r))return false
  return !furnishings.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
}
