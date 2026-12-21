import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, type XYZ } from '../../../engine/objects'
import { markCondition, type Condition } from '../../../materials/condition'
import { casing, glass } from './wear'

const black = '#222424', chrome = '#bfbeb3'

function mould(g: T.Group, at: XYZ, size: XYZ, r: number, finish: string | T.Material) {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 2, r), typeof finish === 'string' ? paint(finish) : finish)
  m.position.set(...at)
  g.add(m)
}

function picture(g: T.Group, y: number, width: number, z: number, hue: string, state: Condition) {
  const h = width * .75
  mould(g, [0, y, z - .012], [width + .022, h + .023, .024], .011, black)
  const geo = new T.PlaneGeometry(width, h, 20, 14)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2 / width, v = p.getY(i) * 2 / h
    const k = Math.max(Math.abs(u), Math.abs(v)) / (Math.pow(u**8 + v**8, 1/8) || 1)
    p.setXYZ(i, u * width * k / 2, v * h * k / 2, .023 * (1-u*u) * (1-v*v))
  }
  geo.computeVertexNormals()
  const tube = new T.Mesh(geo, glass(hue, state))
  tube.position.set(0, y, z + .0004)
  g.add(tube)
  markCondition(g, state, state === 'broken' ? 'Shattered picture tube'
    : state === 'damaged' ? 'Chipped glass and missing control'
    : state === 'repaired' ? 'Replaced control and taped housing' : undefined)
}

// A small moulded carry set with a single row of controls below the tube.
export function portable(red: boolean, state: Condition) {
  const g = new T.Group()
  g.name = 'Portable CRT'
  box(g, [0, .012, 0], [.28, .024, .2], black)
  mould(g, [0, .164, -.024], [.332, .28, .22], .033, casing(red ? '#7c332a' : '#948678', state))
  mould(g, [0, .164, .11], [.347, .283, .062], .024, casing(red ? '#b43828' : '#e0d5b6', state))
  picture(g, .19, .267, .157, '#63776e', state)
  for (const x of [-.101,.101]) box(g, [x,.328,0], [.018,.048,.024], chrome)
  mould(g, [0,.359,0], [.224,.018,.03], .007, black)
  for (let i=0;i<14;i++) box(g, [-.132 + .012*i,.056,.142], [.004,.025,.003], black)
  for (const x of [.065,.117]) {
    rod(g,[x,.056,.141],[x,.056,.15],.019,black,20)
    if (x < .1 && state === 'damaged') continue
    rod(g,[x,.056,.15],[x,.056,.166],.015,state === 'repaired' && x<.1 ? '#cb692e' : chrome,16)
    box(g,[x,.056,.167],[.003,.02,.002],black).rotation.z = x*10
  }
  if (state === 'repaired') box(g,[-.057,.36,0],[.064,.021,.032],'#b7a16b')
  return g
}

// Low stereo cabinet with flanking speakers and a horizontal channel bank.
export function colourSet(state: Condition) {
  const g = new T.Group()
  g.name = 'Push-button colour CRT'
  box(g,[0,.013,0],[.42,.026,.28],black)
  mould(g,[0,.193,-.037],[.486,.334,.312],.026,casing('#343a41',state))
  mould(g,[0,.193,.132],[.52,.334,.041],.009,casing('#858783',state))
  picture(g,.215,.333,.169,'#52657b',state)
  for (const side of [-1,1]) {
    box(g,[side*.217,.215,.154],[.057,.271,.004],black)
    for(let i=0;i<9;i++) box(g,[side*.217+(i-4)*.006,.215,.157],[.002,.263,.002],'#585951')
  }
  box(g,[0,.054,.154],[.477,.036,.004],black)
  for(let i=0;i<12;i++) {
    if (i===3 && state==='damaged') continue
    box(g,[-.204+i*.026,.054,.16],[.02,.016,.01],i===0?'#ae3627':state==='repaired'&&i===3?'#ecc46a':chrome)
  }
  for(const x of [.154,.196]) rod(g,[x,.054,.156],[x,.054,.17],.012,chrome,16)
  if (state==='repaired') box(g,[.197,.36,.093],[.047,.002,.102],'#c8ac79')
  return g
}
