// What passes between the salon barber and the customer: who speaks, where each looks and how the customer takes
// the work. It is a script against the beats of salon-day.ts, worked out from the loop time alone, so any moment
// can be replayed. Metres and radians.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { customer } from '../../../../components/characters/worker/customer'
import { ease } from '../../../../components/characters/people/pose'

// Eyes meet in the wall mirror (mirror), directly (face), or rest elsewhere. null leaves the barber to his work.
type His = 'mirror' | 'face' | null
type Hers = 'mirror' | 'face' | 'self' | 'read' | 'down' | 'shut' | 'up'
type Cue = [from: number, him: His, her: Hers]
type Mood = 'plain' | 'smile' | 'ask' | 'gasp' | 'laugh'
type Line = [from: number, to: number, who: 'him' | 'her', mood?: Mood]

const script: Record<string, { looks: Cue[], lines?: Line[] }> = {
  'set curlers': {
    looks: [[0, null, 'mirror'], [2.6, null, 'self'], [3.9, 'mirror', 'mirror'], [6.4, null, 'up'], [8.2, 'mirror', 'mirror'], [10.6, null, 'self']],
    lines: [[.6, 2.4, 'her', 'smile'], [4, 6.2, 'him'], [8.4, 10.2, 'her', 'ask']],
  },
  'comb': {
    looks: [[0, null, 'mirror'], [1.2, 'mirror', 'mirror'], [3.2, null, 'self'], [4.3, 'mirror', 'mirror']],
    lines: [[1.2, 3, 'him', 'smile'], [4.4, 6.6, 'her']],
  },
  'gossip with his customer': {
    looks: [[0, 'mirror', 'mirror'], [3, 'mirror', 'face'], [4.7, null, 'face'], [8.6, 'mirror', 'mirror']],
    lines: [[.3, 3, 'her', 'gasp'], [3.3, 5.6, 'him', 'ask'], [5.8, 7.4, 'her', 'laugh'], [7.6, 9.3, 'her', 'smile']],
  },
  'admire his work in the mirror': {
    looks: [[0, null, 'self'], [3, 'mirror', 'mirror']],
    lines: [[.6, 2.6, 'him', 'smile'], [2.8, 4, 'her', 'laugh'], [4.2, 5.3, 'her', 'ask']],
  },
  'take the scissors': { looks: [[0, null, 'mirror'], [1.6, null, 'self']], lines: [[.3, 2.2, 'him']] },
  'walk home to behind': { looks: [[0, null, 'self'], [1.4, null, 'down']] },
  'trim the nape': {
    looks: [[0, null, 'down'], [5.6, 'mirror', 'mirror'], [8.2, null, 'down']],
    lines: [[2.4, 4.4, 'him'], [6, 7.8, 'her', 'smile'], [8.4, 9.8, 'him', 'smile']],
  },
  'walk behind to home': { looks: [[0, 'mirror', 'self']], lines: [[.6, 2.4, 'him', 'ask']] },
  'put the scissors back': { looks: [[0, null, 'mirror']], lines: [[.4, 1.8, 'her', 'smile']] },
  'walk home to counter': { looks: [[0, null, 'self'], [1, null, 'read']] },
  'comb down, lotion up': { looks: [[0, null, 'read']], lines: [[1.6, 3.6, 'her', 'ask']] },
  'walk counter to home': { looks: [[0, null, 'read'], [1.6, 'mirror', 'mirror']], lines: [[.8, 2.8, 'him']] },
  'mist the rollers': {
    looks: [[0, 'face', 'mirror'], [.9, null, 'shut'], [3.36, null, 'mirror'], [6, 'mirror', 'shut'], [8.2, 'mirror', 'mirror']],
    lines: [[.2, 1.3, 'him', 'ask']],
  },
  'lotion back, a sip of tea, comb up': {
    looks: [[0, null, 'read'], [2.6, null, 'self'], [4.4, null, 'mirror'], [6.4, 'mirror', 'mirror'], [7.8, null, 'read']],
    lines: [[4.6, 6.2, 'her', 'gasp'], [6.3, 7.6, 'him', 'smile']],
  },
  'take payment': {
    looks: [[0, 'face', 'down'], [2.1, 'face', 'face'], [5.4, null, 'face'], [7, 'mirror', 'mirror']],
    lines: [[.2, 2.2, 'her', 'ask'], [2.4, 3.6, 'him', 'smile'], [6.6, 8.2, 'him', 'smile'], [8.3, 9.3, 'her', 'smile']],
  },
  'fan himself and rest': {
    looks: [[0, null, 'mirror'], [1.6, 'mirror', 'mirror'], [4.4, null, 'self'], [5.6, 'mirror', 'mirror']],
    lines: [[1.8, 3.8, 'him'], [5.8, 6.8, 'her', 'smile']],
  },
  'pocket the comb': { looks: [[0, null, 'mirror']], lines: [[.2, 1.8, 'him']] },
  'walk home to broom': { looks: [[0, null, 'face'], [1.6, null, 'read']], lines: [[.4, 1.8, 'her']] },
  'take the broom': { looks: [[0, null, 'read'], [1.8, null, 'mirror'], [3, null, 'read']] },
  'walk broom to sweep': { looks: [[0, null, 'read'], [.9, null, 'face'], [2.6, null, 'read']], lines: [[1, 3, 'her', 'smile']] },
  'sweep': {
    looks: [[0, null, 'read'], [2.2, null, 'face'], [3.9, null, 'read'], [6.4, 'face', 'read'], [7, 'face', 'face'], [9, null, 'read']],
    lines: [[3.8, 6, 'her', 'gasp'], [6.6, 8.6, 'him', 'ask']],
  },
  'walk sweep to broom': { looks: [[0, null, 'read']] },
  'stand the broom up': { looks: [[0, null, 'read']] },
  'walk broom to home': { looks: [[0, null, 'read'], [2.4, 'mirror', 'mirror']], lines: [[2.8, 4.6, 'her', 'ask']] },
  'take the comb out': { looks: [[0, 'mirror', 'mirror']], lines: [[.3, 2, 'him', 'smile']] },
}

