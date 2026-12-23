import * as T from 'three'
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
  g.add(new T.Mesh(shell(),skin))
  // The dark wheel wells and floor pan seen under the arches.
  box(g,[0,.62,0],[9.8,.3,1.9],'#161513')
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
  if (bare) return g
  const bus = drape(g, files, 'bus')
  fittings(bus, rubber, red)
  return bus
}

// The side outline: skirts broken by two wheel arches, upright ends and a roof that rolls over at both.
// It keeps the 10.3 by 4.08 by 2.43 envelope the paintings are projected on.
function shell() {
  const s = new T.Shape(), bevel = .1, floor = .42, r = .65, cy = .49
  s.moveTo(-5.09, floor)
  for (const x of [-3.12, 3.31]) {
    const a = Math.asin((floor - cy) / r)
    s.lineTo(x - Math.cos(a) * r, floor)
    s.absarc(x, cy, r, Math.PI - a, a, true)
  }
  s.lineTo(5.09, floor)
  s.lineTo(5.09, 3.98)
  s.quadraticCurveTo(5.07, 4.37, 4.55, 4.37)
  s.lineTo(-4.7, 4.37)
  s.quadraticCurveTo(-5.09, 4.37, -5.09, 3.98)
  s.closePath()
  return new T.ExtrudeGeometry(s, { depth: 2.43 - bevel * 2, bevelThickness: bevel, bevelSize: .06, bevelSegments: 4,
    curveSegments: 18 }).translate(0, 0, -1.215 + bevel)
}

// Parts added over the painting: wheel arches, mirrors, route blinds, wipers, roof hatches and grab rails.
function fittings(g: T.Object3D, rubber: string, red: string) {
  const flare = new T.MeshLambertMaterial({ color: '#2a2723' })
  const chrome = new T.MeshStandardMaterial({ color: '#b9b7ae', roughness: .3, metalness: .9 })
  for (const s of [-1, 1]) for (const x of [-3.12, 3.31]) {
    const arch = new T.Mesh(new T.TorusGeometry(.63, .055, 6, 24, Math.PI), flare)
    arch.position.set(x, .49, s * 1.23)
    g.add(arch)
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4
      rod(g, [x + .22 * Math.cos(a), .49 + .22 * Math.sin(a), s * 1.3], [x + .22 * Math.cos(a), .49 + .22 * Math.sin(a), s * 1.325], .028, chrome, 6)
    }
    // A mud flap hangs behind each wheel.
    box(g, [x - .68, .34, s * 1.14], [.035, .42, .24], rubber)
  }
  const blind = (route: string, place: string) => new T.MeshBasicMaterial({ map: canvasMap(512, 112, c => {
    c.fillStyle = '#141310'
    c.fillRect(0, 0, 512, 112)
    c.fillStyle = '#efe9d2'
    c.font = 'bold 76px sans-serif'
    c.textBaseline = 'middle'
    c.fillText(route, 18, 60)
    c.font = 'bold 52px "Microsoft JhengHei", sans-serif'
    c.fillText(place, 168, 58)
  }), color: '#b9b4a4' })
  const destination = blind('1A', '\u5c16\u6c99\u5480\u78bc\u982d')
  for (const s of [-1, 1]) {
    const sign = new T.Mesh(new T.PlaneGeometry(1.75, .38), destination)
    sign.rotation.y = s * Math.PI / 2
    sign.position.set(s * 5.215, 4.05, 0)
    g.add(sign)
    box(g, [s * 5.19, 4.05, 0], [.035, .46, 1.84], rubber)
    // Mirrors stand out from the front corners, on bent arms.
    rod(g, [5.08, 2.3, s * 1.2], [5.43, 2.18, s * 1.34], .016, chrome, 6)
    box(g, [5.45, 2.0, s * 1.36], [.07, .4, .17], rubber)
    rod(g, [5.2, 1.3, s * .12], [5.2, 1.72, s * .52], .009, rubber, 5)
    rod(g, [5.19, 1.0, s * 1.13], [5.19, 2.3, s * 1.13], .018, chrome, 8)
  }
  for (const x of [-3, -.2, 2.6]) {
    box(g, [x, 4.45, 0], [.82, .07, .7], '#cfc6a2')
    box(g, [x, 4.492, 0], [.68, .025, .56], '#a9a184')
  }
  for (const s of [-1, 1]) box(g, [0, .66, s * 1.222], [3.6, .045, .014], red)
}
