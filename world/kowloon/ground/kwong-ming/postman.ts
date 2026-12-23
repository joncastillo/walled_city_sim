import { shadeLift } from '../../../../components/architecture/self-light'
import { pasteSmear, dogEar, loosen } from '../../../../components/signs/pasted-paper'
import { westRecess } from './plan'
import { recessLintel, recessWear } from './wall-wear'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { bareBlock } from '../../../../components/architecture/bare-block'
import { steelDoor } from '../../../../components/architecture/steel-door'
import { cabinetHardware, cabinetStand } from '../../../../components/electrical/street-cabinet'
import { coupling, flange, saddle, stopcock, pipeBand, servicePaint } from '../../../../components/plumbing/pipe-fittings'
import { paper } from '../../../../components/signs/notice'
import { box,random,rod,wire } from '../../../../engine/objects'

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

export function servicePassage(g:T.Group) {
  const r=random(748)
  const wall=wallFinish('exterior',68,'#aca28f',.89)
  const dark=wallFinish('exterior',29,'#777467',1.04)
  const rust=aged('#73583d'), steel=aged('#58615c')
  for(const [side,depth,a,b,door] of [[-1,.63,westRecess.start,westRecess.end,westRecess.door],[1,.54,-10.66,-7.1,-9.68]]) {
    const x=side*(1.5-depth/2)
    for(const [i,[l,h]] of [[a,door-.46],[door+.46,b]].entries()) {
      const piece=tag(box(g,[x,1.62,(l+h)/2],[depth,3.25,h-l],side<0?wall:dark), 'lane-recess-wall')
      recessWear(g,piece,side,h-l,i)
      shadeLift(piece,.09)
    }
    recessLintel(g,side*(1.5-depth),side,door)
    tag(box(g,[x,2.77,door],[depth,.95,.92],wall), 'lane-recess-wall')
    const gate=steelDoor(.806,2.06,side<0?'teal':'gate',side<0?'#ffffff':'#c9c2b0')
    gate.position.set(side*1.16,.22,door)
    gate.rotation.y=-side*Math.PI/2
    g.add(tag(gate, 'lane-steel-door'))
    const frame = g.children.length
    for (const offset of [-.43,.43])
      box(g,[side*1.08,1.27,door+offset],[.25,2.08,.054],rust)
    box(g,[side*1.055,.212,door],[.71,.419,.908],dark)
    // Solid lining behind the door keeps the recess closed.
    box(g,[side*1.21,1.26,door],[.05,2.11,.91],dark)
    for (const part of g.children.slice(frame)) tag(part, 'lane-steel-door')
    for (const part of [gate, ...g.children.slice(frame)]) shadeLift(part,.12)
  }
  // A New Year print pasted beside the door, as on the photographed alley doors.
  const print=new T.Mesh(new T.PlaneGeometry(.36,.62),new T.MeshLambertMaterial({map:canvasMap(288,496,c=>{
    c.fillStyle='#b3211b'
    c.fillRect(0,0,288,496)
    c.strokeStyle='#d9a441'
    c.lineWidth=7
    c.strokeRect(14,14,260,468)
    c.textAlign='center'
    c.fillStyle='#e7b552'
    c.font='bold 98px "KaiTi",serif'
    for(const [i,text] of [...'\u{606d}\u{8cc0}\u{65b0}\u{79a7}'].entries()) c.fillText(text,144,112+i*110)
    for(let i=0;i<900;i++){
      c.fillStyle=i%4?'#5e120f30':'#f0c7a038'
      c.fillRect(r()*288,r()*496,1+r()*16,1+r()*3)
    }
    // A year on the wall: sun and damp have bleached the foot, creases show pale, a corner has torn away.
    const bleach=c.createLinearGradient(0,250,0,496)
    bleach.addColorStop(0,'rgba(226,190,160,0)')
    bleach.addColorStop(1,'rgba(226,190,160,.45)')
    c.fillStyle=bleach
    c.fillRect(0,250,288,246)
    c.strokeStyle='rgba(248,224,200,.3)'
    c.lineWidth=2
    for(const y of [164,332]){ c.beginPath(); c.moveTo(0,y); c.lineTo(100,y+4); c.lineTo(288,y-3); c.stroke() }
    c.fillStyle='rgba(70,14,8,.3)'
    for(let i=0;i<7;i++) c.fillRect(20+r()*250,r()*140,2+r()*5,90+r()*240)
    // Pale paste tape at the top corners.
    c.fillStyle='rgba(214,190,130,.75)'
    for(const [x,turn] of [[22,-.75],[266,.75]]){ c.save(); c.translate(x,22); c.rotate(turn); c.fillRect(-34,-11,68,22); c.restore() }
    c.globalCompositeOperation='destination-out'
    c.fillStyle='#000'
    c.beginPath()
    for(const [x,y] of [[288,496],[288,422],[268,436],[262,458],[240,462],[228,496]]) c.lineTo(x,y)
    c.fill()
    for(let x=0;x<288;x+=10){ c.fillRect(x,496-r()*7,10,9); c.fillRect(x,-2,10,r()*5) }
  }), alphaTest:.5}))
  print.position.set(-.866,1.5,westRecess.door+.79)
  print.rotation.set(0,Math.PI/2,.02)
  // The red sheet takes a little of its own colour so the four characters read in the dim passage.
  const red=print.material as T.MeshLambertMaterial
  red.emissiveMap=red.map
  red.emissive.set('#3a3430')
  loosen(print, 19, .022)
  pasteSmear(print, (print.geometry as T.PlaneGeometry).parameters.width, (print.geometry as T.PlaneGeometry).parameters.height, 2)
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
  for (const warning of [true,false]) {
    const sheet=paper(warning)
    sheet.position.set(.764,warning?1.78:1.27,-7.243)
    sheet.rotation.z=warning?.038:-.09
    sheet.scale.setScalar(warning?.76:.89)
    if (!warning) dogEar(sheet, (sheet.geometry as T.PlaneGeometry).parameters.width, (sheet.geometry as T.PlaneGeometry).parameters.height, 5)
    if (warning) dogEar(sheet, (sheet.geometry as T.PlaneGeometry).parameters.width, (sheet.geometry as T.PlaneGeometry).parameters.height, 8)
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
