import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { fabric } from '../../../../components/household/line-wash/panel'
import { sceneImage } from '../../../../../engine/scene-image'
import { hold, paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/surfaces'
import { paintedAsphalt, paintedPaving } from '../../../../materials/street'
import { estateTile } from '../../north-block/farside'
import { tenement } from '../tung-tau-tsuen/shops/distance'
import { Blocks } from './surfaces'
import { shells, type WindowFittings } from './masonry'
import { closeRender, fittedMask } from './facade'
import { hangWindowWash } from './window-drying'
import { plants } from './greenery'
import { lanesides } from './yards'
import { yamen } from './compound'
import { roofLife } from './roof-life'
import { rooftops } from './rooftops'
import { meterFaces } from './meter-face'
import { services } from './services'
import { ground, taiChangPost } from './street'
import settings from './data/settings.json'

// Dark panes of each painted facade are holes, so the floors show behind them. tools/city/window_holes.py finds them.
const masks = import.meta.glob<string>('../../../../materials/facades/openings/*.png', { eager: true, query: '?url', import: 'default' })

function openWindows(kind: string, fitted: boolean) {
  const mask = new T.Texture()
  hold(sceneImage(masks['../../../../materials/facades/openings/tenement-'+kind+'.png']).then(image => {
    mask.image = fitted ? fittedMask(image) : image
    mask.needsUpdate = true
  }))
  return mask
}

// Upright bars with a rail at the top, middle and foot. One picture is half a metre wide and a metre high.
function barMap() {
  return canvasMap(64,128,c => {
    c.clearRect(0,0,64,128)
    c.fillStyle = '#fff'
    for (const x of [4,20,36,52]) c.fillRect(x,0,3,128)
    for (const y of [0,60,120]) c.fillRect(0,y,64,5)
  })
}

// A bunch of small leaves, or one palm frond, on a clear ground.
function leafMap(frond: boolean) {
  return canvasMap(128,128,c => {
    c.clearRect(0,0,128,128)
    let s = 11
    const roll = () => (s = (s*16807)%2147483647)/2147483647
    if (frond) {
      c.strokeStyle = '#d8d8c0'
      c.lineWidth = 3
      for (let y=8; y<124; y+=6) for (const side of [-1,1]) {
        c.beginPath()
        c.moveTo(64,y+4)
        c.lineTo(64+side*(16+44*Math.sin((y+10)/138*Math.PI)),y-10)
        c.stroke()
      }
      c.fillStyle = '#c4b98c'
      c.fillRect(62,0,4,128)
      return
    }
    for (let i=0; i<190; i++) {
      const turn = roll()*7, far = Math.sqrt(roll())*54, light = 150+Math.floor(roll()*105)
      c.fillStyle = `rgb(${light},${light},${light-20})`
      c.beginPath()
      c.ellipse(64+Math.cos(turn)*far,64+Math.sin(turn)*far,7,3,roll()*3,0,7)
      c.fill()
    }
  })
}

// Grey ribbed tin with rust at the laps.
function tinMap() {
  return canvasMap(256,256,c => {
    let s = 5
    const roll = () => (s = (s*16807)%2147483647)/2147483647
    c.fillStyle = '#a9aca8'
    c.fillRect(0,0,256,256)
    for (let i=0; i<46; i++) {
      const x = roll()*256, high = 20+roll()*150, y = roll() < .6 ? 0 : roll()*256
      const rust = c.createLinearGradient(0,y,0,y+high)
      rust.addColorStop(0,`rgba(${112+roll()*40},${62+roll()*20},36,${.25+roll()*.4})`)
      rust.addColorStop(1,'rgba(120,70,40,0)')
      c.fillStyle = rust
      c.fillRect(x,y,3+roll()*16,high)
    }
    for (let x=0; x<256; x+=16) {
      const rib = c.createLinearGradient(x,0,x+16,0)
      rib.addColorStop(0,'rgba(0,0,0,.34)')
      rib.addColorStop(.45,'rgba(255,255,255,.22)')
      rib.addColorStop(1,'rgba(0,0,0,.34)')
      c.fillStyle = rib
      c.fillRect(x,0,16,256)
    }
  })
}

function tuftMap() {
  return canvasMap(64,64,c => {
    c.clearRect(0,0,64,64)
    c.lineWidth = 1.3
    for (let i=0; i<26; i++) {
      const lean = (i*37%26)/13-1, light = 150+i*4
      c.strokeStyle = `rgb(${light},${light},${light-30})`
      c.beginPath()
      c.moveTo(32+lean*9,64)
      c.quadraticCurveTo(32+lean*14,34,32+lean*30,6+(i*17%44))
      c.stroke()
    }
  })
}

function finish(key: string) {
  if (key === 'meter-face') return meterFaces()
  if (key === 'linen') return fabric()
  if (key === 'tuft') return new T.MeshLambertMaterial({ map:tuftMap(), alphaTest:.4, vertexColors:true })
  if (key === 'leaves' || key === 'frond') return new T.MeshLambertMaterial({ map:leafMap(key === 'frond'), alphaTest:.45, vertexColors:true })
  if (key === 'bars') return new T.MeshLambertMaterial({ map:barMap(), alphaTest:.4, vertexColors:true, side:T.DoubleSide })
  if (key === 'thin') return new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide })
  if (key.startsWith('facade')) {
    const mat = tenement(Number(key.slice(-1)),8)
    mat.vertexColors = true
    mat.alphaMap = openWindows(key.slice(-1),key.startsWith('facade-fitted'))
    mat.alphaTest = .5
    mat.side = T.DoubleSide
    return tier === 'low' ? mat : closeRender(mat,paintedMap('stairplaster','color'))
  }
  if (key === 'asphalt' || key === 'paving') {
    const mat = key === 'asphalt' ? paintedAsphalt() : paintedPaving()
    mat.vertexColors = true
    return mat
  }
  const surface = key === 'wall' ? 'grimycream' : key === 'metal' ? 'iron'
    : key === 'ledge' ? 'stairplaster' : key === 'lane' || key === 'deck' ? 'lanefloor' : 'barecement'
  const map = key === 'estate' ? estateTile(411,'#c9b49c')
    : key === 'marks' ? null : key === 'sheet' ? tinMap() : paintedMap(surface,'color')
  // The backs of walls and roofs show through the open windows and doors.
  const side = key === 'wall' || key === 'roof' || key === 'deck' ? T.DoubleSide : T.FrontSide
  return new T.MeshLambertMaterial({ map, side, vertexColors:true, emissiveMap:map, emissive:map ? 0x251f1b : 0 })
}

export function city(extra?: WindowFittings) {
  const out = new Blocks()
  shells(out,undefined,tier !== 'low',extra)
  ground(out)
  yamen(out,tier !== 'low')
  plants(out,tier !== 'low')
  lanesides(out,tier !== 'low')
  services(out,tier !== 'low')
  rooftops(out,tier !== 'low')
  roofLife(out,tier !== 'low')
  const root = out.finish('Walled City survey',finish)
  hangWindowWash(root)
  // Which edition of the map this is. survey/city/objects.json lists every object with the revision that added it.
  root.userData.mapRevision = settings.map
  root.add(taiChangPost())
  root.updateMatrixWorld()
  root.traverse(part => { part.matrixAutoUpdate = false })
  return root
}
