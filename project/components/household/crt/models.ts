import { vents } from './vents'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { markCondition, type Condition } from '../../../materials/condition'
import { casing, glass } from './wear'
import { backPanel, badge, bowed, feet, shell } from './case'

const black = '#222424', chrome = '#bfbeb3'

function picture(g: T.Group, y: number, width: number, z: number, hue: string, state: Condition) {
  const h = width * .75
  shell(g, [0, y, z - .012], [width + .022, h + .023, .024], .011, black)
  const geo = bowed(width, h, .023)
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
  vents(shell(g, [0, .164, -.024], [.332, .28, .22], .033, casing(red ? '#7c332a' : '#948678', state)))
  shell(g, [0, .164, .11], [.347, .283, .062], .024, casing(red ? '#b43828' : '#e0d5b6', state))
  picture(g, .19, .267, .157, '#63776e', state)
  for (const x of [-.101,.101]) box(g, [x,.328,0], [.018,.048,.024], chrome)
  shell(g, [0,.359,0], [.224,.018,.03], .007, black)
  for (let i=0;i<14;i++) box(g, [-.132 + .012*i,.056,.142], [.004,.025,.003], black)
  for (const x of [.065,.117]) {
    rod(g,[x,.056,.141],[x,.056,.15],.019,black,20)
    if (x < .1 && state === 'damaged') continue
    rod(g,[x,.056,.15],[x,.056,.166],.015,state === 'repaired' && x<.1 ? '#cb692e' : chrome,16)
    box(g,[x,.056,.167],[.003,.02,.002],black).rotation.z = x*10
  }
  if (state === 'repaired') box(g,[-.057,.36,0],[.064,.021,.032],'#b7a16b')
  feet(g, .11, .07)
  badge(g, red ? 'LOTUS' : 'KINGSWAY', [-.03, .056, .1425], .056)
  backPanel(g, .17, .25, .2, -.137)
  return g
}

// Low stereo cabinet with flanking speakers and a horizontal channel bank.
export function colourSet(state: Condition) {
  const g = new T.Group()
  g.name = 'Push-button colour CRT'
  box(g,[0,.013,0],[.42,.026,.28],black)
  vents(shell(g,[0,.193,-.037],[.486,.334,.312],.026,casing('#343a41',state)))
  shell(g,[0,.193,.132],[.52,.334,.041],.009,casing('#858783',state))
  picture(g,.215,.333,.169,'#52657b',state)
  for (const side of [-1,1]) {
    box(g,[side*.217,.215,.154],[.057,.271,.004],black)
    for(let i=0;i<9;i++) box(g,[side*.217+(i-4)*.006,.215,.157],[.002,.263,.002],'#585951')
  }
  box(g,[0,.054,.154],[.477,.036,.004],black)
  for(let i=0;i<12;i++) {
    if (i===3 && state==='damaged') continue
    shell(g,[-.204+i*.026,.054,.16],[.02,.016,.01],.003,i===0?'#ae3627':state==='repaired'&&i===3?'#ecc46a':chrome)
  }
  for(const x of [.154,.196]) rod(g,[x,.054,.156],[x,.054,.17],.012,chrome,16)
  feet(g,.17,.105)
  badge(g,'TAI PING',[0,.366,.1535],.07)
  backPanel(g,.195,.4,.27,-.196)
  if (state==='repaired') box(g,[.197,.36,.093],[.047,.002,.102],'#c8ac79')
  return g
}
