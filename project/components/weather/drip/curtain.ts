import * as T from 'three'
import type { XYZ } from '../../../../engine/objects'

// Water pouring off the edge of a metal sheet in heavy rain: separate threads first, then a small ragged waterfall.
// The Unreal client builds the same shape from the same edge (Sky/FallingWater.cpp). Keep the numbers together.
export const curtain = {
  starts: .3, full: .85, // The rain at which the first threads run, and at which the whole edge pours.
  push: .14,             // How fast the water leaves the lip, in metres a second.
  wide: .5, tall: .4,    // What one picture covers: metres along the edge, and seconds of falling.
}
const gravity = 9.81, rows = 24, size = 256

// How strongly the water runs: a few threads, and the sheet that closes the gaps between them.
export function curtainFlow(rain: number) {
  const flow = T.MathUtils.clamp((rain - curtain.starts) / (curtain.full - curtain.starts), 0, 1)
  return { threads: Math.min(1, flow * 2.5), sheet: T.MathUtils.smoothstep(flow, .25, 1) }
}

// The fall as a ribbon from the edge to the ground. V counts the seconds since the water left the lip, so a picture
// that slides evenly along V falls as water does: slow at the lip, then faster and drawn out longer.
export function curtainShape(edge: XYZ[], ground = 0) {
  const position: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  let along = 0
  edge.forEach(([x, y, z], i) => {
    const before = edge[Math.max(0, i - 1)], after = edge[Math.min(edge.length - 1, i + 1)]
    along += Math.hypot(x - before[0], z - before[2])
    // Away from the sheet, level, at a right angle to its edge.
    const dx = after[0] - before[0], dz = after[2] - before[2], far = Math.hypot(dx, dz) || 1
    const fall = Math.sqrt(2 * (y - ground) / gravity)
    // Both ends of the edge run thin, and the foot is lost in its own spray.
    const side = Math.min(1, i / 1.5, (edge.length - 1 - i) / 1.5)
    for (let row = 0; row <= rows; row++) {
      const t = fall * row / rows
      position.push(x - dz / far * curtain.push * t, y - gravity / 2 * t * t, z + dx / far * curtain.push * t)
      uv.push(along / curtain.wide, -t / curtain.tall)
      colour.push(1, 1, 1, side * (1 - .45 * row / rows) * Math.min(1, (rows - row) / 2))
      if (row < rows && i < edge.length - 1) {
        const a = i * (rows + 1) + row, b = a + rows + 1
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  })
  const shape = new T.BufferGeometry().setIndex(index)
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
  return shape
}

// Smooth noise from 0 to 1 that repeats after 'across' steps one way and 'down' steps the other.
function noise(x: number, y: number, across: number, down: number) {
  const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  const at = (p: number, q: number) => {
    const n = Math.sin((p % across) * 127.1 + (q % down) * 311.7 + across * 17.3) * 43758.5453
    return n - Math.floor(n)
  }
  return T.MathUtils.lerp(T.MathUtils.lerp(at(i, k), at(i + 1, k), a), T.MathUtils.lerp(at(i, k + 1), at(i + 1, k + 1), a), b)
}

// How solid the water is at each point of the picture, 0 to 255. It repeats both ways. 'cover' is how much of the
// edge runs: little for threads, most of it for the sheet.
export function curtainPixels(cover: number) {
  const pixels = new Uint8Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = y / size, u = x / size + 1 + .035 * (noise(x / size * 6, v * 3, 6, 3) - .5)
    // Strands of uneven width stand at uneven distances. Each one swells, thins and breaks up on its way down.
    const strand = .5 * noise(u * 9, 0, 9, 1) + .3 * noise(u * 23, 0, 23, 1) + .2 * noise(u * 47, 0, 47, 1)
    const broken = .6 * noise(u * 23, v * 5, 23, 5) + .4 * noise(u * 47, v * 17, 47, 17)
    pixels[y * size + x] = Math.round(255 * T.MathUtils.smoothstep(strand + .5 * (broken - .5), 1 - cover, 1.22 - cover))
  }
  return pixels
}

function layer(shape: T.BufferGeometry, cover: number) {
  const alpha = curtainPixels(cover), rgba = new Uint8Array(alpha.length * 4).fill(255)
  alpha.forEach((v, i) => { rgba[i * 4 + 3] = v })
  const map = new T.DataTexture(rgba, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const material = new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })
  const mesh = new T.Mesh(shape, material)
  mesh.visible = false
  return { mesh, map, material }
}

// Call the result every frame with the rain, 0 to 1, and the colour the light gives the water.
// 'ready' keeps the still unseen water drawn. WebGPU would otherwise make its shaders seconds into the first storm.
export function waterCurtain(edge: XYZ[], bead: T.BufferGeometry, spray: T.Material, random: () => number, drops = 60, ready = () => false) {
  const shape = curtainShape(edge), threads = layer(shape, .4), sheet = layer(shape, .58)
  // Drops thrown up where it hits the ground.
  const thrown = new T.InstancedMesh(bead, spray, drops), pose = new T.Object3D()
  thrown.instanceMatrix.setUsage(T.DynamicDrawUsage)
  thrown.frustumCulled = false
  thrown.visible = false
  const from = Array.from({ length: drops }, () => {
    const place = random() * (edge.length - 1), i = Math.floor(place), [x, y, z] = edge[i], next = edge[i + 1]
    const dx = next[0] - x, dz = next[2] - z, far = curtain.push * Math.sqrt(2 * y / gravity) / (Math.hypot(dx, dz) || 1)
    const up = .5 + random() * .9, angle = random() * Math.PI * 2, out = .1 + random() * .35
    return { x: x + dx * (place - i) - dz * far, z: z + dz * (place - i) + dx * far,
      up, vx: Math.cos(angle) * out, vz: Math.sin(angle) * out, size: .18 + random() * .3, phase: random() }
  })
  let time = 0
  return {
    meshes: [threads.mesh, sheet.mesh, thrown] as T.Mesh[],
    update(dt: number, rain: number, colour: T.Color) {
      const flow = curtainFlow(rain)
      // One whole picture, so the wrap does not show.
      time = (time + dt) % (curtain.tall * 100)
      for (const [part, strength, fill] of [[threads, flow.threads, .5], [sheet, flow.sheet, .3]] as const) {
        part.mesh.visible = strength > .01 || ready()
        part.material.opacity = strength * fill
        // Falling water is mostly clear. It shows by the light it catches.
        part.material.color.copy(colour).multiplyScalar(.45)
        part.map.offset.y = time / curtain.tall % 1
      }
      thrown.visible = flow.threads > .01
      if (!thrown.visible) return
      thrown.count = Math.ceil(drops * (.25 * flow.threads + .75 * flow.sheet))
      for (let i = 0; i < thrown.count; i++) {
        const drop = from[i], life = 2 * drop.up / gravity, age = (time / life + drop.phase) % 1 * life
        pose.position.set(drop.x + drop.vx * age, .012 + drop.up * age - gravity / 2 * age * age, drop.z + drop.vz * age)
        pose.scale.setScalar(drop.size)
        pose.updateMatrix()
        thrown.setMatrixAt(i, pose.matrix)
      }
      thrown.instanceMatrix.needsUpdate = true
    },
  }
}
