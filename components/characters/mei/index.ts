import * as T from 'three'
import { satchel } from './satchel'
import { person, type Person } from '../people'
import { profile } from '../profile'
import { paint, wire, type XYZ } from '../../../engine/objects'

const hair = '#1d1817', red = '#9d3a32', blue = '#303d48'
function joint(parent: T.Object3D, ...pos: XYZ) {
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
function pigtails({ bones }: Person) {
  const ties = joint(bones.head, 0, bones.chin.position.y + .088, .012)
  ties.scale.set(.66, .69, .70)
  const tails: T.Group[] = []
  for (const s of [-1, 1]) {
    const tail = joint(ties, s * 0.114, -0.044, 0.084)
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
  return tails
}

// Feet at the origin, facing -Z. The hips carry the gait.
export function mei({ shirt = red, shorts = blue, schoolbag = true, pigtails: tied = true } = {}) {
  const self = person('mei', { top: shirt, bottom: shorts })
  const { model, bones } = self
  const { hips: body, torso, head } = bones
  const thigh = bones.kneeL.position.length(), shin = bones.ankleL.position.length()
  const stand = body.position.y + .004
  // Ankle height above the ground, plus the small drop from hips to leg joints.
  const sole = stand - thigh - shin - .002
  const tails = tied ? pigtails(self) : []
  let pack: T.Group | null = null
  if (schoolbag) {
    const back = joint(torso, 0, body.position.y - model.worldToLocal(torso.getWorldPosition(new T.Vector3())).y, .018)
    pack = satchel(back)
  }
  const limbs = [-1, 1].map(s => {
    const side = s < 0 ? 'L' : 'R'
    const arm = bones[`arm${side}`], hip = bones[`hip${side}`]
    arm.rotation.z = s * .12
    hip.rotation.order = 'ZXY'
    self.close(side, .32)
    return { s, arm, hip, elbow: bones[`elbow${side}`], knee: bones[`knee${side}`], ankle: bones[`ankle${side}`] }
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
    const rise=stand-(.031+.038*run)*weight + (.024-.042*run)*Math.cos(2*angle)*weight
    const reach=cycle*support*.5
    const planted=phase%.5
    // Limit pelvis height to the reach of the most extended planted leg.
    const doubleSupport=planted+.5<support
    const extension=(doubleSupport ? Math.max(reach-cycle*planted,cycle*(planted+.5)-reach) :
      planted<support ? reach-cycle*planted : reach)*weight
    const limit=sole+Math.sqrt((thigh+shin-.002)**2-extension**2-shift**2)
    const flightRise=planted>support ? .04*Math.sin(Math.PI*(planted-support)/(.5-support)) : 0
    const hips=Math.min(rise,limit+flightRise)
    body.position.set(shift,hips,0)
    torso.rotation.set(-.049-.027*weight-.22*run,.105*drive,.028*Math.cos(angle)*weight)
    head.rotation.y=.065*Math.sin(time*1.4)-torso.rotation.y*.75
    head.rotation.x=.086+.105*run+.018*Math.sin(2*angle)*weight
    torso.scale.setScalar(1+.004*Math.sin(2.1*time))
    if(pack){
      pack.rotation.z=-.038*drive-.021
      pack.position.y=-.004+(.006+.009*run)*Math.cos(2*angle-.7)*weight
      pack.position.z=.008*weight*Math.sin(2*angle)
    }
    self.update(time,dt)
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
      const lifted=sole*Math.cos(roll)+Math.max(-.13*Math.sin(roll),.064*Math.sin(roll))
      const height=hips-lifted-(.061+.136*run)*lift*weight
      const vertical=Math.hypot(height,shift)
      const length=T.MathUtils.clamp(Math.hypot(advance,vertical),.08,thigh+shin-.002)
      const bend=Math.acos(T.MathUtils.clamp((length**2-thigh**2-shin**2)/(2*thigh*shin),-1,1))
      hip.rotation.z=Math.atan2(-shift,height)
      hip.rotation.x=Math.atan2(advance,vertical)+Math.atan2(shin*Math.sin(bend),thigh+shin*Math.cos(bend))
      knee.rotation.x=-bend
      ankle.rotation.x=bend-hip.rotation.x+roll
      ankle.rotation.z=-hip.rotation.z
      ankle.rotation.y=-s*.085
      arm.rotation.x=(.34+.29*run)*s*drive-.15-.19*run
      elbow.rotation.x=.29+.81*run+.096*weight*(1+s*drive)
    }
  }
  return { model, animate, person: self }
}
