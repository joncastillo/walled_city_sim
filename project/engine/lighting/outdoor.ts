import * as T from 'three'

type RainArea = {
  at: number[], east: number[], south: number[], height: number, count: number, sheltered: boolean,
  // How a leak drips, and the edge that water pours from in heavy rain (kwong-ming/leaks.ts).
  drip?: object, curtain?: number[][],
}

// These are the same outdoor surfaces the Unreal client receives, including sloping lanes
// and rotated streets. Rain can be off. The surface still describes the open air.
export function rainOf(root: T.Object3D) {
  const rain: RainArea[] = [], point = new T.Vector3()
  const round = (n: number) => Math.round(n * 1000) / 1000
  root.traverse(node => {
    const area = node.userData.chunkRain
    if (!area) return
    const at = (x: number, z: number) => node.localToWorld(point.set(x, 0, z)).toArray().map(round)
    rain.push({ at: at(area.west, area.north), east: at(area.east, area.north), south: at(area.west, area.south),
      height: area.height, count: area.count, sheltered: area.sheltered, ...(area.drip ? { drip: area.drip } : {}),
      ...(area.curtain ? { curtain: area.curtain.map((p: [number, number, number]) => node.localToWorld(point.set(...p)).toArray().map(round)) } : {}) })
  })
  return rain
}

// Stops added outdoors. By day a modest reduction keeps the street highlights from clipping. At night few lamps
// reach the lane, so the camera opens up there. Read the weather groups once.
// Keep the same distances as FStreetExposure in Unreal (metres here, centimetres there).
export const streetStops = { day: -.55, night: .45 }

export function outdoorExposure(areas: readonly RainArea[]) {
  const strips: {
    x: number, y: number, z: number, top: number, width: number, depth: number, reach: number,
    ux: number, uz: number, vx: number, vz: number
  }[] = []
  for (const { at, east, south, height, sheltered } of areas) {
    if (sheltered || !(height > 0)) continue
    const ex = east[0] - at[0], ez = east[2] - at[2], sx = south[0] - at[0], sz = south[2] - at[2]
    const det = ex * sz - ez * sx
    if (!(Math.abs(det) > .0001)) continue
    // Measure perpendicular distances to the edges, even on the skewed north approach.
    const width = Math.abs(det) / Math.hypot(sx, sz), depth = Math.abs(det) / Math.hypot(ex, ez)
    // Rooms bridge up to four metres of the narrow lane. Carry its light halfway
    // in from each end, without widening it sideways into the shops.
    const reach = width < 2 ? 2 : 0
    strips.push({ x: at[0], y: at[1], z: at[2], top: Math.min(2.6, height), width, depth, reach,
      ux: sz * width / det, uz: -sx * width / det, vx: -ez * depth / det, vz: ex * depth / det })
  }
  return (pos: T.Vector3, night: boolean) => {
    const stops = night ? streetStops.night : streetStops.day
    let edge = .7
    for (const s of strips) {
      if (pos.y < s.y - .5 || pos.y > s.y + s.top) continue
      const x = pos.x - s.x, z = pos.z - s.z
      const u = x * s.ux + z * s.uz, v = x * s.vx + z * s.vz
      edge = Math.min(edge, Math.max(-u, u - s.width, -v - s.reach, v - s.depth - s.reach))
      if (edge <= 0) return 2 ** stops
    }
    // Blend over the threshold. Overlaps use the closest street just once.
    return 2 ** ((1 - T.MathUtils.smoothstep(edge, 0, .7)) * stops)
  }
}
