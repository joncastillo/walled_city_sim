// The shell of the packing shop, after P36: a pale limewashed wall, a dark patched plank wall with a ladder
// against it, a shut door at the far end, stacked cartons and a wet littered floor. The joinery, matting,
// litter and fittings are inferred.
import { T, box, rod, plaster, place, random, canvasMap, wire, bag, basket, glow } from './kit'
import { packingBoards } from './packing-boards'
import { limewash } from './rice-room'
import { grimy } from './flour-wear'
import { concreteFloor } from '../../../../materials/concrete'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { rushMat, floorLitter, MAT_TOP } from './packing-litter'

export const RIGHT = .7, LEFT = -1.45, FAR = -4.6

// Card with its wear, its fibre, a strip of paper tape and stencilled marks. The marks are inferred.
// The front of a carton is half as wide as its side, so it is painted narrow to keep the lettering true.
function cartonFace(tone: string, seed: number, front: boolean) {
  const worn = grimy(tone, seed, { dirt: 1.1, flour: 0 }).map!.image as CanvasImageSource, w = front ? 128 : 256
  return new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(w, 224, c => {
    const s = random(seed)
    c.drawImage(worn, 0, 0, w, 224)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 2 ? '#3a281420' : '#f2dcb020'
      c.fillRect(s() * w, s() * 224, 1 + s() * 7, 1)
    }
    c.fillStyle = '#c9b48a99'
    c.fillRect(w / 2 - 22, 0, 44, 224)
    c.strokeStyle = '#3a2c1c'
    c.lineWidth = 3
    c.strokeRect(20, 128, 72, 66)
    c.fillStyle = '#3a2c1c'
    c.textAlign = 'center'
    c.font = '900 27px "Microsoft JhengHei", "PingFang TC", serif'
    c.fillText('\u{98df}\u{54c1}', 56, 160)
    c.font = 'bold 15px Arial'
    c.fillText('HONG KONG', 56, 184, 68)
    // Arrows for this way up: beside the stamp on a side, above it on the front.
    const foot = front ? 108 : 190
    for (const x of front ? [46, 82] : [182, 214]) { c.beginPath(); c.moveTo(x, foot); c.lineTo(x, foot - 50); c.moveTo(x - 10, foot - 36); c.lineTo(x, foot - 52); c.lineTo(x + 10, foot - 36); c.stroke() }
    c.fillStyle = '#00000030'
    c.fillRect(0, 0, w, 5)
    c.fillRect(0, 219, w, 5)
  }) })
}

// The limewash over the boards, seen above them: browned by cooking smoke under the ceiling, streaked where the
// floor above leaks, and patched with newer render. Inferred.
function smokedWash(length: number) {
  const wash = limewash(length, '#978e76', 37), under = wash.map!.image as HTMLCanvasElement
  const relief = (wash.bumpMap!.image as HTMLCanvasElement).getContext('2d')!
  wash.map = canvasMap(under.width, under.height, c => {
    const r = random(371), W = c.canvas.width, H = c.canvas.height, m = H / 2.6
    c.drawImage(under, 0, 0, W, H)
    // Newer render trowelled over old holes, paler or greyer than the wash round it, with a hard ragged edge.
    for (let i = 0; i < 11; i++) {
      const x = r() * W, y = m * (.25 + r() * .7), rx = m * (.07 + r() * .16), ry = m * (.05 + r() * .11)
      const outline = new Path2D()
      let reach = 1
      for (let k = 0; k < 88; k++) {
        const a = k / 88 * Math.PI * 2
        reach = T.MathUtils.clamp(reach + (r() - .5) * .23, .55, 1.15)
        const d = reach * (.88 + r() * .16)
        outline.lineTo(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d)
      }
      outline.closePath()
      // The same broken lip catches light in the bump map. Keep the old brush grain through the skim.
      for (const layer of [c, relief]) {
        layer.save()
        layer.lineWidth = Math.max(1, m * .005)
        layer.strokeStyle = layer === c ? '#55463180' : '#454545ac'
        layer.stroke(outline)
        layer.clip(outline)
        layer.fillStyle = layer === c ? ['#d6cdb590', '#605d5390', '#bbb5a490'][i % 3] : '#c8c8c880'
        layer.fill(outline)
      }
      for (let j = 0; j < 260; j++) {
        const px = x + (r() * 2 - 1) * rx, py = y + (r() * 2 - 1) * ry
        const size = Math.max(1, m * .004 * r())
        c.fillStyle = j % 3 ? '#493b2950' : '#fff9db60'
        relief.fillStyle = j % 3 ? '#30303080' : '#eeeeee80'
        c.fillRect(px, py, size, size)
        relief.fillRect(px, py, size, size)
      }
      c.restore()
      relief.restore()
    }
    const smoke = c.createLinearGradient(0, 0, 0, m * .75)
    smoke.addColorStop(0, '#140c04e0')
    smoke.addColorStop(.45, '#2a1a0880')
    smoke.addColorStop(1, '#2a1a0800')
    c.fillStyle = smoke
    c.fillRect(0, 0, W, m * .75)
    // Leaks: a brown edge round a paler run.
    for (let i = 0; i < 34; i++) {
      const x = r() * W, long = m * (.2 + r() * .9), wide = m * (.008 + r() * .035)
      for (const [dx, w, tone] of [[0, wide, '#3a220c'], [wide * .2, wide * .6, '#8a7450']] as const) {
        const run = c.createLinearGradient(0, 0, 0, long)
        run.addColorStop(0, tone + '70')
        run.addColorStop(.85, tone + '34')
        run.addColorStop(1, tone + '00')
        c.fillStyle = run
        c.beginPath()
        for (let side = 0; side < 2; side++) {
          for (let k = 0; k <= 32; k++) {
            const t = side ? 1 - k / 32 : k / 32
            const bend = wide * .24 * Math.sin(14 * t + i)
            c.lineTo(x + bend + (dx + w * side) * (1 - t * .83), t * long)
          }
        }
        c.fill()
      }
    }
  })
  return wash
}

