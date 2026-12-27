import * as T from 'three'
import { checkSeamBoxes, seamBoxes, type SeamBox } from '../../engine/check-seams'

export type PlannedRoom = {
  id: string
  building: string
  name: string
  y: number
  ceiling: number
  west: number
  east: number
  north: number
  south: number
}

type InteriorPiece = SeamBox & { parts: { box: T.Box3, exactBox: boolean }[] }

const wallTags = new Set(['home-walls', 'home-roof-extension', 'wing-walls'])
const ownerOf = (node: T.Object3D) => {
  for (let part: T.Object3D | null = node; part; part = part.parent) {
    const name = part.userData.furnishing || part.userData.doc || part.userData.entity?.name || part.name
    if (name) return { part, name: String(name) }
  }
}

function interiorPieces(parent: T.Group): InteriorPiece[] {
  const pieces = new Map<T.Object3D, InteriorPiece>()
  parent.traverseVisible(node => {
    if (!(node instanceof T.Mesh)) return
    const owner = ownerOf(node)
    if (!owner || wallTags.has(owner.name)) return
    const { geometry, matrixWorld } = node
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const box = node instanceof T.InstancedMesh ? new T.Box3().setFromObject(node)
      : geometry.boundingBox!.clone().applyMatrix4(matrixWorld)
    if (box.isEmpty()) return
    const m = matrixWorld.elements
    const exactBox = geometry instanceof T.BoxGeometry && !(node instanceof T.InstancedMesh)
      && [1, 2, 4, 6, 8, 9].every(i => Math.abs(m[i]) < 1e-8)
    const piece = pieces.get(owner.part) ?? { name: owner.name, box: new T.Box3(), parts: [] }
    piece.box.union(box)
    piece.parts.push({ box, exactBox })
    pieces.set(owner.part, piece)
  })
  return [...pieces.values()]
}

function key({ name, box }: SeamBox) {
  return name + ' ' + [...box.min.toArray(), ...box.max.toArray()].map(n => n.toFixed(3)).join(' ')
}

function hitsWall(object: T.Box3, wall: T.Box3) {
  if (!object.intersectsBox(wall)) return false
  const overlap = object.clone().intersect(wall).getSize(new T.Vector3())
  return Math.min(overlap.x, overlap.y, overlap.z) > .025 && !wall.containsBox(object)
}

export function inspectRooms(rooms: PlannedRoom[], buildings: Map<string, T.Group>, expected: Record<string, string[]> = {}) {
  const parents = new Map([...new Set(rooms.map(room => room.building))].map(id => {
    const parent = buildings.get(id)
    if (!parent) throw Error('Missing building ' + id)
    const seams = seamBoxes(parent)
    const walls = seams.filter(({ name, box }) => wallTags.has(name)
      && box.max.y - box.min.y >= .5 && Math.min(box.max.x - box.min.x, box.max.z - box.min.z) <= .45)
    return [id, { bounds: new T.Box3().setFromObject(parent), seams, walls, pieces: interiorPieces(parent) }]
  }))

  return rooms.map(room => {
    const parent = parents.get(room.building)!
    const volume = new T.Box3(
      new T.Vector3(room.west, room.y, room.north),
      new T.Vector3(room.east, room.ceiling, room.south),
    )
    const centre = volume.getCenter(new T.Vector3())
    const issues: string[] = []
    if (!parent.bounds.containsBox(volume)) issues.push('The planned room does not fit inside the built parent.')
    const floorAtCentre = parent.seams.some(({ box }) => Math.abs(box.max.y - room.y) <= .08
      && box.min.x <= centre.x && centre.x <= box.max.x && box.min.z <= centre.z && centre.z <= box.max.z)
    if (!floorAtCentre) issues.push('No built floor at the planned room centre and height.')
    const scope = volume.clone().expandByScalar(.08)
    // Descend only into this room and compare its objects with the walls that touch it.
    const pieces = parent.pieces.filter(({ box }) => volume.containsPoint(box.getCenter(new T.Vector3())))
    const names = new Set(pieces.map(piece => piece.name))
    for (const name of expected[room.id] ?? []) {
      if (!names.has(name)) issues.push('Expected object is missing from the room: ' + name)
    }
    const walls = parent.walls.filter(({ box }) => scope.intersectsBox(box))
    const contacts = pieces.flatMap(piece => walls.flatMap(wall => {
      if (!piece.box.intersectsBox(wall.box)) return []
      const hits = piece.parts.filter(part => hitsWall(part.box, wall.box))
      if (!hits.length) return []
      return [{ object: key(piece), wall: key(wall), exactBox: hits.some(hit => hit.exactBox) }]
    }))
    return {
      id: room.id, building: room.building, issues, seams: checkSeamBoxes(parent.seams, undefined, scope),
      objects: pieces.map(key).sort(), contacts,
    }
  })
}
