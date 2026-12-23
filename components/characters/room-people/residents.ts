// The neighbours at home in Mei's building. Two at a table take turns: one talks with their hands while the
// other listens, takes up a cup (or a mahjong tile), and looks round. A cook stirs, tastes, seasons and turns
// to talk. Someone shakes out the washing, folds it and looks it over. Each loop is about 45 to 50 s.
import * as T from 'three'
import { living } from './live'
import { handsOf, rod } from './seated'
import { steel, wood } from './things'
import type { Clip } from '../people/clip'
import type { Clothes, PersonName } from '../people'
import tableA from './table-a-motion.json'
import tableB from './table-b-motion.json'
import stove from './stove-motion.json'
import fold from './fold-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const china = new T.MeshStandardMaterial({ color: '#e9e5da', roughness: .35 })
const ivory = new T.MeshStandardMaterial({ color: '#e6ddc2', roughness: .5 })
const seatWood = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })
const shirt = new T.MeshStandardMaterial({ color: '#b9c4c9', roughness: .95, emissive: '#22282c', side: T.DoubleSide })

function stool() {
  const g = new T.Group()
  const seat = new T.Mesh(new T.CylinderGeometry(.15, .15, .045, 12), seatWood)
  seat.position.set(0, .42, -.02)
  g.add(seat)
  for (const x of [-.09, .09]) for (const z of [-.11, .07]) {
    const leg = new T.Mesh(new T.BoxGeometry(.03, .42, .03), wood)
    leg.position.set(x, .21, z)
    g.add(leg)
  }
  return g
}

// The shared part of a turn: breathe, move the mouth while talking, then pose the hands and face.
function breathe(person: ReturnType<typeof living>, time: number, dt: number, beat: string, laugh = 0) {
  const { self, face } = person
  self.bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .045 * laugh * Math.sin(time * 12))
  self.update(time, dt, laugh)
  const speaking = beat.startsWith('talk') ? Math.max(0, Math.sin(time * 9) * Math.sin(time * 2.3 + 1)) : 0
  face({ aa: .45 * Math.max(speaking, laugh) })
}

// top is the table's height: the thing in the right hand stands on it until it is taken up.
function atTable(who: PersonName, clothes: Clothes, clip: Clip, thing: 'cup' | 'tile', top: number) {
  const person = living(who, clothes, clip), { g, self, motion, run } = person
  const item = thing === 'cup' ? new T.Mesh(new T.CylinderGeometry(.03, .022, .045, 12), china)
    : new T.Mesh(new T.BoxGeometry(.026, .036, .018), ivory)
  const rest = top + (thing === 'cup' ? .023 : .018)
  g.add(stool(), item)
  const palm = handsOf(g, self.bones), at = new T.Vector3()
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      // Talking hands keep moving; a drink takes two sips; a discard is pushed out to the middle.
      if (now.beat === 'talk') left.y += .035 * Math.sin(held * 3.4) * work, left.x -= .025 * Math.sin(held * 2.1) * work
      if (now.beat === 'talk2') right.x += .05 * Math.sin(held * 2.8) * work, right.y += .02 * Math.sin(held * 5.6) * work
      if (now.beat === 'drink') right.y += .012 * Math.max(0, Math.sin(held * 5)) * work
      if (now.beat === 'reach') left.x += .05 * Math.sin(held * 4) * work
      if (now.beat === 'back') left.x += .012 * Math.sin(held * 6) * work
      if (now.beat === 'neck') left.z += .03 * Math.sin(held * 3) * work
    })
    const beat = now.beat, holding = beat === 'drink' || beat === 'put' && now.t < now.travel
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    self.close('L', beat.startsWith('talk') || beat === 'laugh' ? .1 : .3)
    self.close('R', holding || beat === 'take' ? .6 : .2)
    breathe(person, time, dt, beat, laugh)
    g.updateMatrixWorld(true)
    if (holding) {
      palm('R', at)
      item.position.set(at.x, at.y + rest - .75, at.z)
    } else item.position.set(-.17, rest, .33)
  })
  return g
}

