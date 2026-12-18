import { mouthAt } from '../../components/characters/people/mouth'
import { performanceFor } from '../../components/characters/people/expression'
import scenes from '../../game/stories/prologue/lines.json'
import timing from '../../game/stories/prologue/voices/timing.json'
import request from '../../game/stories/prologue/voices/request-0-en.mp3?url'
import answer from '../../game/stories/prologue/voices/keeper-2-en.mp3?url'

const lines = [['request',0,.2,request],['keeper',2,7.55,answer]].map(([scene,i,start,url])=>{
  const line=scenes.find(s=>s.with===scene).lines[i]
  const {seconds,cues}=timing[scene+'-'+i+'-en']
  return {...line,start,end:start+seconds,cues,perform:performanceFor(line.expression,cues),audio:new Audio(url)}
})
export function spokenAt(t){return lines.find(line=>t>=line.start && t<line.end)}
export function voices(t,enabled,rate){
  for(const line of lines){
    const audio=line.audio
    if(!enabled || t<line.start || t>=line.end){if(!audio.paused)audio.pause();continue}
    audio.playbackRate=rate
    if(Math.abs(audio.currentTime-(t-line.start))>.12 || audio.paused)audio.currentTime=t-line.start
    if(audio.paused)audio.play().catch(()=>{})
  }
}
export function faceTrack(person){
  const faces=[]
  person.model.traverse(o=>{if(o.morphTargetDictionary)faces.push(o)})
  return (line,t)=>{
    const weights={}
    if(line){
      mouthAt(line.cues,t-line.start,weights)
      line.perform(t-line.start,weights)
    }
    for(const face of faces)for(const [key,index] of Object.entries(face.morphTargetDictionary))
      face.morphTargetInfluences[index]=weights[key]??0
  }
}
