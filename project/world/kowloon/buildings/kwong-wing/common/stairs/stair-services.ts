import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../../../../engine/objects'
import { bikePaint, bikeSteel } from '../../../../../../materials/shop-metal'
import { aged } from '../../../../../../materials/oxidation'
import { tag } from '../../../../../../../engine/tag'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { wallFinish } from '../../../../../../materials/wall-finish'
import { door, floorY, landingHood, lot, stair } from '../../plan'
import { stairLight } from './stair-light'
import { landingScreen } from './landing-screen'

// The original tube UVs follow the length of the pull. Shoes and rivets
// pick up rust, while a hand polishes the middle of the bent grip.
function gatePull() {
  const coat = (rough: boolean) => canvasMap(192, 48, c => {
    const r = random(123)
    const colours = rough
      ? ['#dddddd', '#bebebe', '#868686', '#727272', '#b8b8b8', '#d5d5d5']
      : ['#4a3424', '#685039', '#978572', '#c3bbaa', '#725943', '#523a28']
    const stops = [0, .14, .32, .63, .87, 1]
    // Polish varies around the tube. The bottom crook collects more oxide.
    for (let y = 0; y < 48; y++) {
      const around = 2 * Math.PI * y / 48
      const centre = 105 + 6 * Math.sin(around)
      const patch = 43 + 8 * Math.cos(around * 2) + 2 * r()
      const gradient = c.createLinearGradient(centre - patch, 0, centre + patch, 0)
      stops.forEach((stop, i) => gradient.addColorStop(stop, colours[i]))
      c.fillStyle = gradient
      c.fillRect(0, y, 192, 1)
    }
    for (let i = 0; i < 470; i++) {
      const x = r() * 192
      const patina = Math.abs(x - 108) > 13 + 24 * r()
      c.fillStyle = patina ? (rough ? '#ececec44' : '#301c0e81') : (rough ? '#40404042' : '#fcf1d93d')
      c.fillRect(x, r() * 48, 1 + 5 * r(), .35 + r())
    }
  })
  const roughnessMap = coat(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: coat(false), roughnessMap, metalness: .52 })
}

// The 32 mm shoes scour two lines down the bed of the guide. The narrow
// gutters beside them hold dirt, especially under the parked gate.
function gateTrack() {
  const surface = (rough: boolean) => canvasMap(64, 512, c => {
    const r = random(334)
    c.fillStyle = rough ? '#dbdbdb' : '#514438'
    c.fillRect(0, 0, 64, 512)
    // The centre of the opening gets foot traffic as well as slide wear.
    for (let i = 0; i < 280; i++) {
      c.fillStyle = rough ? '#8585853d' : '#b2a88d30'
      c.fillRect(7 + 32 * r(), 140 + 135 * (r() + r()), 3 + 14 * r(), 1 + 3 * r())
    }
    for (const x of [17, 43]) {
      for (let i = 0; i < 110; i++) {
        const y = 505 * r()
        c.globalAlpha = (.24 + .55 * r()) * (1 - Math.abs(286 - y) / 360)
        c.fillStyle = rough ? '#626262' : '#b8b1a1'
        c.fillRect(x + 3 * r(), y, .5 + 2 * r(), 6 + 50 * r())
      }
    }
    c.globalAlpha = 1
    for (let i = 0; i < 1150; i++) {
      const side = r() < .5 ? -1 : 1
      const y = 512 * r() ** 2
      const edge = Math.min(y, 512 - y)
      const offset = (edge < 120 * r() ? 2 : 14) + 12 * r()
      const dirt = r() < .75
      c.fillStyle = rough ? '#fcfcfcc0' : dirt ? '#2a2118cf' : '#ac805396'
      c.fillRect(32 + side * offset, y, 1 + 4 * r(), 1 + 3 * r())
    }
  })
  const roughnessMap = surface(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: surface(false), roughnessMap, metalness: .36 })
}