// A cable run high on the wall: porcelain cleats, a second slack lead and a round junction box.
function wiring(g: T.Object3D) {
  const porcelain = glossy({ color: '#c8c2ac' }, .35), black = glossy({ color: '#17130e' }, .2)
  const x = LEFT + .014, sag = (z: number) => 2.45 + .012 * Math.sin(z * 2.9)
  const run: [number, number, number][] = []
  for (let z = -.3; z > -3.81; z -= .175) run.push([x, sag(z) - (Math.round((-.3 - z) / .175) % 3 ? .014 : 0), z])
  wire(g, run, .0055, black)
  for (let i = 0; i < run.length; i += 3) {
    const [, y, z] = run[i]
    box(g, [LEFT + .006, y, z], [.01, .024, .05], porcelain)
    for (const dz of [-.017, .017]) rod(g, [LEFT + .011, y, z + dz], [LEFT + .022, y, z + dz], .0045, aged('#4a3a2c'), 6)
  }
  rod(g, [LEFT + .002, 2.45, -2.4], [LEFT + .03, 2.45, -2.4], .042, glossy({ color: '#2a1c12' }, .4), 20)
  rod(g, [LEFT + .03, 2.45, -2.4], [LEFT + .036, 2.45, -2.4], .028, porcelain, 20)
  wire(g, [[x, 2.42, -2.4], [LEFT + .02, 2.2, -2.36], [LEFT + .012, 2.02, -2.43], [LEFT + .014, 1.86, -2.4]], .0045, black)
}

function partition(g: T.Object3D) {
  packingBoards(g, LEFT)
  // Cords, a coil of twine and two work cloths on nails.
  for (let i = 0; i < 7; i++) {
    const s = random(i + 2900), z = -.8 - s() * 3
    wire(g, [[LEFT + .06, 2.45, z], [LEFT + .1 + s() * .08, 1.6 + s() * .5, z + (s() - .5) * .5], [LEFT + .07, 1.0 + s() * .6, z + (s() - .5) * .8]], .004, '#141008')
  }
  const twine = glossy({ color: '#7a6844' }, .05)
  for (let i = 0; i < 5; i++) place(g, new T.Mesh(new T.TorusGeometry(.09 + i * .004, .006, 6, 28), twine), LEFT + .06 + i * .006, 1.62 - i * .006, -1.7, Math.PI / 2 + (i - 2) * .06)
  for (const [z, tone, seed] of [[-.62, '#565242', 4], [-3.05, '#4a352a', 9]] as const) {
    const cloth = new T.PlaneGeometry(.26, .52, 24, 20), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / .26, down = .5 - at.getY(i) / .52
      // Gathered on the nail, falling into folds that open towards the hem.
      at.setXYZ(i, u * .26 * (.18 + .82 * Math.sqrt(down)), at.getY(i) - .012 * Math.sin(u * 17 + seed) * down, (.008 + .03 * down) * Math.sin(u * 19 + seed + down * 2))
    }
    cloth.computeVertexNormals()
    place(g, new T.Mesh(cloth, new T.MeshStandardMaterial({ color: tone, roughness: .96, side: T.DoubleSide })), LEFT + .1, 1.3, z, Math.PI / 2)
    rod(g, [LEFT + .03, 1.56, z], [LEFT + .11, 1.57, z], .006, aged('#4a3a2c'), 6)
  }
}

