import { letters, lists, type Contents, type Numbers } from './format'

// A mesh can outlive the rest of the piece. Give each attribute its own buffer, just as the main thread did.
export function readPiece(file: ArrayBuffer) {
  const [found, length] = new Uint32Array(file, 0, 2)
  if (found !== letters) throw Error('Not a finished part of the world')
  const contents: Contents = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, length)))
  const base = 8 + length
  function copy([kind, start, count]: Numbers) {
    return new lists[kind](file, base + start, count).slice()
  }
  // Structured cloning keeps references shared between the description and these keys.
  const arrays = new Map<Numbers, ReturnType<typeof copy>>()
  const add = (numbers: Numbers) => arrays.set(numbers, copy(numbers))
  for (const shape of contents.shapes) {
    for (const attribute of Object.values(shape.corners)) add(attribute.numbers)
    if (shape.order) add(shape.order)
  }
  for (const node of contents.nodes) {
    if (node.copies) add(node.copies.numbers)
    if (node.tints) add(node.tints.numbers)
  }
  const pictures = new Map<number, Uint8Array<ArrayBuffer>>()
  for (const picture of contents.pictures) {
    if ('numbers' in picture) add(picture.numbers)
    if ('bytes' in picture) pictures.set(picture.start, new Uint8Array(file, base + picture.start, picture.bytes).slice())
  }
  return { contents, arrays, pictures }
}

export type ReadPiece = ReturnType<typeof readPiece>

export function pieceBuffers(piece: ReadPiece) {
  const buffers: ArrayBuffer[] = []
  for (const array of piece.arrays.values()) buffers.push(array.buffer)
  for (const picture of piece.pictures.values()) buffers.push(picture.buffer)
  return buffers
}