// P38 shows a gate bunched beside the stair. The paired rows and the bare
// middle follow the gate on p.123 of City of Darkness. Dimensions inferred.
export function entranceGate() {
  const g = new T.Group()
  const iron = bikePaint('#474d48'), oxide = aged('#493b2d'), polished = bikeSteel()
  const pull = gatePull(), wear = random(38)
  const x = lot.east + .085
  const left = door.from + .06, right = door.to - .06
  const first = left + .009, last = door.clearFrom - .01
  const bays = 6, pitch = (last - first) / bays
  const stile = (i: number) => first + i * pitch

  // Guide channels seat against the timber head and the concrete sill.
  const middle = (left + right) / 2, width = right - left
  box(g, [x, .003, middle], [.064, .006, width], gateTrack())
  box(g, [x, 2.134, middle], [.064, .012, width], iron)
  for (const side of [-1, 1]) {
    const lip = x + side * .029
    box(g, [lip, .011, middle], [.006, .01, width], polished)
    box(g, [lip, 2.115, middle], [.006, .026, width], iron)
  }
  for (let i = 0; i <= bays; i++) {
    const z = stile(i)
    const w = i === 0 ? .018 : i === bays ? .02 : .009
    box(g, [x, 1.06, z], [.048, 2.08, w], iron)
    // Narrow shoes slide inside the channel lips.
    box(g, [x, .013, z], [.032, .014, w], oxide)
    box(g, [x, 2.114, z], [.032, .028, w], iron)
  }
  // Fit the keeper to the jamb, leaving .684 m clear with the gate folded.
  box(g, [x, 1.067, right - .003], [.05, 2.122, .006], iron)

  // The straps pivot over each other in two planes. Adjacent diamonds
  // meet at a single pin on each stile, leaving the pull unobstructed.
  const rise = .375, angle = Math.atan2(pitch, rise)
  for (const base of [.078, 1.29]) {
    for (let i = 0; i <= bays; i++) {
      const z = stile(i)
      for (let j = 0; j <= 2; j++) {
        const y = base + j * rise
        const pin = wear() < (y < .5 ? .12 : .38) ? polished : oxide
        rod(g, [x - .034, y, z], [x + .034, y, z], .006, pin, 7)
      }
      if (i === bays) continue
      for (const y of [base + rise / 2, base + 1.5 * rise]) {
        const mid = z + pitch / 2
        for (const face of [-1, 1]) {
          for (const direction of [-1, 1]) {
            const at = x + face * (.027 + .0015 * direction)
            const strap = box(g, [at, y, mid], [.003, Math.hypot(pitch, rise), .008], iron)
            strap.rotation.x = direction * angle
          }
          rod(g, [x + face * .024, y, mid], [x + face * .033, y, mid], .0045, wear() < .24 ? polished : iron, 6)
        }
      }
    }
  }
  for (const face of [-1, 1]) {
    const a = x + face * .024, b = x + face * .074
    wire(g, [[a, .92, last], [b, .944, last], [b, 1.08, last], [a, 1.104, last]], .008, pull)
  }
  return g
}

// A closed enclosure. The photograph shows the panels and screen but
// does not show a floor plan or the use of the space behind the grille.
function screen(g:T.Group, x:number, z:number, base:number, h:number) {
  const face = new T.Group()
  face.position.set(x,base,z)
  face.rotation.y = Math.PI/2
  g.add(face)
  const green = wallFinish('folded',38,'#596751',.78), steel=aged('#54574a')
  const top = h-.34
  for(const side of [-1,1]){
    const height = side===1 ? top*.67 : top
    box(face,[side*.226,height/2,.029],[.45,height,.042],green)
    for(const y of [.025,top*.33,top*.66,top]) box(face,[side*.226,y,.056],[.448,.021,.022],steel)
  }
  for(const u of [-.457,0,.457]) box(face,[u,h/2,.057],[.027,h,.034],steel)
  for(const y of [h-.015,top+.012]) box(face,[0,y,.056],[.94,.03,.028],steel)
  const net = canvasMap(256,256,c=>{
    c.fillStyle='#473a2c'
    c.fillRect(0,0,256,256)
    c.fillStyle='#d9b383'
    for(let i=0;i<256;i+=8) for(let j=0;j<256;j+=8) c.fillRect(i+1,j+1,6,6)
  })
  const mesh = new T.MeshStandardMaterial({map:net,emissiveMap:net,emissive:'#ffe7aa',emissiveIntensity:.72})
  box(face,[0,top+.17,.026],[.89,.31,.02],mesh)
  box(face,[.226,top*.835,.026],[.423,top*.33,.02],mesh)
  tag(box(face,[.225,top*.505,.055],[.297,.19,.004],houseNotice()),'wing-stair-notice').rotation.z=.034
}

