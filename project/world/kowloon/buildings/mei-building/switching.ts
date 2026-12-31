// Who is lit, from the street to 2/F. A room's lamps come on when Mei walks in and go off when she leaves; the
// stair and landing lamps are shared by everyone and stay on (inferred). Stairs and landings have low-wattage
// tubes and are dimmer than a lit room. The baked walls cannot be switched by turning a light down, so the
// finishes on these floors are scaled by where each pixel is.
import * as T from 'three'
import { floorY, inner, stair, toilets } from './plan'
import { floorPlan, rect } from './layout'
import { fittedLamps, type Lamp } from './lights'

// The share of the baked and live light kept: a lit room, a stair or landing, and a room with its lamp off.
const room = .85, shared = .56, off = .17
type Box = { x: [number, number], y: [number, number], z: [number, number] }
type Zone = { key: string, level: number, boxes: Box[], lit: number }

// How far each box reaches past the room it holds. A flat face lying exactly on the edge of a box is inside it at
// some pixels and outside at others, by rounding, and flickers between two light levels as the view moves. Wall
// faces lie on the room's edge, window frames sit .02 into the wall and a washroom door stands .025 proud. Parts
// are placed on whole millimetres, so the reach is a length that ends between them.
const past = .0213
const storey = (n: number): [number, number] => [floorY(n) - .03, floorY(n + 1) - .17]
// The dimmed floors end inside the 3/F slab. One stair tread lies exactly .17 below that floor, so the top is
// set a little above it.
const dimmedTop = floorY(3) - .17 + past
const zones: Zone[] = []
function zone(key: string, level: number, x: [number, number], z: [number, number]) {
  let found = zones.find(one => one.key === key)
  if (!found) zones.push(found = { key, level, boxes: [], lit: 0 })
  found.boxes.push({ x: [x[0] - past, x[1] + past], y: storey(level), z: [z[0] - past, z[1] + past] })
}
const box3 = (x: [number, number], y: [number, number], z: [number, number]) =>
  new T.Box3(new T.Vector3(x[0], y[0], z[0]), new T.Vector3(x[1], y[1], z[1]))
// The stair hall behind the salon and the well above it, then the landings.
// The wall between the stair hall and the salon has its hall face exactly at stair.south.
const stairs = [box3([stair.west - .1, inner.east + past], [-.05, dimmedTop], [inner.north - past, stair.south + past])]
for (const level of [1, 2]) for (const p of floorPlan(level)) {
  const a = rect(p)
  if (p.name === 'Landing') stairs.push(box3([a.west - past, a.east + past], storey(level), [a.north - .12, a.south + past]))
  else zone(level + ' ' + p.name, level, [a.west, a.east], [a.north, a.south])
}
// The washrooms on 1/F have bulbs of their own. They come after the rooms they stand in, so they win.
for (const [i, t] of toilets.entries()) zone('1 washroom ' + i, 1, [t.west, t.east], [t.north, t.south])

const within = (b: Box, x: number, z: number, spare = 0) => x > b.x[0] - spare && x < b.x[1] + spare && z > b.z[0] - spare && z < b.z[1] + spare

const isShared = (lamp: Lamp) => lamp.place === 'landing' || lamp.place === 'half' ||
  stairs.some(b => b.containsPoint(new T.Vector3(...lamp.at)))
export const zoneOf = (lamp: Lamp) => isShared(lamp) ? undefined
  : [...zones].reverse().find(one => one.boxes.some(b => lamp.at[1] > b.y[0] && lamp.at[1] < b.y[1] && within(b, lamp.at[0], lamp.at[2])))

// One glass for each lamp, so each can be dark or lit by itself. A low-wattage tube is duller.
const lamps = fittedLamps().map(lamp => {
  const low = isShared(lamp), bulb = lamp.kind === 'bulb'
  const state = {
    lamp, low, zone: zoneOf(lamp), on: false, lit: 0, starts: [] as number[], since: 0, glass: new T.MeshBasicMaterial(),
    colour: new T.Color(bulb ? '#ffdfa6' : low ? '#a9b09c' : '#eef4e4'), dead: new T.Color(bulb ? '#4a453b' : '#4c524c'),
  }
  state.glass.color.copy(state.zone ? state.dead : state.colour)
  // The Unreal export runs with nobody in the rooms, but its lamps are always on.
  state.glass.userData.chunkColour = state.colour
  return state
})
const find = (lamp: Lamp) => lamps.find(one => one.lamp.at.join() === lamp.at.join())!
export const lampGlassFor = (lamp: Lamp) => find(lamp).glass
// How strong the lamp's own light is, and how thick its tube is drawn.
export const lampPower = (lamp: Lamp) => lamp.kind === 'bulb' ? 1 : isShared(lamp) ? .6 : 1.4
export const lampGirth = (lamp: Lamp) => isShared(lamp) ? .7 : 1

