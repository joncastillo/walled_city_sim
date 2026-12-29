import * as T from 'three'
import { candle } from '../../../../components/household/candle'
import { sparks } from '../../../../components/electrical/sparks'
import { nameTag } from '../../../../components/signs/name-tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { tag as narrated } from '../../../../../engine/tag'

// Story: Uncle Keung's meter, on the wall beside the lane sink, has failed, so he trades by candlelight.
// The meter street.ts hangs there, and the point before its lid where the arc jumps.
const meter = { x: 1.405, y: 1.75, z: 4.38 }
const stands: [number, number, number, number][] = [[3.235, .888, 1.375, .12], [3.83, .888, 1.265, .075], [.925, .85, 1.54, .1]]

// What the hot metal can land on or strike, as boxes in the arc's own frame.
function solids(arcAt: T.Vector3) {
  // From a box in the meter's frame.
  const near = (x: number[], y: number[], z: number[]) =>
    new T.Box3(new T.Vector3(x[0], y[0], z[0]).sub(arcAt), new T.Vector3(x[1], y[1], z[1]).sub(arcAt))
  // From a box in the lane's frame.
  const lane = (x: number[], y: number[], z: number[]) =>
    near([z[0] - meter.z, z[1] - meter.z], [y[0] - meter.y, y[1] - meter.y], [meter.x - x[1], meter.x - x[0]])
  return [
    near([-.148, .148], [-.202, .202], [-.099, .075]), // meter case and louvres
    near([-.12, .12], [.01, .17], [.05, .14]), // dial hood
    near([-.075, .075], [-.314, -.236], [-.07, .096]), // fuse carriers
    near([.029, .06], [-.049, .001], [.06, .104]), // curled return sleeve
    // The wash basin: the bowl's floor and its four walls, so a spark can drop into it.
    lane([1.05, 1.43], [.57, .645], [3.17, 3.87]),
    lane([.986, 1.05], [.58, .834], [3.1, 3.94]),
    lane([1.43, 1.494], [.58, .834], [3.1, 3.94]),
    lane([1.05, 1.43], [.58, .834], [3.1, 3.17]),
    lane([1.05, 1.43], [.58, .834], [3.87, 3.94]),
    lane([1.35, 1.5], [.815, 1.03], [3.64, 3.74]), // basin tap
    // The riser projects 42 mm from the pier. Allow for its wider sockets and clamps.
    lane([1.33, 1.49], [0, 3.26], [4.63, 4.81]),
    lane([1.244, 1.332], [0, 3.33], [4.676, 4.764]),
    lane([1.2, 1.38], [0, .06], [4.632, 4.808]), // mortar foot
    lane([1.5, 1.7], [0, 3.4], [2.5, 6]), // wall
  ].map(box => box.expandByScalar(.002))
}

// Soot, densest just above the arc: on the lid, on the lip of the hood and as a film up the dial glass.
function soot(meter: T.Group) {
  const smoke = (seed: number, strength: number) => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1,
    map: canvasMap(256, 128, c => {
      const r = random(seed)
      for (let i = 0; i < 150; i++) {
        const up = r() ** 1.6, x = 128 + (r() - .5) * (60 + up * 170), y = 118 - up * 100, size = 5 + r() * 16
        const puff = c.createRadialGradient(x, y, 0, x, y, size)
        puff.addColorStop(0, `rgba(6,4,3,${strength * (1 - up * .7)})`)
        puff.addColorStop(1, 'rgba(6,4,3,0)')
        c.fillStyle = puff
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    }) })
  // Each sheet lies just clear of the face it stains.
  const lid = new T.Mesh(new T.PlaneGeometry(.2, .025), smoke(41, .5))
  lid.position.set(0, -.004, .0614)
  const lip = new T.Mesh(new T.PlaneGeometry(.12, .0075), smoke(43, .6))
  lip.position.set(-.008, .02375, .1246)
  // The glass is bowed, so the film is bowed with it.
  const bowed = new T.PlaneGeometry(.154, .094, 8, 1), p = bowed.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, .009 * (1 - (p.getX(i) / .077) ** 2))
  bowed.computeVertexNormals()
  const film = new T.Mesh(bowed, smoke(47, .32))
  film.position.set(0, .085, .1317)
  meter.add(lid, lip, film)
}

