import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { drape } from '../../../engine-project/drape'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import { box, glow, paint, rod } from '../../../engine/objects'

const files = import.meta.glob<string>('./paint/*.webp', { eager: true, query: '?url', import: 'default' })

export function doubleDecker(bare = false) {
  const g = new T.Group()
  const cream = '#e5d8af', red = '#94251b', rubber = '#211f1a'
  const envMap = streetReflection()
  const glass = new T.MeshStandardMaterial({color:'#1c2c30',roughness:.1,metalness:.2,envMap,envMapIntensity:1})
  const skin = new T.MeshPhysicalMaterial({color:cream,roughness:.45,metalness:.1,clearcoat:.5,clearcoatRoughness:.2,envMap,envMapIntensity:.6})
  const body = new T.Mesh(new RoundedBoxGeometry(10.3,4.08,2.43,3,.19),skin)
  body.position.y=2.39
  g.add(body)
  for(const s of [-1,1]){
    for(const x of [-3.12,3.31]){
      const hub = (a:number,b:number,r:number,finish:string) =>
        rod(g,[x,.49,s*a],[x,.49,s*b],r,finish,28)
      hub(.98,1.23,.56,rubber)
      hub(1.23,1.28,.47,'#34302a')
      hub(1.28,1.3,.29,'#958f7a')
      hub(1.3,1.34,.16,red)
    }
    for(const y of [1.12,4.26]) box(g,[0,y,1.216*s],[9.99,.107,.016],red)
    for(const y of [1.78,3.49]){
      box(g,[s*5.15,y,0],[.046,1.06,2.13],glass)
      box(g,[s*5.18,y,0],[.029,1.06,.053],rubber)
      for(let i=0;i<10;i++){
        const x=(i-4.5)*.982
        if(y<2 && s===-1 && (i===4 || i===9)){
          for(const dx of [-.23,.23]){
            box(g,[x+dx,1.35,-1.235],[.45,1.94,.042],rubber)
            box(g,[x+dx,1.44,-1.26],[.38,1.62,.021],glass)
          }
          continue
        }
        box(g,[x,y,s*1.215],[.929,1.04,.036],glass)
        box(g,[x,y+.238,s*1.239],[.931,.03,.027],'#999888')
        box(g,[x-.18,y+.379,s*1.24],[.027,.26,.023],rubber)
      }
    }
    box(g,[s*5.13,.48,0],[.155,.18,2.35],rubber)
    box(g,[5.16,.86,s*.89],[.045,.16,.28],glow('#ffe5ad',1.35))
    box(g,[-5.16,.91,s*.98],[.042,.32,.153],red)
  }
  for(let j=0;j<6;j++) box(g,[5.163,.72+j*.069,0],[.034,.042,1.23],rubber)
  box(g,[5.16,2.638,0],[.04,.437,2.03],rubber)
  const ad = canvasMap(1024,96,c=>{
    c.fillStyle='#1a584e'
    c.fillRect(0,0,1024,96)
    c.fillStyle='#f4d38c'
    c.font='bold 68px "Microsoft JhengHei", sans-serif'
    c.fillText('\u6e2f \u5f0f \u5976 \u8336',64,73)
    c.font='bold italic 52px Georgia'
    c.fillText('Hong Kong Milk Tea',480,68)
  })
  const panel = new T.MeshLambertMaterial({map:ad})
  for(const s of [-1,1]){
    const face = new T.Mesh(new T.PlaneGeometry(6.66,.546),panel)
    face.rotation.y = s<0 ? Math.PI : 0
    face.position.set(-.31,2.656,s*1.222)
    g.add(face)
    for(let j=0;j<8;j++)
      box(g,[-5.161,1.58+j*.075,s*.537],[.022,.043,.882],'#4e4a3e')
  }
  box(g,[-5.185,.733,0],[.032,.154,.518],'#e5b859')
  return bare ? g : drape(g, files, 'bus')
}
