// What is fixed to the clinic's north wall, beside its door: the dado's capping tiles, the light switch and its
// surface wiring, a socket, the threshold and the dirt of use. No photo shows this wall, so all of it is inferred
// as ordinary fittings of the period. Everything stays out of the light bake, which is matched by mesh count.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fine } from '../../../../materials/fine'
import { cableClip, wallSocket } from '../../../../components/electrical/wall-socket'
import { wallSwitch } from '../../../../components/electrical/wall-switch'
import { joineryBox, joineryFinish } from './clinic-walls'
import { acupunctureClinic } from './rooms/acupuncture-clinic'
import { dado, tile } from './wall-pictures/clinic'

export type NorthWall = {
  // The wall's inside face and the room's ends, floor and ceiling.
  west: number, east: number, north: number, floor: number, ceiling: number,
  door: { from: number, to: number, head: number },
  // Where this wall's run starts in the wall picture, at its east end, so the capping joints meet the painted ones.
  pictureStart: number,
}

// The door casing reaches this far past the opening.
const casing = .057

export function clinicNorthWall(parent: T.Object3D, { west, east, north, floor, ceiling, door, pictureStart }: NorthWall) {
  const g = new T.Group(), r = random(1889)
  // The plaster stands this far into the room (clinic-finish.ts).
  const face = north + .003
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const fit = (object: T.Object3D, x: number, y: number) => {
    object.position.set(x, floor + y, face)
    g.add(object)
  }
  // The medicine case hangs flat to the wall (rooms/acupuncture-clinic).
  const medcab = acupunctureClinic.items.find(item => item[0] === 'medcab')!
  const behindCase = { from: west + medcab[1] - .455, to: west + medcab[1] + .455 }

  capping()
  // Switch on the latch side, clear of the casing, its wiring run up in yellowed plastic trunking.
  const switchAt = door.to + casing + .085, high = ceiling - floor - .15
  fit(wallSwitch(2), switchAt, 1.36)
  trunking(switchAt, 1.41, high)
  const bakelite = new T.MeshStandardMaterial({ map: fine('china'), color: '#4a3524', roughness: .34 })
  add(new T.CylinderGeometry(.033, .037, .026, 24).rotateX(Math.PI / 2), bakelite, switchAt, floor + high + .025, face + .013)
  add(new T.CylinderGeometry(.004, .004, .003, 10).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#8d7440', roughness: .4, metalness: .8 }), switchAt, floor + high + .025, face + .027)
  flex(switchAt + .03, east - .006, high + .025)
  // A socket low under the case, fed from behind it.
  const socketAt = west + medcab[1] - .22
  fit(wallSocket(false), socketAt, .36)
  trunking(socketAt, .403, 1.05)
  threshold()
  dirt()

  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)

  // Bullnose tiles along the top of the dado, three mosaic squares long, a few lost and made good in cement.
  function capping() {
    const glazes = ['#a29e86', '#b0aa91', '#959178'].map(color => new T.MeshStandardMaterial({ map: fine('china'), color, roughness: .2 }))
    const cement = new T.MeshStandardMaterial({ color: '#7d7465', roughness: .95 })
    const long = tile * 3
    for (const [from, to] of [[west, door.from - casing], [door.to + casing, behindCase.from], [behindCase.to, east]]) {
      for (let k = Math.floor((east - to + pictureStart) / long); k * long - pictureStart < east - from; k++) {
        const a = Math.max(from, east - ((k + 1) * long - pictureStart)), b = Math.min(to, east - (k * long - pictureStart))
        if (b - a < .012) continue
        const lost = r() < .07, turn = (r() - .5) * .012
        const mesh = add(new RoundedBoxGeometry(b - a - .0016, tile - .002, lost ? .007 : .018, 3, lost ? .001 : .0085),
          lost ? cement : glazes[Math.floor(r() * 3)], (a + b) / 2, floor + dado - tile / 2, face)
        mesh.rotation.z = turn * .3
        mesh.castShadow = !lost
      }
    }
  }

  function trunking(x: number, from: number, to: number) {
    const plastic = new T.MeshStandardMaterial({ map: fine('china'), color: '#c2b58f', roughness: .45 })
    const slot = new T.MeshStandardMaterial({ color: '#4c412c', roughness: .8 })
    add(new RoundedBoxGeometry(.022, to - from, .012, 2, .002), plastic, x, floor + (from + to) / 2, face + .006)
    // The snapped-on lid's seam, and the joint where two lengths meet.
    add(new T.BoxGeometry(.0012, to - from, .0004), slot, x + .0065, floor + (from + to) / 2, face + .0121)
    add(new T.BoxGeometry(.0222, .0016, .0004), slot, x, floor + from + (to - from) * .63, face + .0121)
  }

  // Twin flex pinned along under the ceiling to the corner, sagging between its saddles.
  function flex(from: number, to: number, y: number) {
    const clips = Math.max(2, Math.round((to - from) / .3)), step = (to - from) / clips
    const points: [number, number, number][] = [[from - .004, floor + y, face + .008]]
    for (let i = 1; i <= clips; i++) {
      const at = from + step * i, lift = (r() - .5) * .008
      points.push([at - step / 2, floor + y - .006 - r() * .009 + lift / 2, face + .0055], [at, floor + y + lift, face + .005])
      if (i < clips) fit(cableClip(.0045), at, y + lift)
    }
    wire(g, points, .0042, '#b5aa8c')
  }

  // A timber sill across the doorway, hollowed and paled by feet. It sits under the leaf.
  function threshold() {
    const wide = door.to - door.from
    const sill = add(joineryBox(new T.BoxGeometry(wide, .011, .098)), joineryFinish('#57402b'), (door.from + door.to) / 2, floor + .0055, north - .05)
    sill.castShadow = true
    const worn = new T.MeshStandardMaterial({ color: '#8a7150', roughness: .5, transparent: true, depthWrite: false, map: canvasMap(128, 32, c => {
      const fade = c.createRadialGradient(64, 16, 2, 64, 16, 60)
      fade.addColorStop(0, '#ffffffb0')
      fade.addColorStop(1, '#ffffff00')
      c.fillStyle = fade
      c.fillRect(0, 0, 128, 32)
    }) })
    add(new T.PlaneGeometry(wide * .85, .09).rotateX(-Math.PI / 2), worn, (door.from + door.to) / 2, floor + .0118, north - .05)
  }

  function dirt() {
    const stain = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    // Grime the mop pushes into the angle of floor and wall. The canvas top is the edge against the wall.
    const foot = stain(canvasMap(512, 64, c => {
      const fade = c.createLinearGradient(0, 0, 0, 64)
      fade.addColorStop(0, '#120d08c8')
      fade.addColorStop(.3, '#1a130b60')
      fade.addColorStop(1, '#1a130b00')
      c.fillStyle = fade
      c.fillRect(0, 0, 512, 64)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = ['#120e0990', '#4a3b2480', '#b7ab8c60'][i % 3]
        c.fillRect(r() * 512, r() ** 2.5 * 50, 1 + r() * 3, 1 + r() * 2)
      }
    }))
    for (const [from, to] of [[west, door.from - casing], [door.to + casing, east]]) {
      add(new T.PlaneGeometry(to - from, .085).rotateX(-Math.PI / 2), foot, (from + to) / 2, floor + .0045, face + .0425)
    }
    // Fingers that miss the switch: a grey-brown cloud, heavier on the door side.
    const hands = stain(canvasMap(128, 160, c => {
      for (let i = 0; i < 520; i++) {
        const a = r() * Math.PI * 2, d = r() ** .7
        c.fillStyle = `rgba(64,44,26,${.03 + (1 - d) * .1})`
        c.beginPath()
        c.ellipse(58 + Math.cos(a) * d * 52, 84 + Math.sin(a) * d * 68, 2 + r() * 4, 3 + r() * 6, r() - .5, 0, Math.PI * 2)
        c.fill()
      }
    }))
    add(new T.PlaneGeometry(.2, .25), hands, switchAt - .012, floor + 1.35, face + .0006)
    // Knocks and black rubs on the glaze where things are carried in at the door.
    const knocks = stain(canvasMap(128, 256, c => {
      for (let i = 0; i < 46; i++) {
        const x = 12 + r() ** 1.6 * 100, y = 20 + r() * 220
        c.strokeStyle = i % 5 ? `rgba(30,22,16,${.2 + r() * .45})` : `rgba(226,214,188,${.25 + r() * .4})`
        c.lineWidth = .6 + r() * 1.8
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + 3 + r() * 16, y + (r() - .5) * 9)
        c.stroke()
      }
    }))
    add(new T.PlaneGeometry(.22, .72), knocks, door.to + casing + .11, floor + .55, face + .0008)
  }
}