const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const shapes = ['aa', 'o', 'e', 'i', 'aa', 'pp', 'e', 'ff', 'dd', 'e', 'i', 'nn']
// Rises over rise seconds after from and is gone again by to.
const span = (t: number, from: number, to: number, rise = .3) => ease((t - from) / rise) * ease((to - t) / rise)

// Mouth shapes for someone talking without a recording: syllables in short phrases.
function mouth(clock: number, seed: number) {
  const beat = clock * 4.4 + seed, n = Math.floor(beat), open = Math.sin((beat - n) * Math.PI)
  const pause = hash(Math.floor(clock * 1.3 + seed) + seed) < .14 ? .2 : 1
  return [shapes[Math.floor(hash(n + seed) * shapes.length)], open * (.55 + .4 * hash(n * 3 + seed)) * pause] as const
}

// The morphs of a face, written after the person's own blinks and expression.
function morphs(person: Person) {
  const faces: T.Mesh[] = []
  person.model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  return (wanted: Record<string, number>) => {
    for (const face of faces) for (const [key, value] of Object.entries(wanted)) {
      const i = face.morphTargetDictionary![key]
      if (i !== undefined) face.morphTargetInfluences![i] = Math.min(1, Math.max(face.morphTargetInfluences![i], value))
    }
  }
}

export type Moment = { beat: string, t: number, seconds: number, clock: number }

