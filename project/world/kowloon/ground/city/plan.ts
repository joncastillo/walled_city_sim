import cells from './data/ground.json'
import covers from './data/covers.json'
import paths from './data/paths.json'
import settings from './data/settings.json'

// A cell extends beyond its own edge so an ordinary step never hits the
// artificial cut at 12 m. The edges around holes are solid too.
const tile = settings.size
const key = (x: number, z: number) => x * 65536 + z
const grid = new Map(cells.map(c => [key(c.x, c.z), c.shapes]))

export function clears(rings: number[][], x: number, z: number, radius: number) {
  let inside = false
  for (const ring of rings) {
    for (let j = ring.length - 2, i = 0; i < ring.length; j = i, i += 2) {
      const ax = ring[j], az = ring[j+1], bx = ring[i], bz = ring[i+1]
      const ux = bx - ax, uz = bz - az, dx = x - ax, dz = z - az
      if ((az > z) !== (bz > z) && dx < ux*dz/uz) inside = !inside
      if (radius === 0 || x < Math.min(ax,bx) - radius || x > Math.max(ax,bx) + radius ||
          z < Math.min(az,bz) - radius || z > Math.max(az,bz) + radius) continue
      const t = Math.max(0, Math.min(1, (dx*ux + dz*uz) / (ux*ux + uz*uz || 1)))
      if ((dx - t*ux)**2 + (dz - t*uz)**2 < radius*radius) return false
    }
  }
  return inside
}

export function cityAt(x: number, z: number, radius = .21) {
  if (radius > settings.overlap) return false
  const candidates = grid.get(key(Math.floor(x / tile), Math.floor(z / tile)))
  return candidates?.some(rings => clears(rings, x, z, radius)) ?? false
}

export function cityCeiling(x: number, z: number) {
  for (const cover of covers) if (clears(cover.shape,x,z,0)) return cover.y
  return Infinity
}

// Only secondary paths without a name in the survey register need a fallback.
const names: [string, string][] = [
  ['tai-chang', 'Tai Chang Street'], ['lung-chun-road', 'Lung Chun Road'],
  ['lung-chun', 'Lung Chun Road'], ['back', 'Lung Chun Back Road'],
  ['lo-yan', 'Lo Yan Street'], ['ttt-', 'Tung Tau Tsuen passage'],
  ['tung-tau-26', 'Covered passage beside No. 26'], ['tung-tau-', 'Tung Tau Tsuen Road'],
  ['road-to-', 'Tung Tau Tsuen Road'], ['estate-', 'Tung Tau Tsuen Road'],
  ['mei-tung', 'Mei Tung Estate'], ['yamen', 'Old People\'s Centre courtyard'],
  ['east-', 'East passage'], ['west-bank', 'West boundary'], ['west-', 'West passage'],
  ['south-', 'South Street'], ['km-', 'Kwong Ming Street'],
  ['yi-hok', 'Yi Hok Building'], ['sai-', 'West passage'],
]

function distance(line: number[], x: number, z: number) {
  let d = Infinity
  for (let i = 2; i < line.length; i += 2) {
    const a = line[i-2], b = line[i-1], dx = line[i]-a, dz = line[i+1]-b
    const t = Math.max(0, Math.min(1, ((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz || 1)))
    d = Math.min(d, (x-a-t*dx)**2+(z-b-t*dz)**2)
  }
  return d
}

const nearby = new Map<number, typeof paths>()
for (const path of paths) {
  const xs = path.at.filter((_,i) => i%2 === 0), zs = path.at.filter((_,i) => i%2 === 1)
  for (let i = Math.floor((Math.min(...xs)-8)/tile); i <= Math.floor((Math.max(...xs)+8)/tile); i++) {
    for (let j = Math.floor((Math.min(...zs)-8)/tile); j <= Math.floor((Math.max(...zs)+8)/tile); j++) {
      const index = key(i,j)
      if (!nearby.has(index)) nearby.set(index,[])
      nearby.get(index)!.push(path)
    }
  }
}

export function cityPlace(x: number,z: number) {
  if (!cityAt(x,z,0)) return
  let best = Infinity, found = '', street: string | undefined
  for (const path of nearby.get(key(Math.floor(x/tile),Math.floor(z/tile))) ?? []) {
    const d = distance(path.at,x,z)
    if (d < best) { best = d; found = path.id; street = path.street }
  }
  return street ?? names.find(([prefix]) => found.startsWith(prefix))?.[1] ?? 'City passage'
}
