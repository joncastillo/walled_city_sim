// All layers are expressed in pixels of the resident drawing. Only the moving
// point and the playable paths need the inverse of the scene registration.
import chart from '../../world/kowloon/ground/city/data/chart.json'
import surroundings from './surroundings.json'
import paths from '../../world/kowloon/ground/city/data/paths.json'
import { planPixel } from '../../world/kowloon/survey/map'
import { courtLines } from './court-lines'

export const { north, scale } = chart
export type XY = [number, number]
type Ink = CanvasRenderingContext2D

const strokes = (lines: number[][], loop = false) => {
  const path = new Path2D()
  for (const line of lines) {
    path.moveTo(line[0], line[1])
    for (let i=2; i<line.length; i+=2) path.lineTo(line[i],line[i+1])
    if (loop) path.closePath()
  }
  return path
}

function arrows(marks: number[][], length: number) {
  const path = new Path2D()
  for (const [x,y,u,v] of marks) {
    const f = length / (Math.hypot(u-x,v-y) || 1)
    const dx = (u-x)*f, dy = (v-y)*f
    path.moveTo(u,v)
    path.lineTo(u-dx-dy*.47,v-dy+dx*.47)
    path.lineTo(u-dx+dy*.47,v-dy-dx*.47)
    path.closePath()
  }
  return path
}

function dots(points: number[][], r: number) {
  const path = new Path2D()
  for (const [x,y] of points) {
    path.moveTo(x+r,y)
    path.arc(x,y,r,0,Math.PI*2)
  }
  return path
}

function line(at: number[]) {
  const pts: number[] = []
  for (let i=0; i<at.length; i+=2) pts.push(...planPixel(at[i],at[i+1]))
  return pts
}

const uncertainLots = new Set(chart.partial)
const lots = Object.entries(chart.lots)
const blocks = strokes(lots.map(([,a])=>a),true)
const missing = strokes(lots.filter(([k])=>uncertainLots.has(k)).map(([,a])=>a),true)
const estate = strokes([chart.lots['mei-tung-house'],chart.lots['mei-po-house']],true)
const roads = strokes(Object.entries(chart.edges).filter(([k])=>!k.endsWith('-centre')).map(([,a])=>a))
const solid = strokes([chart.fitted,...paths.filter(p=>!chart.inferred.includes(p.id)).map(p=>line(p.at))])
const fitted = strokes(paths.filter(p=>chart.inferred.includes(p.id)).map(p=>line(p.at)))
const covers = strokes(chart.covers,true)
const brown = strokes(chart.approaches)
const uncertain = strokes(chart.uncertain)
const doors = arrows(chart.entries,3.95)
const stairs = dots(chart.stairs,1.95)
const exits = arrows(chart.exits,8.6)
const leads = strokes(chart.exits)
const tap = dots([chart.tap],2.25)
const lines = new Set(['road','track','flight','terrace','ride','flyover','rim'])
const context = surroundings.map(r=>({...r,shape:r.path.length ? strokes([r.path],!lines.has(r.kind)) : dots([r.at],2)}))
const courts = courtLines(context.find(r=>r.name==='Basketball courts')!.path)
const surroundingRoads = strokes(context.filter(r=>r.kind==='road').map(r=>r.path))
const heights = context.filter(r=>r.kind==='height').sort((a,b)=>parseFloat(a.name)-parseFloat(b.name))
const extremes = [heights[0],heights[heights.length-1]]
const street = (key:keyof typeof chart.names, x:number, y:number, angle:number,
  threshold=0, compact?:string) => ({name:chart.names[key],x,y,angle,threshold,compact})

const drawings = [
  { name:'Mei Tung Estate', x:151, y:62, angle:-.13, threshold:0, compact:'Mei Tung' },
  { name:'Mei Po House', x:-261, y:-6, angle:-.85, threshold:.45, compact:'Mei Po' },
  street('tung-tau-tsuen',204,155,-.13,.34,'Tung Tau Tsuen Rd'),
  street('lung-chun',509,625,-.25,0,'Lung Chun Rd'),
  street('kwong-ming',676,237,1.17,.31,'Kwong Ming St'),
  street('tai-chang',265,390,1.53,.31,'Tai Chang St'),
  street('yamen',496,385,0,0,'Yamen'),
  street('lo-yan',560,403,1.47,.87),
  street('sai-shing',81,403,1.27,.45,'Sai Shing Rd'),
  street('lung-shing',790,294,1.13,.66),
  street('tung-tsing',782,49,1.02,.48,'Tung Tsing Rd'),
  street('lung-chun-back',451,472,-.11,.87),
  street('sz-kung',213,547,-.1,1.21),
]

