import { shadeLift } from '../../../../components/architecture/self-light'
import { newYearPrint } from '../../../../components/signs/new-year-print'
import { westRecess } from './plan'
import { westDoorway } from './west-doorway'
import { westCorner } from './west-corner'
import { westLitter } from './west-litter'
import { eastMarks, recessLintel, recessWear } from './wall-wear'
import { angleFrame } from '../../../../components/architecture/angle-frame'
import { wornBlock, wornConcrete } from '../../../../components/architecture/worn-stone'
import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { bareBlock } from '../../../../components/architecture/bare-block'
import { steelDoor } from '../../../../components/architecture/steel-door'
import { cabinetHardware, cabinetStand } from '../../../../components/electrical/street-cabinet'
import { coupling, flange, saddle, stopcock, pipeBand, servicePaint } from '../../../../components/plumbing/pipe-fittings'
import { paper, pasteWeep, tornRemnant, tornStrip } from '../../../../components/signs/notice'
import { box,random,rod,wire } from '../../../../../engine/objects'

function cabinetFinish(width:number,height:number,seed:number) {
  const pixelsPerMetre=512
  const columns=Math.round(width*pixelsPerMetre)
  const rows=Math.round(height*pixelsPerMetre)
  const grain=random(seed)
  const cells=32
  const noise=Float32Array.from({length:cells*cells},()=>grain())
  const sample=(x:number,y:number)=>{
    const i=Math.floor(x), j=Math.floor(y)
    const u=x-i, v=y-j
    const a=u*u*(3-2*u), b=v*v*(3-2*v)
    const at=(col:number,row:number)=>noise[(row%cells)*cells+col%cells]
    const lower=T.MathUtils.lerp(at(i,j),at(i+1,j),a)
    const upper=T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),a)
    return T.MathUtils.lerp(lower,upper,b)
  }
  const response=new Uint8ClampedArray(columns*rows*4)
  const map=canvasMap(columns,rows,(c)=>{
    const paint=c.createImageData(columns,rows)
    for(let row=0;row<rows;row++) {
      const bottom=(rows-1-row)/pixelsPerMetre
      for(let col=0;col<columns;col++) {
        const x=col/pixelsPerMetre
        const edge=Math.min(x,(columns-1-col)/pixelsPerMetre)
        const clouds=sample(6*x,5*bottom)
        const streak=sample(34*x,2.5*bottom)
        const chips=sample(118*x,105*bottom)
        const grit=grain()-.5
        const rustHeight=.045+.29*sample(9*x,12)**2+.15*streak**3
        const corrosion=Math.max((rustHeight-bottom)*4,.09-edge*8)
        const oxide=T.MathUtils.smoothstep(corrosion+.85*(clouds-.5)+.7*(chips-.5),.14,.58)
        const seam=13*Math.exp(-Math.min(edge,bottom)/.016)
        const variation=21*(clouds-.5)+12*(streak-.5)+5*grit-seam
        const offset=(row*columns+col)*4
        // Rust runs from deep brown to tawny, pitted; a thin pale edge is where the paint has lifted.
        const pit=sample(260*x,240*bottom)-.5
        const lifted=oxide>.05&&oxide<.35?26:0
        paint.data[offset]=80+variation+lifted+oxide*(10+40*(chips-.5)+70*pit)
        paint.data[offset+1]=98+variation+lifted-oxide*(46-44*pit)
        paint.data[offset+2]=112+variation+lifted-oxide*(78-26*pit)
        paint.data[offset+3]=255
        const sheen=(151+72*clouds+24*streak)*(1-.83*oxide)+oxide*(chips-.5)*44
        response[offset]=sheen
        response[offset+1]=sheen
        response[offset+2]=sheen
        response[offset+3]=255
      }
    }
    c.putImageData(paint,0,0)
  })
  const relief=canvasMap(columns,rows,(c)=>{
    const pixels=c.createImageData(columns,rows)
    pixels.data.set(response)
    c.putImageData(pixels,0,0)
  })
  relief.colorSpace=T.NoColorSpace
  for(const texture of [map,relief]) texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  return new T.MeshPhongMaterial({
    map,bumpMap:relief,bumpScale:.002,specularMap:relief,specular:0x505050,shininess:30,
    // The recess takes so little light that the door and carcass went black.
    emissive:0xffffff,emissiveMap:map,emissiveIntensity:.11,
  })
}