export function powerCut(scene: T.Scene) {
  const candles = stands.map(([x, y, z, height], i) => {
    const one = candle(height, i + 1, [.82, .56, .38][i])
    one.model.position.set(x, y, z)
    scene.add(narrated(one.model, 'candle'))
    return one
  })
  // Everything burnt is placed on the meter itself, in the meter's frame: +x along the lane, +z out of its face.
  const burnt = new T.Group()
  burnt.position.set(meter.x, meter.y, meter.z)
  burnt.rotation.y = -Math.PI / 2
  scene.add(burnt)
  soot(burnt)
  // The failed wires have burnt out through the lid: charred sleeves with the bare copper showing at the ends.
  const sleeve = new T.MeshStandardMaterial({ color: '#141110', roughness: .8 }), copper = new T.MeshStandardMaterial({ color: '#b9703a', metalness: .8, roughness: .35 })
  const hole = new T.MeshStandardMaterial({ color: '#030202', roughness: 1 })
  // An ember still glows in each burnt end.
  const ember = new T.MeshBasicMaterial({ color: '#ff6a1a' })
  const tips: T.Vector3[] = []
  const runs = [
    [[-.034, -.006, .0645], [-.038, -.008, .08], [-.018, -.012, .09]],
    [[.034, -.006, .0645], [.044, -.008, .082], [.052, -.032, .094], [.036, -.042, .097]],
  ]
  for (const [i, run] of runs.entries()) {
    const path = new T.CatmullRomCurve3(run.map(v => new T.Vector3(...v)))
    burnt.add(new T.Mesh(new T.TubeGeometry(path, 20, .0062, 9), sleeve))
    const burn = new T.Mesh(new T.CircleGeometry(.012, 14), hole)
    burn.position.set(run[0][0], run[0][1], .0618)
    burnt.add(burn)
    const end = path.getPoint(1), along = path.getTangent(1)
    const cut = new T.Mesh(new T.CircleGeometry(.0062, 9), sleeve)
    cut.position.copy(end)
    cut.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), along)
    burnt.add(cut)
    // Splay the strands from separate points on the cut face. The longest pair feeds the arc.
    const across = new T.Vector3(-along.y, along.x, 0).normalize()
    const outward = new T.Vector3().crossVectors(along, across)
    for (let k = 0; k < 4; k++) {
      const offset = across.clone().multiplyScalar(k % 2 ? .002 : -.002).addScaledVector(outward, k < 2 ? -.002 : .002)
      const root = end.clone().add(offset)
      const strand = along.clone().addScaledVector(offset, 85).normalize()
      const length = [.012, .016, .021, .014][k]
      const wire = new T.Mesh(new T.CylinderGeometry(.00065, .0009, length, 7), copper)
      wire.position.copy(root).addScaledVector(strand, length / 2)
      wire.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), strand)
      if (k === 2) tips.push(root.addScaledVector(strand, length))
      wire.name = 'strand-' + i
      burnt.add(wire)
    }
    const glow = new T.Mesh(new T.SphereGeometry(.0013, 8, 6), ember)
    glow.position.copy(tips[i])
    burnt.add(glow)
  }
  const [arcAt, returnTip] = tips
  const gap = returnTip.clone().sub(arcAt)
  const fault = sparks(70, 5, meter.y + arcAt.y - .006, solids(arcAt), gap)
  fault.model.position.copy(arcAt)
  burnt.add(fault.model)
  // Beads of melted metal have run down and set on the lid and the slats below the fault.
  const bead = new T.MeshStandardMaterial({ color: '#8a8478', metalness: .9, roughness: .3 })
  for (const [x, y, face, size] of [[.01, -.013, .061, .0028], [.012, -.049, .0745, .0045], [.016, -.075, .0745, .0032],
    [.008, -.101, .0745, .0055], [-.006, -.076, .0745, .0025]]) {
    const drop = new T.Mesh(new T.SphereGeometry(size, 8, 6), bead)
    drop.position.set(x, y, face + size * .7)
    drop.scale.set(1, 1.5, .7)
    burnt.add(drop)
  }
  const tag = nameTag('\u{5f37}\u{8a18}')
  tag.position.set(.02, -.17, .067)
  tag.rotation.z = -.08
  burnt.add(narrated(tag, 'shop-meter-tag'))
  // Uncle Keung's main candle has gone out. keung/ lights it again.
  candles[0].burning(0)
  return Object.assign((time: number) => {
    for (const one of candles) one.flicker(time)
    return fault.update(time)
  }, { dead: candles[0] })
}
