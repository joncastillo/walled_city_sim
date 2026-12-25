// Gives the memory of a finished list back at once. A browser only looks for memory that is no longer used now and
// then. While the street was built, an iPhone 14 Pro Max held 1,316 MB for some 440 MB of shapes and pictures, close
// to where iOS closes the page (2026-12-25). Off until a phone turns it on: a computer has the room.
// Only for lists that nothing will read again. The list is empty afterwards, also for anyone else who holds it.
let on = false
export function freeAtOnce(wanted = true) { on = wanted }

type Moves = ArrayBuffer & { transfer?(bytes: number): ArrayBuffer }
export function free(list: ArrayLike<number> | undefined) {
  if (!on || !ArrayBuffer.isView(list)) return
  const memory = list.buffer as Moves
  // Moving it to a new size of nothing lets go of the old memory. Safari 17.4 and later can.
  if (memory.byteLength === list.byteLength && typeof memory.transfer === 'function') memory.transfer(0)
}