function cook(who: PersonName, clothes: Clothes) {
  const person = living(who, clothes, stove as Clip), { g, self, motion, run } = person
  const handle = rod(.008, wood), scoop = new T.Mesh(new T.SphereGeometry(.032, 10, 6, 0, Math.PI * 2, Math.PI / 2), steel)
  g.add(handle.mesh, scoop)
  const palm = handsOf(g, self.bones), at = new T.Vector3(), tip = new T.Vector3(), mouth = new T.Vector3()
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .5)
      if (now.beat === 'stir') right.x += .05 * Math.cos(held * 3.4) * work, right.z += .045 * Math.sin(held * 3.4) * work
      if (now.beat === 'bend') right.x += .03 * Math.sin(held * 2.6) * work
      if (now.beat === 'season') left.y += .018 * Math.sin(held * 16) * work * ease(Math.sin(held * 2.4) * 3)
      if (now.beat === 'brow') left.x += .06 * Math.sin(held * 3) * work
      if (now.beat === 'think') right.y += .012 * Math.sin(held * 2) * work
    })
    const beat = now.beat
    self.close('L', beat === 'season' ? .65 : beat === 'brow' ? .15 : .35)
    self.close('R', .75)
    breathe(person, time, dt, beat)
    g.updateMatrixWorld(true)
    palm('R', at)
    // The ladle points down into the pot, and tips up to the lips to taste.
    const up = beat === 'taste' ? ease(now.t / now.travel) : beat === 'think' ? 1 - ease(now.t / now.travel) : 0
    tip.copy(at).add(mouth.set(.015, -.17, .13).lerp(new T.Vector3(.025, .08, -.11), up))
    handle.between(at, tip)
    scoop.position.copy(tip)
  })
  return g
}

function folder() {
  const person = living('mum', { top: '#c9b6a0', bottom: '#4a4650' }, fold as Clip), { g, self, motion, run } = person
  const geometry = new T.PlaneGeometry(1, 1, 12, 10)
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const cloth = new T.Mesh(geometry, shirt)
  cloth.frustumCulled = false
  g.add(cloth)
  function hang(a: T.Vector3, b: T.Vector3, swing: number) {
    // The room copies every geometry as it stands the piece, so ask the mesh for its own.
    const at = cloth.geometry.getAttribute('position') as T.BufferAttribute
    // Width the hands have taken up folds away from them.
    const spare = Math.max(0, .48 - a.distanceTo(b)) / 2
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 10; j++) {
      const u = i / 12, v = j / 10
      const fold = .012 * Math.sin(u * 17 + v * 3) * v
      at.setXYZ(j * 13 + i,
        a.x + (b.x - a.x) * u,
        a.y + (b.y - a.y) * u - .03 * Math.sin(Math.PI * u) - .42 * v,
        a.z + (b.z - a.z) * u + .02 + fold + swing * v + spare * (1 - Math.abs(2 * u - 1)))
    }
    at.needsUpdate = true
    cloth.geometry.computeVertexNormals()
  }
  const palm = handsOf(g, self.bones), L = new T.Vector3(), R = new T.Vector3()
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat === 'press') right.x += .07 * Math.sin(held * 3) * work, right.y -= .03 * Math.abs(Math.sin(held * 3)) * work
      if (now.beat === 'look') left.y += .04 * Math.sin(held * 1.8) * work, right.y -= .04 * Math.sin(held * 1.8) * work
      if (now.beat === 'meet') right.y += .012 * Math.sin(held * 7) * work
    })
    self.close('L', .65)
    self.close('R', now.beat === 'press' ? .2 : .65)
    breathe(person, time, dt, now.beat)
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    // The hem swings out as it is snapped and settles again.
    const swing = now.beat === 'snap' ? .12 * Math.sin(now.t * 11) * Math.exp(-now.t * 3) : .008 * Math.sin(time * 1.7)
    hang(L, R, swing)
  })
  return g
}

const keeper = { top: '#d8d0bd', bottom: '#4a4650' }, neighbour = { top: '#b06a44', bottom: '#33332f' }
const chef = { top: '#d9a05a', bottom: '#3f4047' }

export const residents: Record<string, () => T.Object3D> = {
  homesit: () => atTable('keeper', keeper, tableA as Clip, 'cup', .69),
  homesit2: () => atTable('barber', neighbour, tableB as Clip, 'cup', .69),
  homeplay: () => atTable('keeper', keeper, tableA as Clip, 'tile', .73),
  homeplay2: () => atTable('barber', neighbour, tableB as Clip, 'tile', .73),
  homecook: () => cook('barber', chef),
  homecookmum: () => cook('mum', { top: '#c9b6a0', bottom: '#4a4650' }),
  homefold: folder,
}
