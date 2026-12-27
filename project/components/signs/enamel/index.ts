import * as T from 'three'
import { canvasMap } from '../../../materials/surfaces'
import { random } from '../../../../engine/objects'

export function enamel(
  text: string,
  width: number,
  height: number,
  paper: string,
  ink: string,
  lit = 0,
  subtitle = '',
  scale = 1,
) {
  const vertical = height > width,
    r = random(text.charCodeAt(0)+text.length*137)
  const w = vertical ? 196 : 864,
    h = vertical ? 864 : 196
  const map = canvasMap(w*scale, h*scale, (c) => {
    c.save()
    c.scale(scale,scale)
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    c.strokeStyle = ink
    c.lineWidth = 5
    c.strokeRect(10, 10, w - 20, h - 20)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    const caption = !vertical && subtitle
    c.font =
      '900 ' + Math.min(caption ? 98 : 149, 740 / text.length) + 'px "Microsoft JhengHei", "PingFang TC", sans-serif'
    Array.from(text).forEach((ch, i) => {
      const d = 39 + (786 * (i + 0.5)) / text.length
      c.fillText(ch, vertical ? w / 2 : d, vertical ? d : caption ? 68 : h / 2)
    })
    if (caption) {
      c.fillRect(14, 119, w - 28, 64)
      c.fillStyle = paper
      c.font = '900 58px Arial, sans-serif'
      c.fillText(caption, w / 2, 154, w - 90)
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = r() < 0.5 ? '#321e0b55' : '#ede6c539'
      c.fillRect(r() * w, r() * h, 1 + r() * 2, r() * 3)
    }
    c.restore()
  }, true)
  const mat = new T.MeshLambertMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: lit,
    side: T.DoubleSide,
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), mat)
}

// Turn a flat enamel face into a pressed steel plate: a shallow dome, a rolled rim,
// domed screws and chips worn through to rust. The back sits `depth` metres behind the face.
export function pressed(face: ReturnType<typeof enamel>, depth: number, seed = 5) {
  const { width, height } = face.geometry.parameters, r = random(seed)
  const domed = new T.PlaneGeometry(width, height, 24, 8)
  const { position, uv } = domed.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1, v = uv.getY(i) * 2 - 1
    position.setZ(i, .006 * (1 - u ** 6) * (1 - v ** 6) + .0007 * Math.sin(u * 9 + seed) * (1 - v * v))
  }
  domed.computeVertexNormals()
  const map = (face.material as T.MeshLambertMaterial).map!
  const image = map.image as HTMLCanvasElement, c = image.getContext('2d')!
  const w = image.width, h = image.height
  const corners = [[.028, .11], [.972, .11], [.028, .89], [.972, .89]]
  const blot = (x: number, y: number, size: number, colour: string) => {
    c.fillStyle = colour
    c.beginPath()
    for (let a = 0; a < 6.3; a += .5) {
      const reach = size * (.55 + .8 * r())
      c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach)
    }
    c.fill()
  }
  const chip = (x: number, y: number, size: number) => {
    blot(x, y, size * 1.6, '#9a561f9a')
    blot(x, y, size, '#4a2a17')
    blot(x, y, size * .55, '#17120f')
  }
  // Rust weeps down from each fixing and creeps in from the foot.
  for (const [u, v] of corners) {
    const run = c.createLinearGradient(0, v * h, 0, v * h + h * .45)
    run.addColorStop(0, '#8a421690')
    run.addColorStop(1, '#8a421600')
    c.fillStyle = run
    c.fillRect(u * w - h * .022, v * h, h * .044, h * .45)
    chip(u * w, v * h, h * .05)
  }
  for (let i = 0; i < 34; i++) {
    const t = r(), side = i % 4
    chip(side < 2 ? t * w : (side - 2) * w, side < 2 ? side * h : t * h, h * (.01 + .04 * r() * r()))
  }
  for (let i = 0; i < 5; i++) chip((.1 + .8 * r()) * w, (.1 + .8 * r()) * h, h * (.008 + .012 * r()))
  map.needsUpdate = true
  const gloss = new T.MeshStandardMaterial({ map, roughness: .28, metalness: .05 })
  const g = new T.Group()
  g.add(new T.Mesh(domed, gloss))
  const rim = new T.MeshStandardMaterial({ color: '#3b2a20', roughness: .5, metalness: .4 })
  const head = new T.MeshStandardMaterial({ color: '#6d4a32', roughness: .45, metalness: .6 })
  const radius = .0045
  for (const [x, y, length, turn] of [[0, height / 2, width, Math.PI / 2], [0, -height / 2, width, Math.PI / 2],
    [width / 2, 0, height, 0], [-width / 2, 0, height, 0]]) {
    const edge = new T.Mesh(new T.CapsuleGeometry(radius, length, 3, 10), rim)
    edge.position.set(x, y, 0)
    edge.rotation.z = turn
    const wall = new T.Mesh(new T.BoxGeometry(turn ? width : .004, turn ? .004 : height, depth), rim)
    wall.position.set(x, y, -depth / 2)
    g.add(edge, wall)
  }
  for (const [u, v] of corners) {
    const screw = new T.Group()
    screw.position.set((u - .5) * width, (.5 - v) * height, .003)
    const cap = new T.Mesh(new T.SphereGeometry(.009, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), head)
    cap.rotation.x = Math.PI / 2
    cap.scale.y = .6
    const slot = new T.Mesh(new T.BoxGeometry(.013, .0022, .002), rim)
    slot.position.z = .0055
    slot.rotation.z = r() * 3
    screw.add(cap, slot)
    g.add(screw)
  }
  return g
}