// A bamboo ladder leaning on the partition, its rungs lashed with cord.
function ladder(g: T.Object3D) {
  const bamboo = glossy({ color: '#8a6a38' }, .25), node = glossy({ color: '#4a3418' }, .2), cord = glossy({ color: '#2c2418' }, .05)
  for (const z of [-2.55, -2.95]) {
    rod(g, [-.98, 0, z], [-1.38, 2.2, z], .026, bamboo, 12)
    for (let y = .16; y < 2.1; y += .37) rod(g, [-.98 - .4 * y / 2.2, y, z], [-.98 - .4 * (y + .014) / 2.2, y + .014, z], .03, node, 12)
  }
  for (let i = 1; i < 7; i++) {
    const y = i * .31, x = -.98 - .4 * y / 2.2
    rod(g, [x, y, -2.5], [x, y, -3.0], .017, bamboo, 10)
    for (const z of [-2.55, -2.95]) for (const e of [-.01, .012]) place(g, new T.Mesh(new T.TorusGeometry(.029, .004, 5, 14), cord), x, y + e, z).rotation.x = Math.PI / 2
  }
}

export function packingRoom(g: T.Group) {
  const floor = concreteFloor()
  floor.color.set('#5c554a')
  floor.roughness = .3
  const long = -FAR + .8, mid = FAR / 2 + .3
  box(g, [(LEFT + RIGHT) / 2, -.05, mid], [RIGHT - LEFT + .2, .1, long], floor)
  box(g, [RIGHT + .06, 1.3, mid], [.12, 2.6, long], limewash(long, '#aaa595', 36))
  box(g, [LEFT - .06, 1.3, mid], [.12, 2.6, long], smokedWash(long))
  wiring(g)
  box(g, [(LEFT + RIGHT) / 2, 2.62, mid], [RIGHT - LEFT + .2, .06, long], plaster('#1c1a14', 39, 2))
  partition(g)
  ladder(g)

  // The mat down the middle, a timber box, the basket and the litter.
  g.add(rushMat())
  box(g, [-1.2, .16, -1.9], [.3, .32, .34], reclaimed(5))
  for (const y of [.03, .29]) box(g, [-1.045, y, -1.9], [.012, .035, .35], reclaimed(1))
  place(g, basket(.2, .3), -1.15, 0, -3.5)
  // A basket on a low box beside each packer's stool, for the finished bags. The first stands on the mat.
  for (const [x, z, foot] of [[-.243, -1.338, MAT_TOP], [-.043, -2.58, .002]]) {
    box(g, [x, foot + .09, z], [.19, .18, .19], reclaimed(1))
    place(g, basket(.11, .17), x, foot + .182, z)
  }
  floorLitter(g)

  // A pale pipe down the right wall on saddles, and the old cable along it.
  const pipe = glossy({ color: '#b4b0a0' }, .25)
  rod(g, [.65, 0, -3.35], [.65, 2.6, -3.35], .032, pipe, 14)
  for (const y of [.4, 1.3, 2.2]) {
    rod(g, [.65, y - .012, -3.35], [.65, y + .012, -3.35], .037, aged('#5a4a38'), 14)
    box(g, [.688, y, -3.35], [.02, .024, .11], aged('#5a4a38'))
  }
  rod(g, [RIGHT - .006, 1.04, -1.22], [RIGHT - .006, .95, -3.3], .005, '#4a3a2a', 6)

  // Cartons stacked at the far end, taped and scuffed, with a red bag on top.
  const r = random(377), cards = ['#9a7a4a', '#b09068', '#7a6040'].map((tone, i) => {
    const side = cartonFace(tone, 371 + i, false)
    return [side, side, side, side, cartonFace(tone, 371 + i, true), side]
  })
  // Three stacks side by side, each turned a little, with a finger of air so that no two cut into each other.
  for (let i = 0; i < 9; i++) {
    const column = i % 3, level = Math.floor(i / 3)
    const carton = box(g, [.2 + column * .178 + (r() - .5) * .008, .13 + level * .2585, -3.9 - r() * .12 - column * .05], [.15 + r() * .012, .258, .3], '#9a7a4a')
    ;(carton as T.Mesh).material = cards[(i + level) % 3]
    carton.rotation.y = (r() - .5) * .07
  }
  bag(g, .31, .777, -3.96, .11, .22, '#8d2f2a', 77)

  // The bare bulb at the far end in its bakelite holder.
  wire(g, [[.05, 2.6, -3.55], [.065, 2.2, -3.55], [.05, 1.86, -3.55]], .004, '#17130e')
  rod(g, [.05, 1.815, -3.55], [.05, 1.875, -3.55], .022, glossy({ color: '#231810' }, .3), 14)
  place(g, new T.Mesh(new T.SphereGeometry(.036, 18, 14), glow('#ffd58a', 3.5)), .05, 1.78, -3.55).scale.y = 1.2
}
