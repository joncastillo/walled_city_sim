import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function shutterPaper(paint:T.MeshStandardMaterial,side:number) {
  const r = random(side+24)
  const map = canvasMap(1024,1024,c=>{
    if (side<0) c.transform(-1,0,0,1,1024,0)
    c.save()
    c.translate(side<0 ? 340 : 663,548)
    c.rotate(-.13)
    c.fillStyle='#201d18ca'
    c.font='italic bold 83px KaiTi, serif'
    c.fillText(side<0 ? '\u52ff\u6cca\u8eca' : '\u8acb\u52ff\u5806\u7269',0,0)
    c.strokeStyle='#201a17ae'
    c.lineWidth=6
    c.stroke(new Path2D('M-15 23 Q162 4 277 13 L130 26'))
    c.restore()
    for (let i=0;i<(side<0?4:2);i++) {
      c.save()
      c.translate((side<0?106:225)+i*68,299+r()*113)
      c.rotate(r()*.24-.12)
      c.fillStyle=['#baaf99','#d4b582','#bebca5','#e5dcc2'][i]
      c.fillRect(0,0,115,147)
      c.fillStyle=i%2?'#802415':'#201d18'
      c.font='bold 41px serif'
      c.fillText(i%2?'\u62db\u8058':'\u51fa\u79df',15,49)
      for (let j=0;j<9;j++) c.fillRect(11,61+j*8,42+r()*48,2+r()*2)
      c.globalCompositeOperation='destination-out'
      for (let j=0;j<64;j++) c.fillRect(r()*120,147-r()**3*(i===0?116:31),r()*9,17)
      c.restore()
    }
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<3200;i++) c.fillRect(r()*1024,r()*680,1+r()*5,1+r()*2)
  })
  const base = paint.onBeforeCompile
  paint.onBeforeCompile = (shader,renderer)=>{
    base.call(paint,shader,renderer)
    shader.uniforms.paper = {value:map}
    shader.fragmentShader='uniform sampler2D paper;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `vec4 layer = texture2D(paper,panelUV);
       diffuseColor.rgb = mix(diffuseColor.rgb,layer.rgb,layer.a*.91);
       #include <color_fragment>`)
  }
}
