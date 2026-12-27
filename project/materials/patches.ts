import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../../engine/objects'

let repairs:T.Texture | undefined
export function concreteRepairMask(){
  if(repairs) return repairs
  const r=random(52)
  repairs=canvasMap(768,1536,c=>{
    c.fillStyle='#b2b2b2'
    c.fillRect(0,0,768,1536)
    for(let n=0;n<31;n++){
      c.save()
      const x=80+608*r(),y=106+1324*r()
      c.beginPath()
      const w=26+r()*118,h=28+r()*103
      for(let j=0;j<95;j++){
        const a=j*2*Math.PI/95
        const t=.71+.14*Math.sin(3*a+n)+.11*Math.cos(7*a)+.21*r()
        c.lineTo(x+w*t*Math.cos(a),y+h*t*Math.sin(a))
      }
      c.closePath()
      c.fillStyle=['#909090','#d1d1d1','#797979','#adadad'][n%4]
      c.fill()
      c.strokeStyle='#382d286a'
      c.lineWidth=1+r()*3
      c.stroke()
      c.clip()
      for(let i=0;i<1200;i++){
        c.fillStyle=['#38363380','#e2dcc5af','#52494066','#84796f96'][i%4]
        c.beginPath()
        c.ellipse(x+w*(2*r()-1),y+h*(2*r()-1),1+3*r(),.6+2*r(),r()*3,0,7)
        c.fill()
      }
      c.restore()
    }
    for(let i=0;i<16000;i++){
      const x=r()*768,y=r()*1536,d=.48+3.6*r()**6
      c.fillStyle='#e3ded179'
      c.fillRect(x,y+d*.44,d*1.5,d*.91)
      c.fillStyle='#2a211d94'
      c.beginPath()
      c.ellipse(x+d*.65,y,d,d*.67,r()*2,0,7)
      c.fill()
    }
  })
  repairs.colorSpace=T.NoColorSpace
  repairs.anisotropy=4
  return repairs
}

export function patchConcrete(mat:T.MeshStandardMaterial){
  const before=mat.onBeforeCompile
  mat.userData.concreteRepairs = true
  mat.customProgramCacheKey=()=> 'repairs-'+before.toString()
  mat.onBeforeCompile=(shader,renderer)=>{
    before.call(mat,shader,renderer)
    shader.uniforms.repairs={value:concreteRepairMask()}
    shader.fragmentShader='uniform sampler2D repairs;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 course = vMapUv * vec2(.96,.48);
        course.x += .12*sin(course.y*4.) + .04*texture2D(roughnessMap,vMapUv*.8).g;
        float gritDepth = texture2D(repairs,course).r;
        diffuseColor.rgb *= clamp(1.+(gritDepth-.69)*1.96,.16,1.65);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec2 slope = vec2(dFdx(gritDepth),dFdy(gritDepth));
        normal = normalize(normal+vec3(clamp(-slope*1.15,vec2(-.26),vec2(.26)),0.));`)
  }
  return mat
}
