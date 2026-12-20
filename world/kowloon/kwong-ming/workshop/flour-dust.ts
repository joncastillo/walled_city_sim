import * as T from 'three'

// 'extra' lays more flour everywhere; it also lies thicker low on walls and legs when set.
function dusty(material:T.Material, extra=0) {
  const m=material.clone()
  m.customProgramCacheKey=()=>material.customProgramCacheKey()+'flour'+extra
  m.onBeforeCompile=(shader,renderer)=>{
    material.onBeforeCompile(shader,renderer)
    shader.vertexShader='varying vec3 dustPoint; varying float facingUp;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
      #include <begin_vertex>
      dustPoint=(modelMatrix*vec4(position,1.)).xyz;
      facingUp=normalize(mat3(modelMatrix)*normal).y;`)
    shader.fragmentShader=`
      varying vec3 dustPoint;
      varying float facingUp;
      float grain(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float powder(vec2 p){
        vec2 a=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(grain(a),grain(a+vec2(1,0)),f.x),
          mix(grain(a+vec2(0,1)),grain(a+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=dustPoint.xz+dustPoint.y*vec2(.73,1.13);
      float layers=.48*powder(p*3.)+.32*powder(p*21.)+.2*grain(floor(p*480.));
      float top=smoothstep(.05,.92,facingUp);
      float ceiling=step(2.91,dustPoint.y);
      float loadDust=.26+.38*top+.13*ceiling;
      float desk=1.-smoothstep(.2,.93,length(dustPoint-vec3(4.,1.2,-1.15)));
      loadDust+=.31*desk;
      loadDust+=.21*exp(-length(dustPoint-vec3(3.3,1.4,-4.85)));
      ${extra ? 'loadDust+=' + extra.toFixed(2) + '+.2*(1.-smoothstep(0.,1.6,dustPoint.y))+.14*(1.-top);' : ''}
      float cover=smoothstep(.24,1.23,loadDust+layers-.24);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.76,.64),cover*.93);
    `)
  }
  return m
}

export function flourDust(g:T.Object3D, extra=0) {
  const colors=dusty(new T.MeshLambertMaterial({vertexColors:true}), extra)
  const finishes=new Map<T.Material,T.Material>()
  g.traverse(o=>{
    // Loose noodles keep their colour, and people are dusted by their own clothes.
    if(!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return
    const m=o.material
    if(m instanceof T.MeshLambertMaterial && !m.map && !m.transparent){
      const rgb=new Float32Array(o.geometry.attributes.position.count*3)
      for(let i=0;i<rgb.length;i+=3) m.color.toArray(rgb,i)
      o.geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
      o.material=colors
    } else if(m instanceof T.MeshStandardMaterial || m instanceof T.MeshPhongMaterial){
      if(!finishes.has(m)) finishes.set(m,dusty(m, extra))
      o.material=finishes.get(m)
    }
  })
}
