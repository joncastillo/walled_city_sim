import * as T from 'three'
import { serviceCourt } from './service-court'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Past the walking boundary, use one facade texture per block to limit geometry on phones.
function tenement(seed: number, floors: number) {
  const r = random(seed)
  const map = canvasMap(512, floors * 112, (c) => {
    const height = c.canvas.height
    c.fillStyle = ['#8b8270', '#9b9d94', '#77786c', '#5d6257'][seed % 4]
    c.fillRect(0, 0, 512, height)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = r() > 0.6 ? '#efe6c80d' : '#110c0814'
      c.fillRect(r() * 512, r() * height, r() * 12, 18 + r() * 158)
    }
    for (let i = 0; i < floors; i++) {
      const y = i * 112
      c.fillStyle = '#19191180'
      c.fillRect(0, y, 512, 6)
      for (let j = 0; j < 4; j++) {
        const x = j * 128 + 7
        c.fillStyle = '#161c1c'
        c.fillRect(x, y + 23, 110, 63)
        for (let k = 0; k < 4; k++) {
          c.fillStyle = r() < 0.09 ? '#dab884' : r() < 0.6 ? '#435157' : '#252c2a'
          c.fillRect(x + k * 26 + 4, y + 26, 24, 56)
        }
        if (r() < 0.4) {
          c.fillStyle = '#32332f'
          c.fillRect(x + 16, y + 71, 40, 29)
          c.fillStyle = '#bab6a7'
          c.fillRect(x + 19, y + 68, 37, 25)
        }
        if (r() < 0.47) {
          c.fillStyle = '#1e2825'
          for (let k = 0; k < 12; k++) c.fillRect(x + k * 9, y + 21, 2, 68)
        }
      }
    }
    c.fillStyle = '#282724'
    c.fillRect(0, height - 99, 512, 99)
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#a48869', '#826655', '#595e4e', '#ab804f'][j]
      c.fillRect(j * 128 + 3, height - 110, 121, 22)
    }
  })
  return new T.MeshLambertMaterial({ map })
}

export function distantStreet(g: T.Group) {
  serviceCourt(g)
  for (const side of [-1, 1]) {
    for (const [i, floors] of [8, 6, 9, 5].entries()) {
      if (side<0 && i===0) continue
      const h = floors * 2.78
      const block = new T.Mesh(new T.BoxGeometry(12.4, h, 11), tenement(40 + side * 5 + i, floors))
      block.position.set(side * (23.46 + 12.4 * i), h / 2, 5.8 + i * 0.63)
      g.add(block)
    }
    const corner = new T.Mesh(new T.BoxGeometry(21,16.8,12),tenement(85+side,6))
    corner.position.set(side*37.6,8.4,-19.6)
    g.add(corner)
    const end = new T.Mesh(new T.BoxGeometry(13, 20.8, 26), tenement(68 + side, 7))
    end.position.set(side * 52, 10.4, -11)
    end.rotation.y = side * 0.31
    g.add(end)
    const road = new T.Mesh(new T.PlaneGeometry(28, 25), new T.MeshLambertMaterial({ color: '#585650' }))
    road.rotation.x = -Math.PI / 2
    road.position.set(43 * side, 0, -12.5)
    g.add(road)
  }
}
