import * as T from 'three'

// The four fingers share two joints. Fit their skin to the glass after posing
// those joints so the longer fingers do not poke through or float off the label.
export function bottleGrip(person){
  const base={value:new T.Vector3()}, weight={value:0}
  const names=['gripR','tipsR','endsR','thumbR']
  function fit(material){
    const previous=material.onBeforeCompile.bind(material)
    const key=material.customProgramCacheKey()
    material.customProgramCacheKey=()=>key+'-bottle-grip'
    material.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer)
      shader.uniforms.gripBase=base
      shader.uniforms.gripWeight=weight
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`
        #include <common>
        attribute float fingerWeight;
        uniform vec3 gripBase;
        uniform float gripWeight;
      `).replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        if(fingerWeight * gripWeight > 0.0){
          vec3 delta=(modelMatrix * vec4(transformed,1.0)).xyz-gripBase;
          float radius=length(delta.xz);
          float glass=mix(.0346,.0125,smoothstep(.17,.226,delta.y));
          // Keep a rounded pad outside the glass and taper into the palm.
          float pad=.001+.010*smoothstep(glass-.008,glass+.018,radius);
          vec2 shift=delta.xz/max(radius,.0001)*(glass+pad-radius);
          vec3 worldShift=vec3(shift.x,0.0,shift.y)*fingerWeight*gripWeight;
          transformed+=vec3(dot(worldShift,modelMatrix[0].xyz),dot(worldShift,modelMatrix[1].xyz),dot(worldShift,modelMatrix[2].xyz));
        }
      `)
    }
  }
  for(const mesh of person.model.children){
    if(!mesh.isSkinnedMesh)continue
    const finger=mesh.skeleton.bones.map(b=>names.includes(b.name))
    if(!finger.some(Boolean))continue
    const {skinIndex,skinWeight}=mesh.geometry.attributes
    const weights=new Float32Array(skinIndex.count)
    for(let i=0;i<weights.length;i++){
      for(let j=0;j<4;j++)if(finger[skinIndex.getComponent(i,j)])weights[i]+=skinWeight.getComponent(i,j)
    }
    mesh.geometry.setAttribute('fingerWeight',new T.BufferAttribute(weights,1))
    mesh.material=mesh.material.clone()
    fit(mesh.material)
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    fit(mesh.customDepthMaterial)
  }
  return (bottle,amount)=>{base.value.copy(bottle);weight.value=amount}
}
