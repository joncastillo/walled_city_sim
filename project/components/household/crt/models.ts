import { speaker } from './speaker'
import { vents } from './vents'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { markCondition, type Condition } from '../../../materials/condition'
import { casing, glass } from './wear'
import { backPanel, badge, bowed, feet, shell, tubeSeal } from './case'

const black = '#222424', chrome = '#bfbeb3'

function picture(g: T.Group, y: number, width: number, z: number, hue: string, state: Condition, dust = 0) {
  const h = width * .75
  shell(g, [0, y, z - .012], [width + .022, h + .023, .024], .011, black)
  const geo = bowed(width, h, .023)
  const tube = new T.Mesh(geo, glass(hue, state, dust))
  tube.position.set(0, y, z + .0004)
  tubeSeal(tube, .015, .016, casing('#202120', state))
  g.add(tube)
  markCondition(g, state, state === 'broken' ? 'Shattered picture tube'
    : state === 'damaged' ? 'Chipped glass and missing control'
    : state === 'repaired' ? 'Replaced control and taped housing' : undefined)
}

// Keep the cap even on Low so that the pointer has a face to sit on.
let fluted: T.CylinderGeometry | undefined
function dialGeometry() {
  if (fluted) return fluted
  const geo = new T.CylinderGeometry(.015, .015, .0168, 48)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getZ(i)
    const scale = Math.cos(24 * Math.atan2(u, v)) > 0 ? 1 : .91
    pos.setXYZ(i, u * scale, pos.getY(i), v * scale)
  }
  geo.computeVertexNormals()
  return fluted = geo.rotateX(Math.PI / 2)
}

// A small moulded carry set with a single row of controls below the tube.
export function portable(red: boolean, state: Condition, dust = 0) {
  const g = new T.Group()
  g.name = 'Portable CRT'
  box(g, [0, .020, 0], [.28, .0076, .15], black)
  vents(shell(g, [0, .164, -.024], [.332, .28, .22], .033, casing(red ? '#7c332a' : '#948678', state)))
  shell(g, [0, .164, .11], [.347, .283, .062], .024, casing(red ? '#b43828' : '#e0d5b6', state))
  picture(g, .19, .267, .157, '#63776e', state, dust)
  for (const x of [-.101,.101]) box(g, [x,.328,0], [.018,.048,.024], chrome)
  shell(g, [0,.359,0], [.224,.018,.03], .007, black)
  speaker(g, 'portable', [-.102, .064, .141], state)
  for (const x of [.065, .117]) {
    const missing = x < .1 && state === 'damaged'
    rod(g, [x, .056, .1412], [x, .056, .148], .019, black, 24)
    if (missing) {
      rod(g, [x, .056, .1482], [x, .056, .156], .003, chrome, 8)
      continue
    }
    const colour = state === 'repaired' && x < .1 ? '#cb692e' : chrome
    const dial = new T.Mesh(dialGeometry(), casing(colour, state))
    dial.position.set(x, .056, .1566)
    g.add(dial)
    const angle = x < .1 ? -.61 : 1.21
    box(g, [x - .007 * Math.sin(angle), .056 + .007 * Math.cos(angle), .1657],
      [.002, .011, .001], black).rotation.z = angle
  }
  if (state === 'repaired') box(g,[-.057,.36,0],[.064,.021,.032],'#b7a16b')
  feet(g, .11, .055)
  badge(g, red ? 'LOTUS' : 'KINGSWAY', [-.015, .059, .1414], .056)
  backPanel(g, .17, .25, .2, -.137)
  return g
}

// Low stereo cabinet with flanking speakers and a horizontal channel bank.
export function colourSet(state: Condition) {
  const g = new T.Group()
  g.name = 'Push-button colour CRT'
  box(g, [0, .021, 0], [.42, .0096, .28], black)
  vents(shell(g,[0,.193,-.037],[.486,.334,.312],.026,casing('#343a41',state)))
  shell(g,[0,.193,.132],[.52,.334,.041],.009,casing('#858783',state))
  picture(g,.215,.333,.169,'#52657b',state)
  for (const side of [-1, 1]) speaker(g, 'stereo', [side * .217, .215, .1525], state)
  box(g,[0,.054,.154],[.477,.036,.004],black)
  for(let i=0;i<12;i++) {
    if (i===3 && state==='damaged') continue
    shell(g,[-.204+i*.026,.054,.16],[.02,.016,.01],.003,i===0?'#ae3627':state==='repaired'&&i===3?'#ecc46a':chrome)
  }
  for(const x of [.154,.196]) rod(g,[x,.054,.156],[x,.054,.17],.012,chrome,16)
  feet(g,.17,.105)
  badge(g,'TAI PING',[.117, .054, .1564], .04)
  backPanel(g,.195,.4,.27,-.196)
  if (state==='repaired') box(g,[.197,.36,.093],[.047,.002,.102],'#c8ac79')
  return g
}
