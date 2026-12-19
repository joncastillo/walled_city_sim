import * as T from 'three'

// Pick a support shoe from the original ankle heights and speeds. Lock its
// contact point in world space, then carry the other shoe to its next contact.
export function footsteps(frames,scale){
  const tracks=[24,28].map(j=>frames.map(f=>new T.Vector3(...f[j]).multiplyScalar(.001*scale)))
  const speeds=tracks.map(track=>track.map((_,f)=>{
    const a=track[Math.max(0,f-1)],b=track[Math.min(track.length-1,f+1)]
    return 15*Math.hypot(a.x-b.x,a.z-b.z)
  }))
  const score=(i,f)=>tracks[i][f].y+.15*speeds[i][f]
  const contact=[[],[]]
  let support=0,changed=0
  for(let f=0;f<frames.length;f++){
    if(f-changed>=6 && score(support,f)>score(1-support,f)+.025){support=1-support;changed=f}
    for(let i=0;i<2;i++)contact[i][f]=i===support ||
      (speeds[i][f]<.22 && tracks[i][f].y-tracks[1-i][f].y<.025)
  }
  return tracks.map((track,i)=>{
    const steps=track.map(p=>p.clone())
    const anchors=[]
    for(let f=0;f<track.length;f++){
      if(!contact[i][f])continue
      const start=f
      while(f+1<track.length && contact[i][f+1])f++
      const anchor=track[Math.floor((start+f)/2)].clone().setY(0)
      for(let k=start;k<=f;k++)steps[k].copy(anchor)
      anchors.push({start,end:f,anchor})
    }
    for(let k=1;k<anchors.length;k++){
      const a=anchors[k-1],b=anchors[k]
      const lift=Math.min(.065,.19*a.anchor.distanceTo(b.anchor))
      for(let f=a.end+1;f<b.start;f++){
        const t=(f-a.end)/(b.start-a.end)
        steps[f].lerpVectors(a.anchor,b.anchor,t*t*(3-2*t))
        steps[f].y=lift*Math.sin(Math.PI*t)**2
      }
    }
    return steps
  })
}