export function salonTalk(barber: Person, client: ReturnType<typeof customer>, order: { name: string, seconds: number }[]) {
  const hisFace = morphs(barber), herFace = morphs(client.person)
  const v = () => new T.Vector3()
  const hisEyes = v(), herEyes = v(), target = v(), local = v()
  const eyesOf = (person: Person, out: T.Vector3) => person.bones.head.localToWorld(out.set(0, .065, -.09))
  // The wall mirror is the plane z = mirror.
  let mirror = 0
  const reflected = (p: T.Vector3) => p.setZ(2 * mirror - p.z)

  // The look in force, and how far the change from the one before has got.
  function looks(now: Moment) {
    const index = order.findIndex(beat => beat.name === now.beat)
    const list = script[now.beat]?.looks ?? [[0, null, 'mirror'] as Cue]
    let i = list.length - 1
    while (i > 0 && list[i][0] > now.t) i--
    let before = list[i - 1]
    if (!before) {
      // Repeated beat names share a script, so the one before in the loop order is near enough.
      const last = order[(index + order.length - 1) % order.length]
      before = script[last.name]?.looks.at(-1) ?? list[0]
    }
    return { from: before, to: list[i], age: now.t - list[i][0] }
  }

  // Every cue of the beat before and this one so far, timed from this beat's start.
  function trail(now: Moment) {
    const index = order.findIndex(beat => beat.name === now.beat)
    const last = order[(index + order.length - 1) % order.length]
    return [
      ...(script[last.name]?.looks ?? []).map(([from, him, her]): Cue => [from - last.seconds, him, her]),
      ...(script[now.beat]?.looks ?? [[0, null, 'mirror'] as Cue]).filter(cue => cue[0] <= now.t),
    ]
  }

  function line(now: Moment, who: 'him' | 'her') {
    let speak = 0, hear = 0, heard = 99, mood: Mood = 'plain', theirs: Mood = 'plain'
    for (const [from, to, speaker, tone = 'plain'] of script[now.beat]?.lines ?? []) {
      const weight = span(now.t, from, to, .18)
      if (speaker === who) { if (weight > speak) { speak = weight; mood = tone } }
      else {
        if (weight > hear) { hear = weight; theirs = tone }
        if (now.t > to) heard = Math.min(heard, now.t - to)
      }
    }
    return { speak, hear, heard, mood, theirs }
  }

  // Head angles that face a world point, seen from a body turned to heading.
  function toward(from: T.Vector3, to: T.Vector3, heading: number) {
    local.copy(to).sub(from)
    const yaw = Math.atan2(-local.x, -local.z) - heading
    return { yaw: Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch: Math.atan2(local.y, Math.hypot(local.x, local.z)) }
  }

  // The customer's head, cape and face. work holds what the barber is doing to the head.
  function her(now: Moment, work: { pitch: number, roll: number, yaw: number, shut: number, held: number, lift: number }, watch: T.Vector3 | null) {
    client.model.updateMatrixWorld(true)
    eyesOf(barber, hisEyes)
    client.model.localToWorld(herEyes.set(0, 1.3, -.17))
    const heading = client.model.rotation.y
    const angles = (look: Hers) => {
      if (look === 'read') return { yaw: .04 * Math.sin(now.clock * .9), pitch: -.34 }
      if (look === 'down') return { yaw: 0, pitch: -.36 }
      if (look === 'shut') return { yaw: 0, pitch: -.14 }
      if (look === 'self') return { yaw: .08 * Math.sin(now.clock * .31), pitch: -.02 }
      if (look === 'up') return { yaw: -.12, pitch: .12 }
      target.copy(hisEyes)
      return toward(herEyes, look === 'mirror' ? reflected(target) : target, heading)
    }
    const { from, to, age } = looks(now)
    const s = ease(age / 1.3)
    // Each turn starts from wherever the head had got to, even part way through the one before.
    const cues = trail(now)
    let { yaw, pitch } = angles(cues[0][2])
    for (const [k, cue] of cues.entries()) {
      if (!k) continue
      const to = angles(cue[2]), way = ease(((cues[k + 1]?.[0] ?? now.t) - cue[0]) / 1.3)
      yaw += (to.yaw - yaw) * way
      pitch += (to.pitch - pitch) * way
    }
    if (watch) {
      local.copy(watch)
      client.model.worldToLocal(local)
      if (local.lengthSq() < 3.24 && local.z < .2 && to[2] !== 'down') yaw = T.MathUtils.clamp(Math.atan2(-local.x, -local.z), -.79, .79)
    }
    const said = line(now, 'her')
    const laughing = (said.mood === 'laugh' ? said.speak : 0) || (said.theirs === 'laugh' ? said.hear : 0)
    // Small beats of the head while talking; a nod or two once the other has finished.
    const talking = said.speak * (.07 * Math.sin(now.clock * 6.1) + .045 * Math.sin(now.clock * 3.3))
    const nod = said.heard < 1.1 ? -.19 * Math.sin(said.heard / 1.1 * Math.PI * 4) ** 2 * (1 - said.heard / 1.1) : 0
    // A slower agreeing nod part way through a long speech.
    const listen = said.hear * (.03 * Math.sin(now.clock * 2.2) - .09 * Math.max(0, Math.sin(now.clock * 2.9)) ** 6)
    // Every ten seconds or so she settles herself another way in the chair.
    const seat = (k: number) => hash(Math.floor(now.clock / 8.5) + k) - .5
    const moved = ease((now.clock % 8.5) / 1.8)
    const settle = (k: number) => hash(Math.floor(now.clock / 8.5) - 1 + k) - .5 + (seat(k) - (hash(Math.floor(now.clock / 8.5) - 1 + k) - .5)) * moved
    const breath = Math.sin(now.clock * 1.6)
    // A deeper breath and a shrug as she shifts.
    const shrug = Math.sin(Math.min(1, (now.clock % 8.5) / 1.8) * Math.PI)
    // Reading: the eyes run along the lines, the head follows a little, and now and then something amuses or
    // surprises. Each page takes about 6.5 s.
    const reading = from[2] === 'read' && to[2] === 'read' ? 1 : to[2] === 'read' ? s : from[2] === 'read' ? 1 - s : 0
    const page = now.clock % 6.5, leaf = Math.floor(now.clock / 6.5)
    const along = (now.clock * .55) % 1
    const scan = reading * (along < .85 ? along / .85 : (1 - along) / .15) - reading * .5
    const found = reading * span(page, 2.6, 4.6, .5) * (leaf % 2 ? 1 : 0)
    yaw += scan * .13 + reading * .09 * (ease((page - 1) / .8) * 2 - 1) * (1 - ease((page - 6) / .5))
    pitch += found * .07 - reading * .035 * ease(page / 4)
    // Every eight seconds or so she looks up from the page to see how he is getting on in the glass.
    const glance = reading * span(now.clock % 8.3, 5.6, 7.6, .55)
    if (glance) {
      target.copy(hisEyes)
      const up = toward(herEyes, reflected(target), heading)
      yaw += (up.yaw - yaw) * glance
      pitch += (up.pitch - pitch) * glance
    }

    // The head goes most of the way and the eyes the rest.
    const reach = T.MathUtils.clamp(yaw * .8, -.62, .62) * (1 - .75 * work.held)
    client.pose({
      yaw: reach + work.yaw + said.speak * .05 * Math.sin(now.clock * 2.3),
      pitch: -.03 + T.MathUtils.clamp(pitch, -.36, .18) + talking + nod + listen + work.pitch + .12 * laughing,
      roll: work.roll + .1 * (said.mood === 'gasp' ? said.speak : 0) - .07 * said.hear * Math.sin(now.clock * .8) + .11 * found,
      breath: 6 * breath,
      knees: .045 * settle(17),
      lift: work.lift + .011 * breath + .028 * laughing * Math.abs(Math.sin(now.clock * 9)) + .014 * said.speak * Math.max(0, Math.sin(now.clock * 2.7)) + .026 * shrug,
      sway: (.13 * settle(3) - .028 * T.MathUtils.clamp(yaw, -.5, .5)) * (1 - work.held),
      lean: (.09 * settle(7) + .01 * breath - .025 - .05 * said.speak - .045 * laughing) * (1 - work.held),
      // The shoulders follow the head part of the way round.
      twist: (T.MathUtils.clamp(yaw, -1, 1) * .24 + .12 * settle(11)) * (1 - work.held),
    })
    client.person.aim.set(
      T.MathUtils.clamp(yaw - reach, -.45, .45) * .008 - scan * .0022,
      T.MathUtils.clamp(pitch, -.3, .2) * .004)
    const meets = (cue: Cue) => cue[1] && cue[2] === 'mirror' ? 1 : 0
    return { said, laughing, found, met: meets(from) * (1 - s) + meets(to) * s, shut: Math.max(work.shut, to[2] === 'shut' ? s : from[2] === 'shut' ? 1 - s : 0) }
  }

  // His head turns from the work to them. Hands are placed before this, so they do not move.
  function him(now: Moment, walking: boolean) {
    eyesOf(client.person, herEyes)
    const { from, to, age } = looks(now)
    const weigh = (look: His) => look ? 1 : 0
    const s = ease(age / .6)
    const weight = (weigh(from[1]) * (1 - s) + weigh(to[1]) * s) * (walking ? .7 : 1)
    const { neck, head, torso, hips } = barber.bones
    if (weight > 0) {
      eyesOf(barber, hisEyes)
      const body = neck.parent!.getWorldQuaternion(new T.Quaternion())
      const angles = (look: His) => {
        target.copy(herEyes)
        if (look === 'mirror') reflected(target)
        // Into the body's own frame, so a turned waist is allowed for.
        local.copy(target).sub(hisEyes).applyQuaternion(body.clone().invert())
        return { yaw: Math.atan2(-local.x, -local.z), pitch: Math.atan2(local.y, Math.hypot(local.x, local.z)) }
      }
      const a = angles(from[1] ?? to[1]), b = angles(to[1] ?? from[1])
      const yaw = T.MathUtils.clamp(a.yaw + (b.yaw - a.yaw) * s, -1.05, 1.05)
      const pitch = T.MathUtils.clamp(a.pitch + (b.pitch - a.pitch) * s, -.5, .25)
      for (const [bone, part] of [[neck, .4], [head, .6]] as const) {
        bone.rotation.y += (yaw * part - bone.rotation.y) * weight
        bone.rotation.x += (pitch * part - bone.rotation.x) * weight
      }
      barber.aim.set(0, 0)
    }
    const said = line(now, 'him')
    const nod = said.heard < 1 ? -.1 * Math.sin(said.heard * Math.PI * 3) ** 2 * (1 - said.heard) : 0
    head.rotation.x += nod + said.speak * .05 * Math.sin(now.clock * 5.3) + said.hear * .025 * Math.sin(now.clock * 1.9)
    head.rotation.y += said.speak * .06 * Math.sin(now.clock * 2.1)
    torso.updateMatrixWorld(true)
    hips.updateMatrixWorld(true)
    return said
  }

  // Faces, after both people have made their own blinks and speech.
  function faces(now: Moment, herState: ReturnType<typeof her> | null) {
    for (const who of ['him', 'her'] as const) {
      const person = who === 'him' ? barber : client.person
      // A recorded line has its own lips.
      if (person.talking) continue
      const said = line(now, who)
      const wanted: Record<string, number> = {}
      if (who === 'her') wanted.smile = .16
      // She warms when their eyes meet.
      if (who === 'her' && herState?.met) Object.assign(wanted, { smile: .16 + .3 * herState.met, cheeks: .2 * herState.met })
      if (who === 'her' && herState?.found) Object.assign(wanted, { smile: .16 + .5 * herState.found, cheeks: .3 * herState.found, brows: .5 * herState.found })
      const tone = said.speak > .01 ? said.mood : said.theirs
      const amount = Math.max(said.speak, said.hear * .8)
      if (tone === 'smile') Object.assign(wanted, { smile: .55 * amount, cheeks: .35 * amount })
      if (tone === 'ask') wanted.brows = .55 * amount
      if (tone === 'gasp') Object.assign(wanted, { brows: .8 * amount, worry: .2 * amount })
      if (tone === 'laugh') Object.assign(wanted, { smile: .95 * amount, cheeks: .8 * amount, brows: .4 * amount })
      if (said.speak > .01) {
        // The brows lift on a stressed word.
        const stress = Math.max(0, Math.sin(now.clock * 2.3)) ** 4 * said.speak
        wanted.brows = Math.max(wanted.brows ?? 0, .5 * stress)
        const [shape, open] = mouth(now.clock, who === 'him' ? 11 : 47)
        wanted[shape] = Math.max(wanted[shape] ?? 0, open * said.speak)
        // The jaw drops on every syllable, whatever the lips are doing.
        if (shape !== 'pp' && shape !== 'ff') wanted.aa = Math.max(wanted.aa ?? 0, .45 * open * said.speak)
      }
      if (who === 'her' && herState?.shut) Object.assign(wanted, { blink: herState.shut, knit: .6 * herState.shut, cheeks: .5 * herState.shut })
      ;(who === 'him' ? hisFace : herFace)(wanted)
    }
  }

  return { her, him, faces, setMirror(z: number) { mirror = z } }
}
