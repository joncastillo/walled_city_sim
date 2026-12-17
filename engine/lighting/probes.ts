import * as T from 'three'

const source = `
uniform sampler2D probeAtlas;
uniform vec3 probeSize;
uniform vec3 probeOrigin;
uniform float probeSpacing;
uniform float bounceAmount;
vec3 hemisphere(vec3 cell, float face) {
  vec2 uv = (cell.xz + .5 + probeSize.xz*vec2(floor(cell.y),face))/(probeSize.xz*vec2(probeSize.y,6.));
  vec2 shift = vec2(1./probeSize.y,0.);
  return mix(texture2D(probeAtlas,uv).rgb,texture2D(probeAtlas,uv+shift).rgb,fract(cell.y));
}
vec3 incoming(vec3 p,vec3 n){
  vec3 coord=(p+n*(probeSpacing*.44)-probeOrigin)/probeSpacing;
  vec3 edge=min(coord,probeSize-1.-coord);
  float blend=smoothstep(-.5,1.5,min(edge.x,min(edge.y,edge.z)));
  if(blend<=0. || bounceAmount==0.)return vec3(0.);
  vec3 cell=clamp(coord,vec3(0.),probeSize-1.001);
  vec3 faces=vec3(0.,2.,4.)+step(n,vec3(0.));
  vec3 weights=n*n;
  vec3 light=hemisphere(cell,faces.x)*weights.x
            +hemisphere(cell,faces.y)*weights.y
            +hemisphere(cell,faces.z)*weights.z;
  return light*bounceAmount*blend;
}`

type Grid={
  url:string
  size:T.Vector3
  origin:T.Vector3
  spacing:number
}

export function diffuseGrid({url,size,origin,spacing}:Grid){
  const installed=new WeakSet<T.Material>()
  const bounceAmount={value:1}
  const atlas=new T.TextureLoader().load(url)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.flipY=false
  atlas.generateMipmaps=false
  atlas.minFilter=T.LinearFilter

  function apply(group:T.Object3D){
    group.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      const m:T.Material=obj.material
      if(installed.has(m) || m.transparent || !(m instanceof T.MeshStandardMaterial ||
         m instanceof T.MeshLambertMaterial || m instanceof T.MeshPhongMaterial))return
      installed.add(m)
      const prepare=m.onBeforeCompile
      const key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-diffuse-probes'
      m.onBeforeCompile=(shader,renderer)=>{
        prepare.call(m,shader,renderer)
        if(shader.uniforms.probeAtlas)return
        shader.uniforms.probeAtlas={value:atlas}
        shader.uniforms.probeSize={value:size}
        shader.uniforms.probeOrigin={value:origin}
        shader.uniforms.probeSpacing={value:spacing}
        shader.uniforms.bounceAmount=bounceAmount
        shader.fragmentShader=source+'\n'+shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',`
          #if defined(RE_IndirectDiffuse)
            vec3 worldPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
            irradiance+=incoming(worldPoint,inverseTransformDirection(normal,viewMatrix));
          #endif
          #include <lights_fragment_maps>`)
      }
    })
  }
  return {apply,bounceAmount}
}
