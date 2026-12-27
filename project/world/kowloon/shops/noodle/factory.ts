import { hungTube } from '../../../../components/household/hung-tube'
import { canvasMap } from '../../../../materials/canvas-map'
import { sections } from '../shared/said'
import { mixer, cutter } from '../../../../components/props/noodle-machines'
import { accounts } from '../shared/accounts'
import { flourDust } from '../shared/flour-dust'
import { reclaimed } from '../../../../materials/reclaimed'
import { wallFinish } from '../../../../materials/wall-finish'
import * as T from 'three'
import { box, rod, glow, random, light, paint, wire } from '../../../../../engine/objects'
import { modelFittings, noodleBay, stallWall } from '../shared/workshop-plan'
import { flourFloor, flourStack } from '../../../../components/props/flour-bag'
import { steamer } from '../../../../components/props/steamer'
import { plankShelf } from '../../../../components/retail/plank-shelf'
import { noodleTray } from '../shared/stock'
import { factoryStock, rearStock } from './factory-stock'
import { flourFinishes } from './flour'
import { tag } from '../../../../../engine/tag'

// A baked box keeps its patch of the light map unseen while a modelled fitting stands in its place.
const unseen = new T.MeshStandardMaterial({ visible: false })

// half builds only the noodle side, without the repair stall's half of the walls (north block). lamp is the point light's
// strength, 0 for none.
export function factory(parent: T.Group, scene: T.Scene, { half = false, lamp = 4.6, tube = 3 } = {}) {
  const group=new T.Group()
  parent.add(group)
  const said = sections(group)
  const tile = wallFinish('tile', 99, '#b9b9a5', .23),
    wood = reclaimed(2),
    metal = '#424843'
  const flour = flourFinishes()
  const {inner,rear,south}=noodleBay
  box(group, [(inner+rear)/2,-.05,(stallWall+.06+south)/2], [rear-inner,.1,south-stallWall-.06], flourFloor())
  const mid = half ? (stallWall - .595) / 2 : -3, span = half ? -.595 - stallWall : 4.65
  box(group, [5.58, 1.5, mid], [0.16, 3, span], tile)
  for (const z of half ? [-0.595] : [-0.595, -5.405]) box(group, [3.52, 1.5, z], [4.05, 3, 0.16], tile)
  box(group, [3.6, 3, mid], [3.8, 0.12, span], metal)
  said('shop-noodle-room')
  for (const [i, [a, b, c, d]] of modelFittings.slice(0, 3).entries()) {
    box(group, [(a + b) / 2, 0.85, (c + d) / 2], [b - a, 0.09, d - c], wood)
    const top = box(group, [(a + b) / 2, 0.902, (c + d) / 2], [b - a - 0.04, 0.016, d - c - 0.04], flour.bench)
    if (a === modelFittings[1][0]) {
      top.material = prepSurface()
      const uv = top.geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) {
        if (i < 8 || i >= 12) uv.setXY(i, 0.001, 0.999)
      }
    }
    if (i === 0)
      box(group, [(a + b) / 2, 0.923, d - 0.036], [b - a - 0.05, 0.057, 0.042], flour.cast)
    for (const x of [a + 0.06, b - 0.06])
      for (const z of [c + 0.06, d - 0.06]) box(group, [x, 0.4, z], [0.086, 0.8, 0.086], metal)
  }
  said('shop-noodle-bench')
  // The roller and its stock were laid out for the far wall. Turn them to face the aisle.
  const line = new T.Group()
  line.position.set(6.61, 0, -6.03)
  line.rotation.y = Math.PI
  group.add(line)
  const made = sections(line)
  roller(line, flour.cast, flour.steel)
  made('shop-noodle-roller')
  factoryStock(line, wood)
  said('shop-noodle-roller')
  const kneader=mixer(flour.cast,flour.steel)
  kneader.scale.setScalar(.88)
  kneader.position.set(5.04,.949,-2.62)
  group.add(kneader)
  said('shop-noodle-mixer')
  const handCut=cutter(new T.MeshStandardMaterial({color:'#466042'}),flour.steel)
  handCut.position.set(4.98,.9475,-2.06)
  group.add(handCut)
  said('shop-noodle-cutter')
  rearStock(group, wood, metal)
  said('shop-noodle-stock')
  workbench(group, flour.bench)
  said('shop-noodle-bench')
  const tray = new T.Group()
  tray.position.set(-.46, .415, .1)
  noodleTray(tray)
  tag(tray, 'shop-noodle-nests')
  scene.add(tray)
  accounts(group)
  said('shop-account-books')
  for (const [i, levels] of [8, 9, 7].entries()) {
    const bags = flourStack(levels, i + 2)
    bags.position.set(2.55 + i * .6, .07, stallWall + .24)
    group.add(bags)
    // A duckboard keeps the bottom sack off the wet floor.
    for (const dz of [-.13, 0, .13]) box(group, [2.55 + i * .6, .056, stallWall + .24 + dz], [.56, .022, .1], wood)
    for (const dx of [-.24, 0, .24]) box(group, [2.55 + i * .6 + dx, .023, stallWall + .24], [.05, .044, .36], wood)
  }
  spilt(group, stallWall)
  said('shop-flour-bags')
  const steam = steamer(5)
  steam.position.set(4.34, 0, stallWall + .29)
  group.add(steam)
  said('shop-noodle-steamer')
  const shelf = plankShelf(2.3, [{ y: 1.68, kind: 'noodles', stack: 3 }, { y: 2.02, kind: 'noodles', stack: 2 }], .2, 9)
  shelf.position.set(2.2, 0, stallWall + .062)
  group.add(shelf)
  said('shop-noodle-shelf')
  hangingNoodles(group)
  said('shop-drying-noodles')
  box(group, [3.32, 1.5, stallWall], [4.3, 2.88, .12], tile)
  said('shop-noodle-room')
  flourDust(group)
  box(group, [3.3, 2.62, -2.02], [1.28, 0.07, 0.13], unseen)
  const fitting = hungTube(1.24, tube * .7, .3)
  fitting.position.set(3.3, 2.61, -2.02)
  fitting.rotation.y = Math.PI / 2
  group.add(fitting)
  said('shop-tube-light')
  if (lamp) light(scene, [3.2, 2.12, -2.05], '#ffcd88', lamp, 3.9)
}

