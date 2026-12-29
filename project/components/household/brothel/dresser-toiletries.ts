// Inferred tabletop details for br-dresser only. Profiles are radius and height in mm.
import * as T from 'three'
import type { Paints } from './toilet-things'

type Profile = [number, number][]
const finish = (color: string, roughness: number, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, emissive: color, emissiveIntensity: .09 })

const glass = finish('#709f89', .19)
const green = finish('#25573c', .36)
const gold = finish('#c59850', .32, .56)
const wax = finish('#a61929', .39)
const steel = finish('#352729', .35, .45)
const rose = finish('#bc5268', .53)
const powder = finish('#eccab0', .96)
const ribbon = finish('#9d344c', .71)
ribbon.side = T.DoubleSide
const plush = finish('#eba7ad', .92)

function turn(parent: T.Object3D, mat: T.Material, profile: Profile, sides = 32) {
  const points = profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000))
  const mesh = new T.Mesh(new T.LatheGeometry(points, sides), mat)
  parent.add(mesh)
  return mesh
}

function bottle(base: T.Group, label: T.Material) {
  // Recessed foot, rolled heel, curved shoulder and a bead below the closure.
  turn(base, glass, [
    [0, 2], [16, 1.6], [20, 0], [22, 0], [24, 1], [25, 4], [25, 7], [24.7, 9],
    [24.7, 94], [24.4, 99], [23, 104], [20, 109], [14, 115], [11, 119], [10, 123],
    [10, 134], [11.5, 135], [11.5, 137], [10, 138], [10, 140]
  ], 64)
  // Keep the paper seam off the front and face one column of the existing label into the room.
  const paper = turn(base, label, [[25, 21], [25, 83]])
  paper.rotation.y = -1.42
  const cap = turn(base, green, [
    [10, 140], [12, 140], [12.4, 141], [12.4, 143], [11.8, 144],
    [12, 145], [12, 158], [11.8, 159], [10, 160], [8, 160], [7, 159.5], [0, 159.5]
  ], 64)
  // Flutes pressed into the skirt, fading out before the rolled edges.
  const p = cap.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < .1445 || p.getY(i) > .1585) continue
    const a = Math.atan2(p.getX(i), p.getZ(i))
    if (Math.cos(32 * a) < 0) p.setXYZ(i, p.getX(i) * .94, p.getY(i), p.getZ(i) * .94)
  }
  cap.geometry.computeVertexNormals()
}

let enamel: T.MeshStandardMaterial | undefined
function rubbedEnamel(paints: Paints) {
  if (enamel) return enamel
  const map = paints.picture(132, (c, random) => {
    c.fillStyle = '#bf5169'
    c.fillRect(0, 0, 512, 512)
    // Small chips along the rolled lip and hairline scratches across the lid.
    for (let i = 0; i < 350; i++) {
      const chip = i < 120
      const y = chip ? 264 + random() * 35 : random() * 512
      c.fillStyle = chip ? 'rgba(237,204,156,.55)' : 'rgba(71,27,37,.14)'
      c.fillRect(random() * 512, y, 1 + random() * (chip ? 4 : 15), 1 + random() * 2)
    }
  })
  enamel = finish('#ffffff', .42, .18)
  enamel.map = enamel.emissiveMap = map
  enamel.bumpMap = map
  enamel.bumpScale = .00012
  return enamel
}

function compact(box: T.Group, lid: T.Group, paints: Paints) {
  turn(box, rose, [
    [0, 0], [31, 0], [34, 1], [35, 3], [35, 18], [34, 19], [33, 19],
    [33, 22], [32, 23], [31, 22], [31, 12]
  ])
  turn(box, powder, [[31, 12], [28, 14], [24, 14.5], [21, 13], [0, 13]])
  turn(box, plush, [[0, 13.1], [20, 13.1], [22, 16], [22, 19], [20, 22], [14, 25], [0, 25]])
  // A flat ribbon loop over the puff.
  const loop = new T.Mesh(new T.CylinderGeometry(.009, .009, .007, 16, 1, true, -Math.PI / 2, Math.PI), ribbon)
  loop.rotation.x = -Math.PI / 2
  loop.position.y = .0251
  box.add(loop)
  turn(lid, rubbedEnamel(paints), [
    [0, 6], [34, 6], [34, 1], [35, 0], [36, 0], [36.5, 1], [36.5, 6],
    [36, 8], [34, 9], [30, 9], [29, 8.5], [27, 8.5], [26, 9], [0, 9]
  ])
}

function lipstick(tube: T.Group, cover: T.Group) {
  turn(tube, gold, [[0, 0], [8, 0], [9, 1], [9, 22], [8, 23], [7.6, 23], [7.6, 34], [6, 34]])
  const stick = turn(tube, wax, [[6, 34], [6, 46], [5.6, 47], [4.6, 47.5], [0, 47.5]])
  const p = stick.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > .04) p.setY(i, p.getY(i) + p.getX(i) * .65)
  }
  stick.geometry.computeVertexNormals()
  // Open end faces the walker.
  turn(cover, gold, [[0, 36], [8, 36], [8, 0], [9, 0], [9, 36], [8, 38], [0, 38]])
  cover.rotation.x = -Math.PI / 2
}

export function dresserToiletries(g: T.Object3D, paints: Paints, label: T.Material, fallback: boolean) {
  // The procedural chest has a thicker top and a raised rectangular cloth.
  const top = fallback ? .718 : .7055
  const place = (x: number, z: number, y = top) => {
    const base = new T.Group()
    base.position.set(x, y, z)
    g.add(base)
    return base
  }
  bottle(place(-.235, -.085), label)
  compact(place(-.081, -.025, fallback ? .7285 : .7105), place(-.249, .124), paints)
  lipstick(place(.235, .085), place(.21, .128, top + .009))
  for (let i = 0; i < 4; i++) {
    const pin = place(.012 + i * .005, .155 + i * .0046, top + .0008)
    const path = new T.CatmullRomCurve3([
      new T.Vector3(-.018, 0, 0), new T.Vector3(.016, 0, 0), new T.Vector3(.018, 0, -.001),
      new T.Vector3(.016, 0, -.002), new T.Vector3(-.014, 0, -.002)
    ])
    pin.add(new T.Mesh(new T.TubeGeometry(path, 24, .00065, 6), steel))
  }
}
