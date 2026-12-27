import * as T from 'three'
import { random } from '../../../../engine/objects'

// A single seamless noise field viewed through two moving layers of cloud.
export function cloudCover(scene:T.Scene) {
  const rng=random(155)
  const noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>rng()*256),256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=noise.minFilter=T.LinearFilter
  noise.needsUpdate=true
  const uniforms={
    field:{value:noise},mist:{value:0},wet:{value:0},clock:{value:0},
    night:{value:false},horizon:{value:scene.background},
  }
  const material=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`uniform sampler2D field;
      uniform float clock,wet,mist;
      uniform vec3 horizon;
      uniform bool night;
      varying vec3 ray;
      float cloud(vec2 p){
        return texture2D(field,p).r*.48 + texture2D(field,p*2.1).r*.27
          +texture2D(field,p*4.3).r*.15 + texture2D(field,p*9.1).r*.07
          +texture2D(field,p*18.2).r*.03;
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 p=d.xz/(max(d.y,0.)+.16)*.021;
        float m=cloud(p+vec2(clock*.00053,.3));
        float veil=cloud(p*1.9+vec2(clock*.00023,.1));
        float cover=smoothstep(.38,.73,m+.15*wet+.19*(veil-.5));
        vec3 air=mix(vec3(.14,.37,.67),vec3(.11,.16,.23),min(1.,wet*2.));
        vec3 vapour=vec3(.95,.93,.88)*(1.28-.74*veil)*(1.-.66*wet);
        vec3 sky=mix(air,vapour,cover);
        if(night){
          sky=mix(vec3(.0006,.0011,.003),vec3(.004,.006,.011)*(.9-.48*veil),cover);
          vec3 moon=normalize(vec3(-1.,2.34,.29));
          float angle=length(d-moon);
          float edge=clamp(fwidth(angle),.0003,.004);
          float disk=1.-smoothstep(.013-edge,.013+edge,angle);
          float transmission=exp(-cover*cover*(1.8+wet*3.));
          float surface=cloud((d.yz-moon.yz)*3.+.21);
          float haze=.26*exp(-angle*37.)+.018*exp(-angle*8.);
          sky+=transmission*vec3(1.,.96,.83)*(disk*(1.8+2.7*surface)+haze);
        }
        gl_FragColor=vec4(mix(horizon,sky,smoothstep(-.06,.32,d.y)*(1.-mist)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  material.userData.nativeClouds = true
  const dome=new T.Mesh(new T.SphereGeometry(1,24,12),material)
  dome.frustumCulled=false
  dome.renderOrder=900
  scene.add(dome)
  return (time:number,wet:number,mist:number,active:boolean,night=false)=>{
    dome.visible=active
    uniforms.night.value=night
    uniforms.clock.value=time
    uniforms.wet.value=wet
    uniforms.mist.value=mist
  }
}