// Flour trodden and leaked round the foot of the stacks.
function spilt(group: T.Group, wall: number) {
  const map = canvasMap(256, 128, c => {
    const r = random(517)
    for (let i = 0; i < 900; i++) {
      const x = 128 + (r() + r() + r() - 1.5) * 80, y = 24 + r() * r() * 92, d = 1 + r() * r() * 9, g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, 'rgba(232,222,196,' + (.1 + r() * .35) + ')'); g.addColorStop(1, 'rgba(232,222,196,0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
  })
  const dust = new T.Mesh(new T.PlaneGeometry(2.1, .9), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  dust.rotation.x = -Math.PI / 2
  dust.position.set(3.15, .004, wall + .62)
  group.add(dust)
}

// Fresh noodles dry over bamboo poles above the machines.
function hangingNoodles(group: T.Group) {
  const r = random(93)
  for (const z of [-1.42, -1.2, -.98]) {
    rod(group, [2.1, 2.36, z], [4.3, 2.34, z], .012, '#9a7a42', 8)
    for (const x of [2.14, 4.26]) wire(group, [[x, 2.9, z], [x, 2.35, z]], .003, '#3b332a')
    for (let i = 0; i < 64; i++) {
      const x = 2.24 + i * .031 + r() * .008, drop = .3 + r() * .11, color = i % 4 ? '#e3c98e' : '#cfae6b'
      // Neighbours cling into hanks, so the ends gather and part instead of hanging like a comb.
      const lean = Math.sin(i * .9 + z * 7) * .02 + (r() - .5) * .014
      for (const side of [-1, 1]) {
        const bend: [number, number, number] = [x + lean * .3, 2.366 - drop * .55, z + side * (.024 + r() * .012)]
        rod(group, [x, 2.366, z], [x, 2.35, z + side * .016], .0028, color, 4)
        rod(group, [x, 2.35, z + side * .016], bend, .0026, color, 4)
        rod(group, bend, [x + lean, 2.366 - drop * (side < 0 ? 1 : .86 + r() * .1), z + side * (.012 + r() * .016)], .0024, color, 4)
      }
    }
  }
}

function prepSurface() {
  const canvas = document.createElement('canvas')
  const length = 1024, width = 256
  canvas.width = width
  canvas.height = length
  const ctx = canvas.getContext('2d')!
  const r = random(714)
  const edges = [0, 67, 148, 207, width]
  const tones = ['#8c6b48', '#aa8257', '#99734e', '#a78055']
  for (let board = 0; board < tones.length; board++) {
    const left = edges[board], right = edges[board + 1]
    ctx.fillStyle = tones[board]
    ctx.fillRect(left, 0, right - left, length)
    for (let i = 0; i < 180; i++) {
      const x = left + 2 + r() * (right - left - 4)
      const y = r() * length
      const run = 24 + r() * 290
      ctx.strokeStyle = r() < 0.55 ? '#533823' : '#dcc09a'
      ctx.globalAlpha = 0.04 + r() * 0.19
      ctx.lineWidth = 0.5 + r() * 1.3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo(x + r() * 4 - 2, y + run * 0.55, x, y + run)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    if (board === 0) continue
    ctx.strokeStyle = '#654831'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(left, 0)
    for (let y = 32; y <= length; y += 32) ctx.lineTo(left + r() * 1.6 - 0.8, y)
    ctx.stroke()
  }
  // Flour trails from the cutting board toward the working edge.
  for (let i = 0; i < 130; i++) {
    const x = 18 + r() * 105
    const y = 375 + (x - 60) * 0.38 + (r() + r() - 1) * 102
    const radius = 2 + r() * 13
    const dust = ctx.createRadialGradient(x, y, 0, x, y, radius)
    dust.addColorStop(0, 'rgba(225,207,170,0.27)')
    dust.addColorStop(1, 'rgba(225,207,170,0)')
    ctx.fillStyle = dust
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return new T.MeshLambertMaterial({ map: texture })
}

function roller(group: T.Group, cast: T.Material, steel: T.Material) {
  const iron = '#353732'
  box(group, [3.26, 0.968, -4.91], [1.07, 0.115, 0.66], cast)
  for (const x of [2.84, 3.68]) {
    box(group, [x, 1.235, -4.91], [0.145, 0.46, 0.59], cast)
    const rib = box(group, [x, 1.315, -4.98], [0.094, 0.24, 0.39], cast)
    rib.rotation.x = 0.24
    for (const y of [1.19, 1.37]) {
      box(group, [x, y, -4.75], [0.17, 0.159, 0.179], cast)
      rod(group, [x - 0.09, y, -4.75], [x + 0.09, y, -4.75], 0.063, steel, 16)
      for (const z of [-4.81, -4.69]) {
        rod(group, [x - 0.086, y + 0.05, z], [x + 0.086, y + 0.05, z], 0.014, iron, 6)
      }
    }
  }
  rod(group, [2.9, 1.37, -4.75], [3.62, 1.37, -4.75], 0.084, steel, 24)
  rod(group, [2.9, 1.19, -4.75], [3.62, 1.19, -4.75], 0.084, steel, 24)
  rod(group, [2.86, 1.48, -4.79], [3.65, 1.48, -4.79], 0.026, cast, 12)
  feedHopper(group, cast, steel)
  rod(group, [3.73, 1.37, -4.75], [3.91, 1.37, -4.75], 0.037, iron)
  const wheel = new T.Mesh(new T.TorusGeometry(0.146, 0.016, 8, 24), paint(iron))
  wheel.position.set(3.88, 1.37, -4.75)
  wheel.rotation.y = Math.PI / 2
  group.add(wheel)
  for (const angle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const y = 1.37 + Math.cos(angle) * 0.14
    const z = -4.75 + Math.sin(angle) * 0.14
    rod(group, [3.88, 1.37, -4.75], [3.88, y, z], 0.01, iron, 8)
  }
  rod(group, [3.88, 1.51, -4.75], [3.99, 1.51, -4.75], 0.019, '#74533a')
  const chute = box(group, [3.26, 1.06, -4.61], [0.76, 0.026, 0.23], steel)
  chute.rotation.x = 0.23
  const r = random(14)
  for (let i = 0; i < 37; i++) {
    const x = 2.975 + i * 0.015 + r() * 0.008
    wire(
      group,
      [
        [x, 1.28, -4.682],
        [x, 1.18, -4.645],
        [x + (r() - 0.5) * 0.026, 1.09, -4.57 - r() * 0.05],
      ],
      0.0027 + r() * 0.001,
      i % 3 === 0 ? '#c4a36b' : '#debf80',
    )
  }
}

function feedHopper(group: T.Group, cast: T.Material, steel: T.Material) {
  const upper: T.Vector3Tuple[] = [[2.83, 1.68, -4.85], [3.69, 1.68, -4.85],
    [3.69, 1.85, -5.22], [2.83, 1.85, -5.22]]
  const lower: T.Vector3Tuple[] = [[2.94, 1.43, -4.88], [3.58, 1.43, -4.88],
    [3.58, 1.48, -5.02], [2.94, 1.48, -5.02]]
  const points: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    points.push(...upper[i], ...upper[j], ...lower[i], ...lower[j])
    uv.push(0, 1, 1, 1, 0, 0, 1, 0)
    const a = i * 4
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    rod(group, upper[i], upper[j], 0.011, cast)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const sheet = steel.clone()
  sheet.side = T.DoubleSide
  group.add(new T.Mesh(geometry, sheet))
  box(group, [3.26, 1.444, -4.958], [0.66, 0.042, 0.146], cast)
  for (const x of [2.93, 3.59])
    rod(group, [x, 1.40, -5.15], [x, 1.66, -5.15], 0.031, cast)
}

function workbench(group: T.Group, bench: T.Material) {
  box(group, [5.04, 0.929, -2.62], [0.55, 0.04, 0.5], bench)
  box(group, [4.99, 0.929, -2.06], [0.49, 0.037, 0.37], '#767567')
  const bowl = new T.Mesh(
    new T.LatheGeometry(
      [
        new T.Vector2(0, 0),
        new T.Vector2(0.075, 0),
        new T.Vector2(0.109, 0.043),
        new T.Vector2(0.12, 0.1),
        new T.Vector2(0.112, 0.1),
        new T.Vector2(0.1, 0.045),
        new T.Vector2(0.066, 0.012),
        new T.Vector2(0, 0.012),
      ],
      20,
    ),
    paint('#8f9384'),
  )
  bowl.position.set(4.5, 0.911, -.95)
  group.add(bowl)
}
