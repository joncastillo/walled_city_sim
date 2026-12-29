import { T, canvasMap, place, random } from './kit'

// Inferred stock. Leave the print unlettered as the packet brands are unknown.
function wrapper(color: string, variant: number) {
  const map = canvasMap(128, 64, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 128, 64)
    c.fillStyle = '#ecdfba'
    for (const x of [12, 17, 108, 113]) c.fillRect(x, 0, 2, 64)
    for (const y of [16, 48]) {
      c.beginPath()
      c.ellipse(64, y, 28, 9, variant % 2 ? -.14 : .12, 0, 2 * Math.PI)
      c.fill()
      c.strokeStyle = color
      c.lineWidth = 2
      c.beginPath()
      for (let x = 46; x <= 82; x++) c.lineTo(x, y + 2 * Math.sin(x * .36 + variant))
      c.stroke()
    }
    c.fillStyle = '#311f1944'
    for (let x = 1; x < 10; x += 2) {
      c.fillRect(x, 0, 1, 64)
      c.fillRect(127 - x, 0, 1, 64)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .34 })
}

// Cross sections in mm. The film flattens into two pleated heat seals.
function packet(seed: number) {
  const r = random(seed), vertices: number[] = [], uv: number[] = [], indices: number[] = []
  const sections = [
    [-64, 23, .6], [-55, 23, .8], [-50, 22, 5], [-43, 20, 10],
    [-25, 20, 10], [0, 20, 10], [26, 20, 10], [42, 20, 10],
    [51, 22, 4], [55, 23, .8], [64, 23, .6],
  ]
  const n = 20
  for (const [j, [x, width, height]] of sections.entries()) {
    for (let i = 0; i <= n; i++) {
      const a = (i % n) * Math.PI * 2 / n
      const curve = (v: number) => Math.sign(v) * Math.abs(v) ** .55
      const z = width * curve(-Math.cos(a))
      const fold = Math.sin(z * .8 + seed) * (height < 10 ? 1.1 : .25)
      const y = height * curve(Math.sin(a)) + fold + (height === 10 && i % n ? r() - .5 : 0)
      vertices.push(x / 1000, y / 1000, z / 1000)
      uv.push(.5 + x / 128, i / n)
      if (j && i) {
        const d = j * (n + 1) + i, b = d - n - 1
        indices.push(b - 1, d - 1, b, b, d - 1, d)
      }
    }
  }
  for (let i = 0; i < n / 2; i++) {
    const end = (sections.length - 1) * (n + 1)
    const a = i, b = n - i
    if (i < n / 2 - 1) indices.push(a, a + 1, b - 1, end + a, end + b - 1, end + a + 1)
    if (i) indices.push(a, b - 1, b, end + a, end + b, end + b - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices.reverse())
  geo.computeVertexNormals()
  return geo
}

export function frozenStock(g: T.Group) {
  const r = random(3307), bags = [3, 7, 11].map(packet)
  const wraps = ['#a64936', '#bb8228', '#47648c', '#478270', '#985467'].map(wrapper)
  const paper = new T.MeshStandardMaterial({ color: '#ded6bd', roughness: .65 })
  const cup = new T.CylinderGeometry(.027, .021, .043, 18)
  const lid = new T.CylinderGeometry(.028, .028, .003, 18)
  // Each pocket is 144 by 68 mm. Even at full yaw the film stays inside it.
  for (let row = -3; row <= 3; row++) for (let col = 0; col < 4; col++) {
    const x = (col - 1.5) * .144, z = row * .068
    const pick = () => wraps[Math.floor(r() * wraps.length)]
    if (r() < .22) {
      for (const dx of [-.032, .032]) {
        place(g, new T.Mesh(cup, pick()), x + dx, .766, z, r() * 6)
        place(g, new T.Mesh(lid, paper), x + dx, .7892, z)
      }
    } else {
      for (const y of [.7553, .777]) {
        const bag = new T.Mesh(bags[Math.floor(r() * bags.length)], pick())
        place(g, bag, x + (r() - .5) * .008, y, z + (r() - .5) * .005, (r() - .5) * .24)
      }
    }
  }
}
