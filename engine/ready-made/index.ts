import * as T from 'three'
import { awayFrom, type Area, type Spot } from '../areas'
import type { Panel } from '../batch-visibility'
import { dropKept, keepOnly, keptFile } from '../kept-files'
import { emptyShapes } from '../let-go'
import { bringAlive, type Alive } from './alive'
import { plainBlocks } from './blocks'
import { followsRoute, routeCoverage, type Facing } from './route-coverage'
import { structureIndex } from './structure'
import { simpleStreet } from './simple'
import { forget, isWorn, pictureCost, unpack } from './unpack'
import { unzipped } from './unzip'
import { picturesInView } from '../view-pictures'
import type { Tier } from '../quality'

// The world as finished pieces that a release made ahead (make.ts). A phone cannot build the street: the page then
// holds about 3,000 MB, and an iPhone closes it near 1,600 (docs/architecture.md). Here it only loads the
// pieces around the player, as areas (engine/areas.ts), and lets go of them behind her.
export type Listed = { file: string, mb: number, box: number[], meshes: number, seen: number[], boxes?: number }
// 'boxes' is how many plain boxes stand for a piece until it arrives, and 'blocks' the file with all of them (blocks.ts).
// 'notes' is for the game itself, such as what the signs say.
// 'spots' are places to stand, three numbers each, and 'seen' says from which of them a piece is in sight.
export type WalkFootprint = [number, number, number, number]
export type World = { notes: unknown, spots: number[], lamps: string, kept: string, alive: Alive[], pieces: Listed[], blocks?: string,
  walls: (string | number)[][], walkSolids?: Record<string, WalkFootprint[][]>, tier?: Tier, textures?: string[], previews?: Record<string, string> }
export type ReadyArea = Area & { name: string } & ({ file: string, box: number[] } | { alive: Alive })

const folder = '/ready/'
const address = (file: string) => folder + file + '.bin'
const download = (file: string) => keptFile(address(file))

// Files asked for before their turn. One that fails is asked for again when its turn comes.
const coming = new Map<string, Promise<ArrayBuffer | null>>()
// The next few are put together before their turn, as most of that is waiting for their pictures.
const early = 3, prepared = new Map<string, Promise<T.Group | null>>()
const likely = new Map<string, ReadyArea>()
type Pictures = { previews?: Record<string, string>, full: boolean }
async function piece(file: string, pictures: Pictures): Promise<T.Group> {
  const done = prepared.get(file)
  prepared.delete(file)
  likely.delete(file)
  prepare(pictures)
  return await done ?? await together(file, pictures)
}
async function together(file: string, pictures: Pictures): Promise<T.Group> {
  const data = coming.get(file)
  coming.delete(file)
  // One that cannot be read must not be kept, or it would fail on every visit.
  const pictureLimit = file.startsWith('high-') ? Infinity : file.startsWith('mid-') ? 1024 : undefined
  return unpack(await data ?? await download(file), pictureLimit, pictures.previews, pictures.full).catch(async error => {
    await dropKept([address(file)]).catch(() => {})
    throw error
  })
}
function prepare(pictures: Pictures) {
  for (const [file, one] of prepared) if (!likely.has(file)) {
    prepared.delete(file)
    void one.then(root => {
      if (!root) return
      forget(root)
      emptyShapes(root)
    })
  }
  for (const [file, area] of likely) {
    if (prepared.size >= early) break
    if (prepared.has(file)) continue
    // Know the real price before an optional arrival evicts anything. A prior
    // visit already gave us the texture keys for this same immutable file.
    area.pricing = !area.shared && (file.startsWith('high-') || file.startsWith('mid-'))
    const result = together(file, pictures).catch(() => null).then(root => {
      if (root) { area.shared = pictureCost(root); area.estimated = false }
      area.pricing = false
      return root
    })
    prepared.set(file, result)
  }
}

