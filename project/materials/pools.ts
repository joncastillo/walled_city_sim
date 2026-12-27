import { liveUniform } from '../../engine/ready-made/live-uniforms'
import * as T from 'three'
import { random } from '../../engine/objects'

export const rainFilm=liveUniform('rain-film',0)
let basinMask: T.DataTexture | undefined

export function depressions(){
  if (basinMask) return basinMask
  const width=384,height=1152
  const data=new Uint8Array(width*height)
  const r=random(872)
  const grid=Float32Array.from({length:256*256},()=>r())
  function sample(x:number,y:number){
    const a=Math.floor(x), b=Math.floor(y)
    const fx=x-a, fy=y-b
    const i=b*256+a
    return (grid[i]*(1-fx)+grid[i+1]*fx)*(1-fy)+(grid[i+256]*(1-fx)+grid[i+257]*fx)*fy
  }
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=i/width,y=j/height
    const channel=Math.abs(x-.42-.074*Math.sin(19*y)-.028*Math.cos(48*y))
    const wear=.43*sample(x*6,y*12)+.28*sample(x*13,y*31)+.18*sample(x*28,y*80)
      +.08*sample(x*75,y*220)+.03*r()
    data[j*width+i]=Math.min(255,255*(wear+.12*Math.exp(-100*channel*channel)))
  }
  const tex=new T.DataTexture(data,width,height,T.RedFormat)
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return basinMask = tex
}

// 'shine' makes the pools throw back more of the material's own reflection picture. Low has no mirror over them (wet.ts).
export function rainOnConcrete(material:T.MeshStandardMaterial,repeat:number,shine=0){
  const prepare=material.onBeforeCompile
  material.userData.rainConcrete = { repeat, shine }
  material.customProgramCacheKey=()=> 'wet-concrete'+shine
  material.onBeforeCompile=(shader,renderer)=>{
    prepare.call(material,shader,renderer)
    shader.uniforms.basins={value:depressions()}
    shader.uniforms.rainFilm=rainFilm
    shader.fragmentShader='uniform sampler2D basins; uniform float rainFilm;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float hollow=texture2D(basins,vMapUv/vec2(1.,${repeat.toFixed(5)})).r;
        float damp=smoothstep(.32,.65,hollow)*rainFilm;
        float pool=smoothstep(.545,.60,hollow)*rainFilm;
        diffuseColor.rgb*=1.-.47*damp;
        roughnessFactor=mix(roughnessFactor,.32,damp);
        roughnessFactor=mix(roughnessFactor,.115,pool);`)
      .replace('#include <normal_fragment_maps>', 'vec3 flatN=normal;\n#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', 'normal=normalize(mix(normal,flatN,pool*.91));\n#include <emissivemap_fragment>')
    if(shine)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #ifdef USE_ENVMAP
          radiance*=1.+pool*${shine.toFixed(2)};
        #endif`)
  }
}