function houseNotice() {
  const paper=canvasMap(320,210,c=>{
    const r=random(38)
    c.fillStyle='#cab38c'
    c.fillRect(0,0,320,210)
    c.fillStyle='#574534'
    c.font='20px serif'
    // An inferred house notice, not a transcription.
    for(const [i,line] of ['\u901a\u544a','\u8acb\u4fdd\u6301\u6a13\u68af\u6e05\u6f54','\u52ff\u5806\u653e\u96dc\u7269','\u591a\u8b1d\u5408\u4f5c'].entries())
      c.fillText(line,32+r()*20,42+i*42)
    for(let i=0;i<2000;i++) c.fillRect(r()*320,r()*210,.65,.65)
  })
  return new T.MeshStandardMaterial({map:paper})
}

export function stairServices() {
  const g=new T.Group()
  const iron=aged('#49483d'), zinc=aged('#857d68'), pipe=aged('#aca389')
  const top=floorY(1)-.2
  // The room sits behind the existing stair cheek, clear of the street flight.
  screen(g,stair.foot,(stair.inner+stair.divide)/2,.035,2.12)
  const half = landingHood.floor
  const ceiling=floorY(2)-.2
  const pane = landingScreen(ceiling - half, houseNotice())
  pane.position.set(stair.end, half, landingHood.z)
  g.add(pane)
  // Follow the underside of the return flight, then turn across the half landing.
  const a=stair.landing, b=stair.turn
  for (let k=0;k<7;k++) {
    const z=stair.divide+.16+k*.049, radius=k===0?.031:k===1?.022:.011
    const y=half-.29-.014*(k%2)
    const mat=[zinc,iron,pipe][k%3]
    rod(g,[a,y+1.36,z],[b,y,z],radius,mat,9)
    rod(g,[b,y,z],[stair.end,y,z],radius,mat,9)
    for (const t of [.12,.52,.89]) {
      const x=a+(b-a)*t,h=y+1.36*(1-t)
      rod(g,[x,h,z],[x+.044,h-.0285,z],radius+.005,iron,8)
    }
  }
  for (const t of [.22,.74]) {
    const x=a+(b-a)*t,h=half-.34+1.36*(1-t)
    box(g,[x,h,stair.divide+.32],[.03,.024,.47],iron)
    for(const z of [stair.divide+.1,stair.divide+.54]) rod(g,[x,h,z],[x,h+.14,z],.009,zinc)
  }
  // The exposed fluorescent fitting and its junction box above the entry.
  {
    const x = -2.66, y = top, z = -7.6
    box(g,[x,y-.035,z],[.87,.07,.115],pipe)
    rod(g,[x-.39,y-.09,z],[x+.39,y-.09,z],.019,glow('#e1f6ec',2.35),12)
    for (const u of [-.4,.4]) box(g,[x+u,y-.075,z],[.03,.069,.064],zinc)
    box(g,[x-.59,y-.057,z],[.15,.114,.14],iron)
    wire(g,[[x-.59,y-.1,z],[x-.54,y-.16,z+.06],[x-.43,y-.075,z]],.008,iron)
  }
  const fitting = stairLight()
  fitting.position.set(-4.76, half - .18, -6.68)
  g.add(fitting)
  for(let i=0;i<5;i++) {
    const x=-2.01-i*.064
    rod(g,[x,top-.095,stair.inner+.05],[x,top-.095,lot.south],i===0?.029:.016,i%2?iron:zinc)
    for(const z of [-8.1,-7.02]) rod(g,[x,top-.095,z],[x,top,z],.01,iron,6)
  }
  return g
}