// A piece is wanted by the time the player is this near to a spot that sees it. The spots stand 1.6 m apart, and her
// camera follows up to 2 m behind.
const soon = 4
const desktopReach = 60
// People at work come at this distance, as they stand still beyond it in any case. The nearest half of the way counts as
// no distance, so that they come before scenery where there is not room for all.
const inCompany = 15, beside = 8

// Whether the whole of a box is behind her as she looks along 'faceX, faceZ'. A little to the side counts as in front.
function behind([x0, , z0, x1, , z1]: number[], { x, z, faceX = 0, faceZ = 0 }: Spot) {
  const ahead = Math.max((x0 - x) * faceX, (x1 - x) * faceX) + Math.max((z0 - z) * faceZ, (z1 - z) * faceZ)
  return ahead < -.5
}

// How far a box is from her eyes.
export const toBox = ([x0, y0, z0, x1, y1, z1]: number[], { x, z, y = 0 }: Spot) =>
  Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(y0 - y - 1.4, y + 1.4 - y1, 0), Math.max(z0 - z, z - z1, 0))

// Where a street has more than fits, what looks small waits. Something half as long as it is far away counts in full, such
// as a person at 3 m. A piece she is about to bump into always does.
const large = .5, waits = 3
export function looksSmall(box: number[], at: Spot) {
  const [x0, y0, z0, x1, y1, z1] = box, far = toBox(box, at)
  return waits * Math.max(0, 1 - Math.hypot(x1 - x0, y1 - y0, z1 - z0) / Math.max(.01, far) / large)
}

// Project the chunk bounds along and across the view so the upper facade comes in when she looks up.
export function streetAhead([x0, y0, z0, x1, y1, z1]: number[],
  { x, z, y = 0, faceX = 0, faceZ = 0, faceY = 0, eyeY = y + 1.4 }: Spot) {
  const dx = (x0 + x1) / 2 - x, dy = (y0 + y1) / 2 - eyeY, dz = (z0 + z1) / 2 - z
  const halfX = (x1 - x0) / 2, halfY = (y1 - y0) / 2, halfZ = (z1 - z0) / 2
  const flat = Math.sqrt(Math.max(0, 1 - faceY * faceY)), rise = Math.abs(faceY)
  const horizontal = dx * faceX + dz * faceZ, across = dx * faceZ - dz * faceX
  const horizontalDepth = halfX * Math.abs(faceX) + halfZ * Math.abs(faceZ)
  const along = horizontal * flat + dy * faceY, up = dy * flat - horizontal * faceY
  const depth = horizontalDepth * flat + halfY * rise, height = halfY * flat + horizontalDepth * rise
  const width = halfX * Math.abs(faceZ) + halfZ * Math.abs(faceX)
  const lateral = Math.max(Math.abs(across) - width - .6, 0)
  const vertical = Math.max(Math.abs(up) - height - .9, 0)
  // When she looks steeply up, leave room for visible upper floors even if many ground-floor boxes overlap her eyes.
  const lookingUp = Math.max(faceY - .55, 0)
  const inView = lookingUp > 0 && Math.hypot(lateral, vertical) < (along + depth) * .67
  const upperFloor = inView ? Math.min(12, Math.max(y0 - eyeY - 1, 0)) * lookingUp * 1.8 : 0
  return Math.hypot(
    .45 * Math.max(along - depth, 0),
    1.5 * Math.max(-along - depth, 0),
    2 * lateral,
    2.2 * vertical,
  ) - upperFloor
}

// For a finished piece that has just been put in the scene. Nothing works out its place again, and sight lines find it
// in a tree of still things (engine/pick-index.ts).
export function neverMoves(root: T.Object3D) {
  root.updateWorldMatrix(true, true)
  root.traverse(one => { if (!one.matrixAutoUpdate) one.matrixWorldAutoUpdate = false })
}