export function servicePassage(g:T.Group, scene: T.Scene) {
  const r=random(748)
  const wall=wallFinish('exterior',68,'#aca28f',.89)
  const dark=wallFinish('exterior',29,'#777467',1.04)
  // After moma96: the pier south of the west door is black with old grime, and the door sills are dark wet stone.
  const sooted=wallFinish('exterior',31,'#68645a',.92), sill=wornConcrete(47,'#45433b')
  const render=wallFinish('cement',47,'#6a665c',1.1)
  const rust=aged('#73583d'), steel=aged('#58615c')
  const black=new T.MeshStandardMaterial({color:'#1d1f1f',roughness:.55,metalness:.3})
  for(const [side,depth,a,b,door] of [[-1,.63,westRecess.start,westRecess.end,westRecess.door],[1,.54,-10.66,-7.1,-9.68]]) {
    const x=side*(1.5-depth/2)
    for(const [i,[l,h]] of [[a,door-.46],[door+.46,b]].entries()) {
      const piece=tag(box(g,[x,1.62,(l+h)/2],[depth,3.25,h-l],side<0?(i?sooted:wall):dark), 'lane-recess-wall')
      // The pillar north of the west door has its own painted faces (west-doorway.ts).
      if (side > 0 || i) recessWear(g,piece,side,h-l,i)
      // Their own tint, or the self-light washes the dark pier and sills out pale.
      shadeLift(piece,.09,side<0&&i>0)
    }
    recessLintel(g,side*(1.5-depth),side,door,side<0?black:undefined)
    // The head takes its own wall's finish, or it shows as a pale panel over the door.
    shadeLift(tag(box(g,[x,2.77,door],[depth,.95,.92],side<0?wall:dark), 'lane-recess-wall'),.09)
    // A doorstep, its arrises worn round and knocked. `from` and `to` are distances from the middle of the lane.
    const step = (from: number, to: number, high: number, seed: number) => {
      const block = wornBlock(to-from,high,.904,sill,seed,.016)
      block.position.set(side*(from+to)/2,.002+high/2,door)
      g.add(tag(block, 'lane-steel-door'))
      shadeLift(block,.09,true)
      return block
    }
    // The west door stands open (west-doorway.ts); only its sill is built here.
    if (side < 0) {
      step(.7,1.41,.419,47)
      continue
    }
    // The leaf stands on its step, whose top is just under the foot of the door.
    step(.76,1.184,.213,48)
    const gate=steelDoor(.806,2.06,'gate','#c9c2b0')
    gate.position.set(side*1.16,.22,door)
    gate.rotation.y=-side*Math.PI/2
    g.add(tag(gate, 'lane-steel-door'))
    const frame = g.children.length
    // Rendered reveals each side, running back from the face of the wall.
    for (const offset of [-.4335,.4335])
      box(g,[side*1.0675,1.256,door+offset],[.225,2.074,.051],render)
    // Solid lining behind the door keeps the recess closed.
    box(g,[side*1.212,1.256,door],[.05,2.074,.912],dark)
    // An angle iron frame screwed over the edges of the opening, rusted through at the feet.
    const iron=angleFrame({ opening:.804, foot:.219, head:2.251, seed:4 })
    iron.position.set(side*.954,0,door)
    iron.rotation.y=-side*Math.PI/2
    g.add(iron)
    for (const part of g.children.slice(frame)) tag(part, 'lane-steel-door')
    for (const part of [gate, ...g.children.slice(frame)]) shadeLift(part,.12)
  }
  eastMarks(g)
  westDoorway(g, scene)
  westCorner(g)
  westLitter(g)
  // A New Year print pasted beside the door, as on the photographed alley doors.
  const print=newYearPrint()
  // Keeps the pipes and flex below where they were when the print drew its wear from this stream.
  for(let i=0;i<3686;i++) r()
  print.position.set(-.866,1.5,westRecess.door+.79)
  print.rotation.set(0,Math.PI/2,.02)
  g.add(tag(print, 'poster-new-year'))
  const bare=bareBlock(.55,.66,5)
  // On the pier south of the door, under the print: the north pier is taken by a ribbed door.
  bare.position.set(-.867,.74,westRecess.door+.79)
  bare.rotation.y=Math.PI/2
  g.add(tag(bare, 'lane-bare-block'))
  const cabinet = g.children.length
  // A distribution cabinet on legs projects past the return wall.
  box(g,[.764,1.38,-7.63],[.42,1.46,.71],cabinetFinish(.71,1.46,42))
  cabinetStand(g,[.61,.91],-7.39,0,.66,steel)
  cabinetStand(g,[.61,.91],-7.89,0,.66,steel)
  cabinetHardware(g,[.764,1.38,-7.63],{width:.42,height:1.46,depth:.71,door:.381},cabinetFinish(.39,.3,77),steel,rust)
  for(const x of [.61,.91]) {
    wire(g,[[x,2.05,-7.6],[x,2.28,-7.61],[1.24,2.68,-7.69]],.023)
  }
  box(g,[.767,1.39,-7.259],[.39,1.41,.024],cabinetFinish(.39,1.41,19))
  for (const part of g.children.slice(cabinet)) tag(part, 'lane-cabinet')
  // The two government sheets on the cabinet door, sized and spaced as in study-4.
  for (const warning of [true,false]) {
    const sheet=paper(warning, warning ? 52 : 90, warning)
    // The door's face is at -7.247. The rat warning stands 1.8 mm off it, so its paste and shadow are not buried.
    sheet.position.set(.764,warning?1.78:1.42,warning?-7.2452:-7.2465)
    sheet.rotation.z=warning?.038:-.09
    sheet.scale.setScalar(warning?.7:.8)
    // As much of their own colour as the cabinet paint keeps, so they do not sink into the recess.
    const face=sheet.material as T.MeshStandardMaterial
    face.emissive.set('#ffffff'); face.emissiveMap=face.map; face.emissiveIntensity=.08
    if (warning) {
      const weep=pasteWeep(.4,.2,7)
      weep.position.set(0,-.13,-.0006)
      sheet.add(weep)
      const old=tornRemnant(.085,.11,23)
      old.position.set(.19,-.2,-.0002)
      sheet.add(old)
    } else {
      // The foot corner has peeled into a curl, as on the photographed sheet.
      const curl=tornStrip(.085,.014,5)
      curl.position.set(.106,-.152,.001)
      curl.rotation.z=.5
      sheet.add(curl)
    }
    g.add(tag(sheet, warning ? 'poster-cabinet-ratbait' : 'poster-cabinet-private'))
  }
  const bundle = g.children.length
  // Angle iron brackets: a horizontal arm, a stay under it, both bolted to a wall plate.
  const stay=servicePaint('#57493a',.08)
  for (const z of [westRecess.end-.09,westRecess.door+.55,westRecess.door-.55,-10.53]) {
    box(g,[-.66,2.29,z],[.47,.008,.052],stay)
    box(g,[-.66,2.272,z-.022],[.47,.034,.008],stay)
    rod(g,[-.88,2.1,z],[-.45,2.27,z],.012,stay)
    box(g,[-.884,2.2,z],[.012,.26,.07],stay)
    for (const y of [2.09,2.29]) for (const dz of [-.022,.022]) rod(g,[-.88,y,z+dz],[-.866,y,z+dz],.008,rust,6)
  }
  // Five services, each painted by whoever laid it: fresh water, flushing water, gas and two spares.
  const coats=['#5d7a66','#4a6684','#b08a34','#8d8f86','#8c4534']
  for(let i=0;i<5;i++){
    const x=-.8+i*.076, y=2.343+(i%2)*.085, finish=servicePaint(coats[i])
    rod(g,[x,y,-10.69],[x,y,westRecess.end],.032,finish,18)
    for (const z of [-9.85+r()*.42,-7.55+r()*.31])
      coupling(g,[x,y,Math.min(z,westRecess.end-.066)+.033],'z',.032)
    for(const z of [-10.69,westRecess.end])
      rod(g,[x,y,z],[-.814+(i%3)*.197,2.85+.16*((i%3)%2),z],.032,finish,18)
    // An elbow collar at each turn up, and a clip where the pipe crosses each bracket.
    for (const z of [-10.69,westRecess.end]) coupling(g,[x,y,z],'z',.026)
    for (const z of [westRecess.end-.09,westRecess.door+.55,westRecess.door-.55,-10.53]) saddle(g,[x,y,z],'z',.032,i%2?0:Math.PI)
    for (const z of [-10.2+i*.09,-8.72-i*.07]) pipeBand(g,[x,y,z],.032,['#d8d4c0','#d8d4c0','#d9b02e','#c9c4b0','#b83a26'][i],i%2?-1:1)
  }
  flange(g,[-.8+.076*2,2.343,-8.9],'z',.032)
  stopcock(g,[-.8+.076*4,2.343,-9.55],'z',.032,0)
  stopcock(g,[-.8,2.343,-8.45],'z',.032,Math.PI)
  // A brass tag wired on by the water meter man, lettered with the flat it feeds.
  const disc=new T.Mesh(new T.PlaneGeometry(.085,.058),new T.MeshStandardMaterial({side:T.DoubleSide,metalness:.5,roughness:.4,map:canvasMap(128,88,c=>{
    c.fillStyle='#b9974c'; c.fillRect(0,0,128,88); c.fillStyle='#231a0c'; c.textAlign='center'; c.font='bold 40px "KaiTi",serif'; c.fillText('\u4e09\u6a13 A',64,58)
    c.beginPath(); c.arc(64,11,5,0,7); c.fill()
  })}))
  disc.position.set(-.496,2.262,-9.05); disc.rotation.y=Math.PI/2; g.add(disc)
  wire(g,[[-.496,2.343,-9.05],[-.492,2.32,-9.05],[-.496,2.288,-9.05]],.0022,'#8d877a')
  // Rag and wire binding a weeping joint.
  for (let k=0;k<7;k++) wire(g,[[-.76,2.475,-9.6+k*.012],[-.724,2.428,-9.595+k*.012],[-.688,2.47,-9.6+k*.012],[-.724,2.47,-9.605+k*.012]],.006,'#8d8268')
  for (const part of g.children.slice(bundle)) tag(part, 'lane-pipe-bundle')
  const flex = g.children.length
  for(let i=0;i<9;i++){
    const y=2.47+r()*.097, x=-.8+r()*.36
    wire(g,[[-.79,2.70,westRecess.end-.04],[x,y,westRecess.end-.14],[x+.08,y-r()*.27,-8.86],
      [x,y,-9.34],[x+.04,y-r()*.12,-10.1],[-.79,2.70,-10.86]],.009+r()*.01)
  }
  for (const part of g.children.slice(flex)) tag(part, 'wires')
}
