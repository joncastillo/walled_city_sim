import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The parts of the lit shop panel in the lane that are not its picture or its steel case. Metres, facing +Z.
// The face is .428 by 1.008. Behind the sign the window posts are at z = -.01 and the wall above at z = -.07.
const wide = .428, high = 1.008

// How far forward the acrylic stands at a point. It is trapped flat at its edges and has bowed and rippled
// from years of heat off the tubes, so a passing reflection bends across it.
function lie(x: number, y: number) {
  const held = (1 - (2 * x / wide) ** 8) * (1 - (2 * y / high) ** 8)
  return .033 + held * (.0012 + .0007 * Math.sin(y * 9.5 + x * 4) + .00035 * Math.sin(x * 37 - y * 6) * Math.sin(y * 23))
}

// A dull film of soot and grease that rain and a passing cloth have left unevenly. Bright is dull.
function film() {
  const map = canvasMap(128, 320, c => {
    const r = random(191)
    c.fillStyle = 'rgb(115,115,115)'; c.fillRect(0, 0, 128, 320)
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 320, R = 4 + r() * r() * 40, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(200,200,200,.4)' : 'rgba(70,70,70,.5)'); g.addColorStop(1, 'rgba(115,115,115,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(190,190,190,.3)'; c.fillRect(r() * 128, r() * 60, 1, 20 + r() * r() * 200) }
    const foot = c.createLinearGradient(0, 250, 0, 320)
    foot.addColorStop(0, 'rgba(200,200,200,0)'); foot.addColorStop(1, 'rgba(200,200,200,.8)')
    c.fillStyle = foot; c.fillRect(0, 250, 128, 70)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

export function acrylicFace(picture: T.Texture) {
  const shape = new T.PlaneGeometry(wide, high, 24, 56), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, lie(at.getX(i), at.getY(i)))
  shape.computeVertexNormals()
  // It glows by itself and keeps a soft shine.
  return new T.Mesh(shape, new T.MeshStandardMaterial({ map: picture, color: '#5a5048', roughness: .62,
    roughnessMap: film(), emissive: '#ffd9ac', emissiveMap: picture, emissiveIntensity: .24 }))
}

// A strip laid along a run of points on the face, standing `lift` clear of the acrylic.
function ribbon(o: T.Object3D, from: [number, number], to: [number, number], width: number, lift: number, material: T.Material) {
  const dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy)
  const shape = new T.PlaneGeometry(long, width, Math.max(2, Math.ceil(long / .008)), 1), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + long / 2, v = at.getY(i)
    const x = from[0] + (dx * u - dy * v) / long, y = from[1] + (dy * u + dx * v) / long
    at.setXYZ(i, x, y, lie(x, y) + lift)
  }
  shape.computeVertexNormals()
  o.add(new T.Mesh(shape, material))
}

// The crack in the lower corner and the brown parcel tape over it, where the picture has them.
// Positions are those of tools-project/signs/guide-lo-heung-chai.mjs, which draws 680 by 1600 pixels.
export function crackAndTape(o: T.Object3D) {
  const spot = (px: number, py: number): [number, number] => [(px / 680 - .5) * wide, (.5 - py / 1600) * high]
  // The broken edges catch the light as a hair-thin pale line.
  const edge = new T.MeshStandardMaterial({ color: '#e8c590', roughness: .12, transparent: true, opacity: .4, depthWrite: false })
  const crack = [[672, 1333], [622, 1362], [590, 1356], [548, 1412], [505, 1430], [480, 1492], [455, 1586]]
  crack.slice(1).forEach(([px, py], i) => ribbon(o, spot(crack[i][0], crack[i][1]), spot(px, py), .0009, .00025, edge))

  const creases = canvasMap(256, 64, c => {
    const r = random(192)
    c.fillStyle = '#7d5226'; c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,28,8,.35)' : 'rgba(214,166,104,.4)'
      c.beginPath(); c.ellipse(r() * 256, r() * 64, 2 + r() * 26, .6 + r() * 2.6, (r() - .5) * .9, 0, 7); c.fill()
    }
    c.fillStyle = 'rgba(40,22,8,.55)'; c.fillRect(0, 0, 256, 4); c.fillRect(0, 60, 256, 4)
  })
  const shape = new T.PlaneGeometry(.128, .034, 32, 6), at = shape.attributes.position, r = random(193)
  const torn = Array.from({ length: 14 }, () => (r() - .5) * .007)
  const [cx, cy] = spot(540, 1415), turn = -.72, cos = Math.cos(turn), sin = Math.sin(turn)
  for (let i = 0; i < at.count; i++) {
    let u = at.getX(i)
    const v = at.getY(i), end = u / .064, row = Math.round((v / .034 + .5) * 6)
    if (Math.abs(end) > .999) u += torn[row + (end > 0 ? 7 : 0)]
    const x = cx + u * cos - v * sin, y = cy + u * sin + v * cos
    // It has wrinkled, and one corner has let go.
    const loose = Math.max(0, end - .6) * Math.max(0, v / .017) * .007
    at.setXYZ(i, x, y, lie(x, y) + .0007 + .00035 * Math.abs(Math.sin(u * 170 + v * 90)) + loose)
  }
  shape.computeVertexNormals()
  o.add(new T.Mesh(shape, new T.MeshStandardMaterial({ map: creases, roughness: .24, transparent: true, opacity: .86,
    side: T.DoubleSide, emissive: '#ffb060', emissiveMap: creases, emissiveIntensity: .07 })))
}

