// A finished part of the world as one file: numbers of the shapes, pictures, materials with their shader text, and what
// stands where. pack.ts writes it on the machine that makes a release, unpack.ts reads it in the game.
//
// The file is the letters KWRM, the length of the description as a 32-bit number, the description as JSON, and then the
// numbers and pictures one after another, each starting at a multiple of four.
export const letters = 0x4d52574b

export const lists = { Float32Array, Uint32Array, Uint16Array, Int16Array, Uint8Array, Int8Array, Uint8ClampedArray } as const
export type ListName = keyof typeof lists

// Where a list starts, and how many numbers it has.
export type Numbers = [kind: ListName, start: number, length: number]
export type Corners = { numbers: Numbers, size: number, normalized?: true, half?: true }
export type Shape = {
  corners: Record<string, Corners>, order?: Numbers, groups?: [start: number, count: number, material: number][]
  // Local minimum, maximum, sphere centre and radius. Older exports leave these for Three.js to compute.
  bounds?: number[]
}
// A picture is known by its contents, so that two files that hold the same one share it on the graphics card.
export type ReadyPicture = { hash: string, ready: string, size: [wide: number, high: number] }
export type Picture = ReadyPicture | { hash: string, start: number, bytes: number, type: string, size: [wide: number, high: number] } |
  { hash: string, numbers: Numbers, width: number, height: number } |
  // One that comes with the game and is fetched when it is seen (engine/view-pictures.ts).
  { key: string, file: string, original?: string }
// A painting starts with this many points at most along its longer side, and gets all it has when she is near.
export const far = 128
export type Values = Record<string, Value>
export type Value = number | string | boolean | null | Value[] | { set: string, to: number[] } | { texture: number } |
  { live: string } | { values: Values }
export type Texture = { picture: number, values: Values }
export type Shader = { key: string, vertex: string, fragment: string }
export type Finish = { type: string, values: Values, shader?: number, uniforms?: Values, notes?: Values }
export type Node = {
  type: 'Group' | 'Mesh' | 'InstancedMesh' | 'PointLight' | 'SpotLight', parent: number, name?: string
  // Position, turn and size, where they are not the usual ones. A matrix is one that these three cannot say.
  matrix?: number[], still?: true, hidden?: true, shadows?: [cast: boolean, receive: boolean], order?: number, layers?: number
  shape?: number, finish?: number | number[], values?: Values, notes?: Values, copies?: Corners, tints?: Corners
}
export type Contents = {
  shapes: Shape[], pictures: Picture[], textures: Texture[], shaders: Shader[], finishes: Finish[], nodes: Node[]
}
