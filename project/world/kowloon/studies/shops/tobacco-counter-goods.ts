import { T, canvasMap, random, place } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { print, wares } from './wares'
import { cans, packs } from './tobacco-goods'

// Small turned profiles in millimetres, measured from the board or the dish floor.
function turned(profile: number[][], sides: number) {
  return new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000)), sides)
}

// The small sauce bottles have to fit behind the gum without overhanging the board.
function bottles(g: T.Group, y: number) {
  const body = turned([
    [0, 2], [15, 0], [19, 0], [21, 3], [21, 49], [20, 54], [17, 58],
    [10, 64], [8, 69], [8, 82], [0, 82],
  ], 20)
  const band = new T.CylinderGeometry(.0213, .0213, .032, 20, 1, true)
  const lid = turned([[0, 0], [9, 0], [10, 1], [10, 6], [9, 7], [0, 7]], 20)
  const glass = glossy({ color: '#281709' }, .25), red = glossy({ color: '#af291a' }, .14)
  const label = print(wares.sauce, 2), r = random(1501)
  for (let i = 0; i < 9; i++) {
    const x = -.135 + i * .054, z = -.905 + r() * .017
    place(g, new T.Mesh(body, glass), x, y, z)
    place(g, new T.Mesh(band, label), x, y + .028, z, Math.round(r() * 20) * Math.PI / 10)
    place(g, new T.Mesh(lid, red), x, y + .0822, z)
  }
}

function change(g: T.Group, y: number) {
  const wear = canvasMap(256, 256, c => {
    const r = random(333)
    c.fillStyle = '#ece9dc'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 540; i++) {
      const x = r() * 256, z = r() * 256
      c.strokeStyle = i % 3 ? '#513e2426' : '#ffffffac'
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x + r() * 30 - 15, z + r() * 24 - 12)
      c.stroke()
    }
  })
  const metal = (color: string) => glossy({ color, map: wear, specularMap: wear, shininess: 42 }, .34)
  const dish = turned([
    [0, 0], [37, 0], [40, 1], [43, 4], [51, 15], [53, 16], [53, 18],
    [51, 19], [49, 17], [41, 5], [38, 2], [0, 2],
  ], 40)
  // Project scratches across the base without pinching them at the centre.
  const p = dish.attributes.position
  for (let i = 0; i < p.count; i++) dish.attributes.uv.setXY(i, .5 + p.getX(i) / .108, .5 + p.getZ(i) / .108)
  const tray = place(g, new T.Mesh(dish, metal('#c0c3bd')), .746, y, -.691)
  const copper = metal('#bb934e'), silver = metal('#c2beb1')
  // Raised rims, with faces left unmarked. Stacks and loose change are inferred.
  function stack(parent: T.Object3D, x: number, base: number, z: number, radius: number, count: number, finish: T.Material) {
    const coin = turned([
      [0, 0], [radius - .3, 0], [radius, .3], [radius, 1.7], [radius - .3, 2],
      [radius - 1, 2], [radius - 1.3, 1.75], [0, 1.75],
    ], 24)
    for (let i = 0; i < count; i++) {
      place(parent, new T.Mesh(coin, finish), x + Math.sin(i) * .0006, base + i * .0021, z, x * 90 + i)
    }
  }
  stack(tray, -.015, .0021, -.012, 12, 4, silver)
  stack(tray, .014, .0021, -.01, 10, 3, copper)
  stack(tray, .003, .0021, .016, 13, 3, silver)
  stack(g, .744, y, -.597, 12, 2, silver)
  stack(g, .777, y, -.573, 10, 1, copper)
  stack(g, .725, y, -.548, 10, 2, copper)
  stack(g, .76, y, -.524, 13, 1, silver)
}

// Creased slips and wrappers in the open strip in front of the stock.
function scraps(g: T.Group, y: number) {
  const paper = print(wares.gum).clone()
  paper.side = T.DoubleSide
  const slip = new T.MeshStandardMaterial({ color: '#d2c5a4', roughness: .92, side: T.DoubleSide })
  const r = random(911)
  for (const [i, x] of [.04, .101, .184, .313, .37, .475, .547].entries()) {
    const sheet = new T.PlaneGeometry(.041, .022, 6, 2).rotateX(-Math.PI / 2)
    const p = sheet.attributes.position
    for (let j = 0; j < p.count; j++) {
      const edge = Math.abs(p.getX(j)) / .0205
      p.setY(j, edge ** 4 * (.001 + r() * .005) + (j % 7 === 2 ? .002 : 0))
    }
    sheet.computeVertexNormals()
    place(g, new T.Mesh(sheet, i % 3 ? paper : slip), x, y, -.566 + r() * .038, r() * 3)
  }
}

export function counterGoods(g: T.Group, y: number) {
  bottles(g, y)
  packs(g, wares.gum, .025, y, -.741, 1, 6, [.105, .035, .075], 50)
  packs(g, wares.tissue, .02, y + 6 * .0355, -.741, 1, 1, [.115, .055, .08], 51)
  packs(g, wares.gum, -.116, y, -.541, 1, 1, [.12, .025, .056], 55)
  for (const [i, item] of [wares.candy, wares.gum, wares.fish].entries()) {
    cans(g, item, .113 + i * .043, y, -.645, 1, 4, .017, .042, 52 + i)
  }
  cans(g, wares.candy, .339, y, -.88, 3, 2, .029, .055, 1501)
  scraps(g, y)
  change(g, y)
}