const count = zones.reduce((n, one) => n + one.boxes.length, 0)
const uniforms = {
  roomLow: { value: zones.flatMap(one => one.boxes.map(b => new T.Vector3(b.x[0], b.y[0], b.z[0]))) },
  roomHigh: { value: zones.flatMap(one => one.boxes.map(b => new T.Vector3(b.x[1], b.y[1], b.z[1]))) },
  roomLight: { value: new Array<number>(count).fill(off) },
}
// The stair hall behind the salon, and everything inside the walls of 1/F and 2/F.
const indoors = [
  box3([inner.west - past, inner.east + past], [-.05, floorY(1) - .15], [inner.north - past, stair.south + past]),
  box3([inner.west - past, inner.east + past], [floorY(1) - .15, dimmedTop], [inner.north - past, inner.south + past]),
]
// Four decimals, so the part of 'past' below a millimetre reaches the shader.
const vec = (v: T.Vector3) => 'vec3(' + [v.x, v.y, v.z].map(n => n.toFixed(4)).join(',') + ')'
const test = (b: T.Box3) => 'all(greaterThan(vRoomPos,' + vec(b.min) + '))&&all(lessThan(vRoomPos,' + vec(b.max) + '))'

// People keep their full light in a lit room, so the lamps still shine on them; they darken with the room.
function patch(material: T.Material, person: boolean) {
  if (material.userData.roomLit || !/^Mesh(Standard|Physical|Lambert|Phong)Material$/.test(material.type)) return
  material.userData.roomLit = true
  const before = material.onBeforeCompile, keyBefore = material.customProgramCacheKey
  // The default key is the hook's own source, which the wrapper below would hide.
  const own = keyBefore === T.Material.prototype.customProgramCacheKey ? before.toString() : undefined
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 vRoomPos;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 roomAt = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
        roomAt = batchingMatrix * roomAt;
      #endif
      #ifdef USE_INSTANCING
        roomAt = instanceMatrix * roomAt;
      #endif
      vRoomPos = (modelMatrix * roomAt).xyz;`)
    shader.fragmentShader = `varying vec3 vRoomPos;
      uniform vec3 roomLow[${count}]; uniform vec3 roomHigh[${count}]; uniform float roomLight[${count}];
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      if (${indoors.map(test).join('||')}) {
        float kept = (${stairs.map(test).join('||')}) ? ${shared.toFixed(3)} : ${room.toFixed(3)};
        for (int i = 0; i < ${count}; i++)
          if (all(greaterThan(vRoomPos, roomLow[i])) && all(lessThan(vRoomPos, roomHigh[i]))) kept = roomLight[i];
        ${person ? 'kept = min(1.0, kept / ' + room.toFixed(3) + ');' : ''}
        outgoingLight = (outgoingLight - totalEmissiveRadiance) * kept + totalEmissiveRadiance;
      }
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => (own ?? keyBefore.call(material)) + (person ? '|rooms-person' : '|rooms')
  material.needsUpdate = true
}

// Patch the finishes of everything that stands on these floors, and of people, who walk onto them.
export function lightRooms(scene: T.Object3D) {
  scene.updateMatrixWorld(true)
  const bounds = new T.Box3()
  scene.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh) return
    if (!(mesh as T.SkinnedMesh).isSkinnedMesh) {
      bounds.setFromObject(mesh)
      if (!indoors.some(box => box.intersectsBox(bounds))) return
    }
    for (const material of [mesh.material].flat()) patch(material, !!(mesh as T.SkinnedMesh).isSkinnedMesh)
  })
}

// A starter strikes a couple of times before the tube stays alight: when it turns on and off, in ms from the switch.
function strikes() {
  const times: number[] = []
  let t = 40 + Math.random() * 90
  for (let i = 0; i < 2; i++) {
    times.push(t, t += 40 + Math.random() * 60)
    t += 160 + Math.random() * 260
  }
  return [...times, t]
}

let first = true
// Call every frame with where Mei's feet are. Returns how lit each fitted lamp is, 0 or 1, in their order.
export function switchRooms(pos: T.Vector3, now: number, still: boolean) {
  const here = new Set(zones.filter(one => Math.abs(pos.y - floorY(one.level) - .5) < 1
    // A little further out before going off, so standing in a doorway does not chatter.
    && one.boxes.some(b => within(b, pos.x, pos.z, one.lit ? .15 : 0))))
  for (const one of zones) one.lit = here.has(one) ? 1 : 0
  const states = lamps.map(state => {
    const on = !state.zone || here.has(state.zone)
    if (on !== state.on) {
      state.on = on
      state.since = now
      state.starts = on && state.zone && state.lamp.kind === 'tube' && !still && !first ? strikes() : []
    }
    // Off until the first time listed, then on and off by turns, and on for good after the last.
    const passed = state.starts.filter(t => now - state.since >= t).length
    state.lit = !on ? 0 : !state.starts.length || passed === state.starts.length ? 1 : passed % 2
    state.glass.color.copy(state.lit ? state.colour : state.dead)
    return state.lit
  })
  let i = 0
  for (const one of zones) {
    const mine = lamps.filter(state => state.zone === one)
    const lit = mine.length ? Math.max(...mine.map(state => state.lit)) : one.lit
    for (let b = 0; b < one.boxes.length; b++) uniforms.roomLight.value[i++] = lit ? room : off
  }
  first = false
  return states
}