// Only print numbers checked against the address register. Most internal
// lot IDs describe an outline and are unsuitable as a street address.
const places:[string,number,number,number][] = [
  ['Yi Hok Building',401,374,-1.49],['Youth Centre',462,268,-.13],
  ['26',302,197,-.2],['12',307,503,-.03],['10',299,524,-.03],['8',312,563,-.08],
  ["Mei's",725,427,-.2],['Kwong Wing',714,388,1.24],
]

// Scale is CSS pixels per source pixel. At city scale keep small marks fine.
// A solid path is an existing walk. A dashed line can never prove an open door.
export function ink(c: Ink, zoom: number, small: boolean) {
  function stroke(p: Path2D, colour: string, width: number, dash: number[] = []) {
    c.lineWidth = width
    c.setLineDash(dash)
    c.strokeStyle = colour
    c.stroke(p)
  }
  function fill(p: Path2D, colour: string) {
    c.fillStyle = colour
    c.fill(p)
  }
  c.save()
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = small ? '#293d3c' : '#f1e9d4'
  c.fillRect(-10000,-10000,20000,20000)
  if (!small) for (const {kind,shape} of context) {
    if (kind==='label' || kind==='mark' || kind==='height' || kind==='road') continue
    if (kind==='hill') {
      fill(shape,'#d3dcbd')
      stroke(shape,'#718267',1.2,[4,2])
      continue
    }
    if (kind==='pad') {
      fill(shape,'#ece2c8')
      stroke(shape,'#ada789',1.4)
      continue
    }
    if (kind==='rim') {
      stroke(shape,'#9b9071',2.4)
      continue
    }
    if (kind==='ride' || kind==='flyover') {
      if (kind==='flyover') stroke(shape,'#72806b',13)
      stroke(shape,'#f8f1dc',kind==='flyover'?10:9)
      stroke(shape,'#958767',1.2,kind==='flyover'?[]:[3,4])
      continue
    }
    if (kind==='terrace') {
      stroke(shape,'#a1ab8d',1.1)
      continue
    }
    if (kind==='track' || kind==='flight') {
      stroke(shape,'#f9f5e9',kind==='track'?7:5)
      stroke(shape,'#827961',kind==='track'?1.2:4,kind==='track'?[]:[.5,3])
      continue
    }
    if (kind==='park') {
      fill(shape,'#dce2c7')
      continue
    }
    if (kind==='parcel') {
      stroke(shape,'#927a54',1.3,[4,3])
      continue
    }
    fill(shape,kind==='court' || kind==='field'?'#c9d9bd':'#d8cfb9')
    stroke(shape,'#77816d',1.2,[4,2])
  }
  if (!small) {
    stroke(surroundingRoads,'#d2c9b3',17)
    stroke(surroundingRoads,'#faf5e6',14)
    if (zoom>=.35) stroke(courts,'#fffff1',Math.max(.65,.7/zoom))
    c.fillStyle = '#808a701b'
    for (let i=-400; i<950; i+=50) c.fillRect(i,-200,.55,1000)
    for (let j=-150; j<800; j+=50) c.fillRect(-400,j,1350,.55)
  }
  stroke(roads,small?'#9da494':'#7e826e',.9)
  fill(blocks,small?'#667774':'#d0d5bf')
  fill(estate,small?'#869795':'#bbcbbc')
  stroke(blocks,small?'#132928':'#3e5043',.82)
  stroke(missing,small?'#ccb3a4':'#956d46',1.04,[1.7,1.8])
  fill(covers,small?'#466860':'#8caf9d')
  stroke(covers,small?'#9cae95':'#406f64',.78,[2,1.5])
  const routeWidth = small ? 3.0 : 2.45
  stroke(solid,small?'#ffde95':'#ba7c25',routeWidth)
  stroke(fitted,small?'#ffde95':'#ba7c25',routeWidth*.86,[4,3])
  if (!small || zoom>.78) {
    stroke(brown,small?'#4a2b1a':'#673618',1.02,[2.8,1.4])
    stroke(uncertain,small?'#facbd0':'#874171',1.16,[.56,2.5])
    fill(stairs,'#131b16')
  }
  stroke(leads,small?'#91d9ff':'#3869a0',1.38)
  fill(exits,small?'#91d9ff':'#3869a0')
  if (!small || zoom>.78) {
    stroke(doors,small?'#472e2c':'#f1e9d4',.6)
    fill(doors,small?'#ff8473':'#b62f25')
  }
  stroke(tap,'#f8f6e8',1.65)
  fill(tap,'#1288a5')
  if (!small) for (const row of context) if (row.kind==='mark') {
    const tone=row.name==='Well'?'#176986':'#913f30'
    if (row.path.length) {
      fill(row.shape,'#c8876777')
      stroke(row.shape,tone,1.1)
    } else {
      stroke(row.shape,'#fff5e4',1.1)
      fill(row.shape,tone)
    }
  }
  c.restore()
}