// What holds the panel to the two window posts: four bent iron ears with coach screws, rust run down the posts
// from the lower pair, and rain held under the case.
export function panelFixings(o: T.Object3D) {
  const iron = '#4a3a2c', head = '#77604a', post = -.01
  for (const s of [-1, 1]) for (const y of [-.4, .4]) {
    box(o, [s * .251, y, post + .002], [.036, .03, .004], iron)
    box(o, [s * .2375, y, .002], [.004, .03, .024], iron)
    rod(o, [s * .255, y, post + .004], [s * .255, y, post + .009], .007, head, 6)
  }
  const stain = canvasMap(32, 192, c => {
    const r = random(83)
    for (let i = 0; i < 26; i++) {
      const x = 16 + (r() - .5) * r() * 26, long = 30 + r() * r() * 160
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(112,52,18,.6)'); run.addColorStop(1, 'rgba(112,52,18,0)')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 2.5, long)
    }
  })
  const run = new T.MeshStandardMaterial({ map: stain, roughness: .8, transparent: true, depthWrite: false })
  for (const s of [-1, 1]) {
    const mark = new T.Mesh(new T.PlaneGeometry(.022, .14), run)
    mark.position.set(s * .256, -.485, post + .0006)
    o.add(mark)
  }
  const water = new T.MeshPhongMaterial({ color: '#8a9290', transparent: true, opacity: .5, shininess: 120,
    specular: '#e8d8b8', depthWrite: false })
  const r = random(37)
  for (let i = 0; i < 7; i++) {
    const bead = new T.Mesh(new T.SphereGeometry(.0024 + r() * .0016, 8, 6), water)
    bead.scale.y = 1.4
    bead.position.set((i - 3 + r() - .5) * .058, -.5295, .012 + r() * .028)
    o.add(bead)
  }
}

// The joint box on the wall behind, and the cable clipped up from it to where it passes into the wall.
export function leadIn(o: T.Object3D) {
  const plastic = '#56564c', lid = '#626258', screw = '#8a7458', cable = '#191714', clip = '#7d7a6e'
  box(o, [.17, .705, -.0583], [.07, .075, .022], plastic)
  box(o, [.17, .705, -.0466], [.058, .063, .002], lid)
  for (const x of [-.022, .022]) rod(o, [.17 + x, .705, -.046], [.17 + x, .705, -.0442], .004, screw, 8)
  // Screwed glands where the cable goes in and comes out.
  for (const [from, to] of [[.659, .6685], [.7415, .751]]) rod(o, [.17, from, -.06], [.17, to, -.06], .0095, cable, 8)
  wire(o, [[.17, .746, -.061], [.175, .84, -.0625], [.171, .925, -.0625], [.19, .955, -.061], [.19, .988, -.058],
    [.171, 1.002, -.055]], .006, cable)
  for (const [x, y] of [[.175, .84], [.171, .918]]) {
    box(o, [x, y, -.0553], [.026, .008, .002], clip)
    for (const s of [-1, 1]) box(o, [x + s * .0105, y, -.0628], [.005, .008, .013], clip)
  }
  // A short sleeve through the render, packed round with cement.
  rod(o, [.168, 1.002, -.0695], [.168, 1.002, -.052], .011, '#7a766a', 12)
  rod(o, [.168, 1.002, -.0697], [.168, 1.002, -.0665], .022, '#8d877a', 9)
}