export async function readyWorld(tier: Tier = 'low', drawDistance?: () => number) {
  // A release without these files builds the street as before.
  const answer = await fetch(folder + (tier === 'low' ? 'phone' : tier) + '.json').catch(() => null)
  if (!answer?.ok || !answer.headers.get('content-type')?.includes('json')) return null
  const world: World | null = await answer.json().catch(() => null)
  if (!world || !Array.isArray(world.pieces) || (world.tier ?? 'low') !== tier) return null
  const { notes, spots, lamps, kept, alive, pieces, walls, blocks, textures = [] } = world
  const params = new URLSearchParams(location.search)
  const pictures: Pictures = { previews: picturesInView() ? world.previews : undefined,
    full: tier !== 'low' && params.get('arrival') === 'preload' }
  // Every file there is, with the box around it where it has one place.
  const files = [...pieces.map(({ file, box }) => ({ address: address(file), box })),
    ...[lamps, kept, ...blocks ? [blocks] : []].map(file => ({ address: address(file) })),
    ...textures.map(file => ({ address: folder + file }))]
  const prefix = tier === 'low' ? /^\/ready\/[0-9a-f]{16}\.bin$/ : new RegExp('^/ready/' + tier + '-[0-9a-f]{16}\\.(?:bin|png)$')
  void keepOnly(files.map(one => one.address), path => prefix.test(path)).catch(() => {})
  const near = tier === 'low' ? soon : desktopReach
  const boxes = params.get('boxes'), wantsBoxes = boxes !== 'off'
  const rawBounds = blocks && (tier !== 'low' || wantsBoxes) ? await download(blocks).then(unzipped).catch(() => null) : null
  const boundsSize = pieces.reduce((length, piece) => length + 16 * (piece.boxes ?? 0), 0)
  const roughFile = rawBounds?.byteLength === boundsSize ? rawBounds : null
  const structure = tier !== 'low' && roughFile ? structureIndex(roughFile, pieces) : null
  // ?simple=off goes back to the boxes, to compare.
  const simple = params.get('simple') === 'off' ? null : await simpleStreet(pieces.map(one => one.file), tier).catch(() => null)
  // Farther than this from her a piece stays simple. ?reach= tries another distance in metres.
  const reach = Number(params.get('reach')) || Infinity, inView: ((at: Spot) => number)[] = []
  let coverage: Float32Array | undefined, firstView: Facing | undefined, support: Set<number> | undefined
  const areas = pieces.map(({ file, mb, seen, box }, i): ReadyArea => {
    const from: number[] = []
    for (let k = 0; k < seen.length; k += 2) for (let n = 0; n < seen[k + 1]; n++) from.push(3 * (seen[k] + n))
    // Asked for every piece whenever she moves, so it is worked out again only after a step.
    let was = [NaN, 0, 0], away = 0
    const staysSimple = (at: Spot) => reach < Infinity && !!simple?.has(i) && toBox(box, at) > reach
    inView[i] = ({ x, z, y = 0 }) => distance(x, z, y)
    return { id: 'piece-' + i, name: 'the street', file, box, mb,
      get near() { return tier !== 'low' && (drawDistance?.() ?? 0) > 70 ? 100 : near },
      spare: true,
      behind: at => behind(box, at), small: at => looksSmall(box, at),
      ...(tier !== 'low' && {
        estimated: true,
        bounds: new T.Box3(new T.Vector3().fromArray(box), new T.Vector3().fromArray(box, 3)),
        priority: (at: Spot) => {
          if (firstView && coverage && followsRoute(firstView, at)) {
            if (coverage[i] > 1 && !behind(box, at)) return -Math.sqrt(coverage[i])
            if (support?.has(i)) return -1
          }
          return at.faceX || at.faceY || at.faceZ ? streetAhead(box, at) : toBox(box, at)
        },
      }),
      ...(structure && { essential: (at: Spot) => structure(at).has(i) && !staysSimple(at) }),
      away: (x, z, y) => staysSimple({ x, z, y }) ? Infinity : distance(x, z, y) }
    function distance(x: number, z: number, y: number) {
      if (tier !== 'low') return toBox(box, { x, z, y })
      if (Math.abs(x - was[0]) + Math.abs(z - was[1]) + Math.abs(y - was[2]) < .3) return away
      was = [x, z, y]
      let least = Infinity
      for (const at of from) least = Math.min(least, (spots[at] - x) ** 2 + (spots[at + 2] - z) ** 2 + 4 * (spots[at + 1] - y) ** 2)
      return away = Math.sqrt(least)
    }
  })
  for (const [i, one] of alive.entries()) if (!one.always) areas.push({ id: 'alive-' + i, name: one.name, alive: one, mb: one.mb,
    near: inCompany - beside, spare: true, procedural: true,
    away: (x, z, y) => Math.max(0, Math.hypot(one.at[0] - x, one.at[2] - z, 2 * (one.at[1] - 1 - y)) - beside) })
  // On desktop, cover nearby gaps without drawing boxes across the skyline. The debug flag shows the full range.
  const rough = wantsBoxes && roughFile ? plainBlocks(roughFile, pieces, simple) : null
  const roughReach = tier !== 'low' && boxes !== 'on' ? 6 : near
  let boxReach = roughReach
  return {
    areas, notes, files, walkSolids: world.walkSolids,
    // Preserve the opening view when making room for the first background requests.
    firstViews(views: Facing[], steps: Spot[]) {
      if (!roughFile || !pictures.full) return
      firstView = views[0]
      coverage = routeCoverage(roughFile, pieces, views)
      // Door jambs and floors outside the camera still hold up the walk.
      // Keep the starting wall as well for a quick step back.
      support = new Set<number>()
      if (structure) for (const at of steps) for (const piece of structure(at)) support.add(piece)
    },
    structure: (at: Spot, entry = false) => structure?.(at, entry),
    // The plain boxes: put 'mesh' in the scene, and call 'fillGaps' as she walks. 'visible' says whether a piece is drawn.
    boxes: rough?.mesh, simple: simple?.mesh,
    setBoxDistance(metres?: number) {
      boxReach = metres ?? roughReach
      if (rough) rough.mesh.visible = boxReach > 0
      if (simple) simple.mesh.visible = boxReach > 0
    },
    fillGaps(at: Spot, time: number, visible: (id: string) => boolean) {
      if (!rough || boxReach === 0) return
      rough.update(time, i => inView[i](at), boxReach, i => visible(areas[i].id),
        tier === 'low' ? undefined : i => areas[i].priority!(at), tier === 'low' ? undefined : 3)
    },
    // What the game looks for by name before play begins.
    first: async () => [await piece(lamps, pictures), await piece(kept, pictures), ...await Promise.all(alive.filter(one => one.always).map(bringAlive))],
    // Once the first street is ready, let later pieces appear while the full pictures arrive.
    startStreaming() { pictures.full = false },
    // Downloads some while another is put together: 220 pieces fetched one after another took an iPhone 82 s.
    // Those that are no longer likely are forgotten, so only a few wait in memory.
    comeSoon(soon: ReadyArea[]) {
      likely.clear()
      for (const area of soon) if ('file' in area) likely.set(area.file, area)
      for (const file of coming.keys()) if (!likely.has(file)) coming.delete(file)
      for (const file of likely.keys()) if (!coming.has(file) && !prepared.has(file)) coming.set(file, download(file).catch(() => null))
      prepare(pictures)
    },
    async build(area: ReadyArea) {
      if (!('file' in area)) return bringAlive(area.alive)
      const root = await piece(area.file, pictures)
      if (tier !== 'low') { area.shared = pictureCost(root); area.estimated = false }
      return root
    },
    // After letGo: what it held is read from the file again when it returns.
    forget, isWorn,
    walls: walls.map(([axis, area, ...box]): Panel => ({ axis: axis as Panel['axis'], area: area as number, score: 0,
      bounds: new T.Box3(new T.Vector3().fromArray(box as number[]), new T.Vector3().fromArray(box as number[], 3)) })),
  }
}
export type ReadyWorld = NonNullable<Awaited<ReturnType<typeof readyWorld>>>