// Labels stay upright on the large sheet. Omit them from the rotating dial.
export function labels(c: Ink, zoom: number, dx:number, dy:number, width:number, height:number, selected?:number[]) {
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  const size = zoom < .63 ? 10.5 : zoom < 1.5 ? 12 : 13
  const taken:number[][]=[]
  if (selected) taken.push([selected[0]*zoom,selected[1]*zoom,15,15])
  // Use screen-space lettering. Very small backing fonts lose precision
  // at the largest zoom. Hide the minor labels until there is space.
  const draw = (name:string,x:number,y:number,angle:number,px:number,skip=false) => {
    c.font = '600 '+px+'px system-ui'
    const length=c.measureText(name).width, u=Math.abs(Math.cos(angle)), v=Math.abs(Math.sin(angle))
    const w=(u*length+v*px+7)/2, h=(v*length+u*px+5)/2
    const a=x*zoom, b=y*zoom
    if (a+dx<w || a+dx>width-w || b+dy<h || b+dy>height-h) return false
    if (skip && taken.some(([cx,cy,rx,ry])=>Math.abs(cx-a)<rx+w && Math.abs(cy-b)<ry+h)) return false
    taken.push([a,b,w,h])
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(1/zoom,1/zoom)
    c.lineWidth = px*.34
    c.strokeText(name,0,0)
    c.fillText(name,0,0)
    c.restore()
    return true
  }
  c.fillStyle = '#204638'
  c.strokeStyle = '#f5eedbf2'
  for (const p of drawings) {
    if (zoom < p.threshold || zoom < .26 && p.compact!=='Yamen') continue
    draw(zoom < .73 && p.compact || p.name,p.x,p.y,p.angle,size)
  }
  if (zoom>=1.6) {
    c.fillStyle='#3e4f43'
    for (const [name,x,y,angle] of places) if (zoom>=2.4 || name!=='Kwong Wing') draw(name,x,y,angle,11)
  }
  c.fillStyle = '#204638'
  let park=false
  for (const {kind,name,at:[x,y],path,id} of context) {
    if (!name) continue
    if (kind==='height') continue
    const minor = kind==='mark' && !path.length
    const threshold = minor ? 1.7 : kind==='mark' ? .8 : kind==='building' ? .72 :
      kind==='hill' || kind==='field' || name==='Carpenter Road Park' ? .12 : name.length>21 ? .6 : .28
    const focused = selected && x===selected[0] && y===selected[1]
    if (!focused && (zoom<threshold || (park && name==='Carpenter Road Park' && zoom<.55))) continue
    const sign = id==='tai-shrine' ? -1 : 1
    const gap = focused ? 28 : minor ? 19 : kind==='mark' ? 22 : 0
    const done = draw(name,x,y+sign*gap/zoom,0,size,true)
    if (done && name==='Carpenter Road Park') park=true
    if (!done && gap) draw(name,x,y-sign*gap/zoom,0,size,true)
  }
  if (zoom>=.24) {
    c.fillStyle='#5b6447'
    for (const {name,at:[x,y]} of zoom>=.44 ? heights : extremes) draw('+ '+name,x,y,0,10,true)
  }
  c.restore()
}

export function pointer(c: Ink, x: number, y: number, angle: number, size: number) {
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.fillStyle = '#e9793057'
  c.beginPath()
  c.moveTo(0,0)
  c.arc(0,0,size*2.5,-2.08,-1.06)
  c.closePath()
  c.fill()
  c.scale(size,size)
  c.lineJoin = 'round'
  c.lineWidth = .48
  c.strokeStyle = '#132724'
  c.fillStyle = '#fff5da'
  c.beginPath()
  c.moveTo(0,-1.1)
  c.lineTo(.74,.81)
  c.lineTo(0,.51)
  c.lineTo(-.74,.81)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}
