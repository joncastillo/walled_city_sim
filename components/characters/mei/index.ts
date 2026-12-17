import { satchel } from './satchel'
import { profile } from '../profile'
import * as T from 'three'
import { sneakers } from './sneakers'
import { paint, rod, wire, type XYZ } from '../../../engine/objects'

const skin = '#c68a67',
  hair = '#211b1b',
  red = '#9d3a32',
  blue = '#303d48'
function joint(parent: T.Group, ...pos: XYZ) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(...pos)
  return g
}
function oval(g: T.Group, pos: XYZ, size: XYZ, color: string) {
  const m = new T.Mesh(new T.SphereGeometry(1, 20, 16), paint(color))
  m.position.set(...pos)
  m.scale.set(...size)
  g.add(m)
  return m
}
function headOf(body: T.Group) {
  const head = joint(body, 0, 0.532, -.012)
  head.scale.set(.66, .69, .70)
  profile(head, skin, [
    [.142, .018, .01], [.07, .125, .121, -.017], [.008, .133, .137, -.012],
    [-.05, .12, .122, -.018], [-.112, .084, .082, -.046], [-.124, .065, .065, -.053], [-.144, .039, .033, -.072],
    [-.147, 0, 0, -.074],
  ])
  profile(head, hair, [
    [.201, 0, 0], [.193, .059, .061], [.161, .111, .12], [.105, .144, .147],
    [.05, .15, .155, .007], [-.005, .143, .132, .033], [-.065, .118, .079, .078],
    [-.108, .078, .048, .077], [-.118, 0, 0, .07],
  ], .022, 44)
  oval(head, [0, -0.03, 0.074], [0.14, 0.13, 0.097], hair)
  oval(head, [0, -0.028, -0.145], [0.016, 0.014, 0.012], skin)
  wire(
    head,
    [
      [-0.021, -0.067, -0.132],
      [0, -0.071, -0.133],
      [0.021, -0.067, -0.132],
    ],
    0.003,
    '#823f31',
  )
  const eyes = [],
    tails = []
  for (const s of [-1, 1]) {
    oval(head, [s * 0.13, -0.022, 0], [0.021, 0.034, 0.02], skin)
    eyes.push(oval(head, [s * 0.052, -0.006, -0.134], [0.018, 0.009, 0.006], hair))
    oval(head, [s * 0.052, 0.025, -0.135], [0.025, 0.004, 0.005], hair)
    wire(head,[[s*.033,-.004,-.141],[s*.054,.004,-.141],[s*.074,-.003,-.128]],.003,hair)
    for (let i = 0; i < 6; i++) {
      const strand = joint(head, s * (.01 + i * .018), .118, -.106 + i * .006)
      strand.rotation.z = .16 + s * .04 * i
      profile(strand, hair, [
        [.025, 0, 0], [0, .029, .028], [-.052, .027, .028, -.021],
        [-.079 - i * .002, .016, .018, -.032], [-.091 - i * .002, 0, 0, -.041],
      ], .02, 9)
    }
    const tail = joint(head, s * 0.114, -0.044, 0.084)
    oval(tail, [0, 0, 0], [0.036, 0.032, 0.034], red)
    tail.rotation.z = s * .23
    profile(tail, hair, [
      [0, .019, .019], [-.045, .033, .034, .01], [-.137, .041, .039, .044],
      [-.198, .028, .024, .027], [-.239, .006, .009, .006], [-.25, 0, 0, 0],
    ], .11)
    for (let k = 0; k < 3; k++) {
      wire(tail, [[0, 0, 0], [s * .028, -.085, .046 + k * .007], [s * .022, -.161, .064 - k * .01],
      [s * .03, -.227 + k * .017, .017]], .0025, '#392921')
    }
    tails.push(tail)
  }
  return { head, eyes, tails }
}
// Local forward is -Z. Pivots are in metres relative to the hips.
export function mei({ shirt = red, shorts = blue, schoolbag = true, pigtails = true } = {}) {
  const model = new T.Group(),
    body = joint(model, 0, 0.642, 0),
    torso = joint(body, 0, 0, 0)
  const { head, eyes, tails } = headOf(torso)
  rod(torso, [0, 0.35, 0], [0, 0.49, 0], 0.045, skin)
  profile(torso, shirt, [
    [.394, .052, .054], [.374, .116, .066], [.347, .143, .077], [.267, .132, .084],
    [.177, .118, .084], [.136, .125, .083], [.121, .119, .082], [.107, .132, .094],
    [.043, .148, .105], [.036, .148, .105], [.033, .119, .086],
  ], .05)
  profile(torso, '#73392d', [[.398, .05, .05], [.4, .059, .058], [.389, .075, .061]], .01)
  profile(body,shorts,[[.055,.117,.08],[.009,.135,.091],[-.048,.124,.084],[-.078,0,0]])
  const pack=schoolbag ? satchel(torso) : null
  if (!pigtails) tails.forEach(t => t.visible = false)
  const limbs = [-1, 1].map((s) => {
    const arm = joint(torso, s * .137, .338, 0)
    arm.rotation.z = s * .134
    profile(arm, shirt, [
      [.031, 0, 0], [.015, .042, .054], [-.028, .056, .063], [-.079, .051, .055], [-.086, .054, .056],
      [-.105, .055, .054], [-.11, .034, .037],
    ], .054)
    rod(arm, [0, -.095, 0], [0, -.201, 0], .034, skin)
    const elbow = joint(arm, 0, -.196, 0)
    profile(elbow, skin, [[.028, .018, .018], [0, .033, .034], [-.043, .034, .034],
    [-.155, .022, .024], [-.18, .022, .023]])
    oval(elbow, [0, -.202, -.008], [.024, .047, .033], skin)
    oval(elbow, [-s * .014, -.196, -.034], [.012, .028, .013], skin)
    const hip = joint(body, s * .067, 0, 0)
    hip.rotation.order='ZXY'
    profile(hip, shorts, [[.048, .061, .068], [0, .069, .089], [-.066, .067, .082],
    [-.149, .062, .072], [-.162, .064, .074], [-.167, .048, .052]], .04)
    profile(hip, skin, [[-.134, .054, .054], [-.196, .051, .054], [-.277, .042, .047], [-.284, .04, .043]])
    const knee = joint(hip, 0, -.284, 0)
    oval(knee, [0, 0, 0], [.044, .047, .046], skin)
    profile(knee, skin, [[.037, .034, .039], [0, .044, .048], [-.043, .04, .042],
    [-.099, .042, .047, .01], [-.214, .03, .03]])
    profile(knee, '#d5cbad', [[-.178, .034, .037], [-.182, .039, .04], [-.195, .038, .038],
    [-.218, .033, .033], [-.293, .03, .033]], .028)
    const ankle = joint(knee, 0, -.296, 0)
    sneakers(ankle)
    return { s, arm, elbow, hip, knee, ankle }
  })
  let phase = 0,
    run = 0,
    weight = 0
  function animate(time: number, dt: number, speed: number) {
    weight = T.MathUtils.damp(weight, Math.min(1, speed), 14, dt)
    run = T.MathUtils.damp(run, T.MathUtils.smoothstep(speed, 1.85, 3.3), 10, dt)
    const cycle=.95+.88*run
    phase=(phase+speed*dt/cycle)%1
    const support=.54-.23*run
    const angle=(phase-support*.5)*Math.PI*2
    const drive=Math.sin(angle)*weight
    const shift=.019*Math.cos(angle)*weight
    const rise=.642-(.031+.038*run)*weight + (.024-.042*run)*Math.cos(2*angle)*weight
    const reach=cycle*support*.5
    const planted=phase%.5
    // Limit pelvis height to the reach of the most extended planted leg.
    const doubleSupport=planted+.5<support
    const extension=(doubleSupport ? Math.max(reach-cycle*planted,cycle*(planted+.5)-reach) :
      planted<support ? reach-cycle*planted : reach)*weight
    const limit=.0645+Math.sqrt(.578**2-extension**2-shift**2)
    const flightRise=planted>support ? .04*Math.sin(Math.PI*(planted-support)/(.5-support)) : 0
    const hips=Math.min(rise,limit+flightRise)
    body.position.set(shift,hips,0)
    torso.rotation.set(-.049-.027*weight-.22*run,.105*drive,.028*Math.cos(angle)*weight)
    head.rotation.y=.065*Math.sin(time*1.4)-torso.rotation.y*.75
    head.rotation.x=.086+.105*run+.018*Math.sin(2*angle)*weight
    torso.position.y=.003*Math.sin(3.2*time)
    if(pack){
      pack.rotation.z=-.038*drive-.021
      pack.position.y=-.004+(.006+.009*run)*Math.cos(2*angle-.7)*weight
      pack.position.z=.008*weight*Math.sin(2*angle)
    }
    eyes.forEach(e=>e.scale.y=time%3.6<.106 ? .001 : .009)
    tails.forEach((tail,i)=>{
      tail.rotation.x=.135+.16*Math.cos(angle*2-.32)*weight
      tail.rotation.z=(i ? .24 : -.24)+.102*drive
    })
    for(const {s,arm,elbow,hip,knee,ankle} of limbs){
      // Hold the shoe against the ground for the distance travelled in stance.
      const t=(phase+(s<0 ? .5 : 0))%1
      const flight=Math.max(0,(t-support)/(1-support))
      const advance=(t<support ? reach-cycle*t : -reach*Math.cos(Math.PI*flight))*weight
      const lift=Math.sin(Math.PI*flight)
      const roll=-.51*lift*(1-flight*1.4)*weight
      const sole=.0645*Math.cos(roll)+Math.max(-.13*Math.sin(roll),.064*Math.sin(roll))
      const height=hips-sole-(.061+.136*run)*lift*weight
      const vertical=Math.hypot(height,shift)
      const length=T.MathUtils.clamp(Math.hypot(advance,vertical),.08,.58)
      const bend=Math.acos(T.MathUtils.clamp((length**2-.284**2-.296**2)/(2*.284*.296),-1,1))
      hip.rotation.z=Math.atan2(-shift,height)
      hip.rotation.x=Math.atan2(advance,vertical)+Math.atan2(.296*Math.sin(bend),.284+.296*Math.cos(bend))
      knee.rotation.x=-bend
      ankle.rotation.x=bend-hip.rotation.x+roll
      ankle.rotation.z=-hip.rotation.z
      ankle.rotation.y=-s*.085
      arm.rotation.x=(.34+.29*run)*s*drive-.15-.19*run
      elbow.rotation.x=.29+.81*run+.096*weight*(1+s*drive)
    }
  }
  return { model, animate }
}
