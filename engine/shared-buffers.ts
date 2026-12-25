// Puts many small lists of numbers into a few large buffers on the graphics card. The picture does not change.
//
// Safari gives every buffer at least one page of memory, 16 KB, however little is in it. A mesh has four or five:
// its corners, directions, picture places, colours and triangle list. In Safari on 2026-12-25, 12 MB in 12,000
// buffers took 204 MB, and 48 MB in 48 buffers took 48 MB. The lane has 3,600 meshes in view.
//
// Three.js knows nothing of this. 'shareBuffers' stands between it and the graphics card: createBuffer hands out a
// token, and each call that uses a buffer is sent on with the right buffer and place. The rules of WebGL are kept:
// a deleted buffer lives on while a vertex array still uses it.
// - Only STATIC_DRAW lists of up to 'small' bytes share a buffer. If one is rewritten later it gets its own.
// - Corners of 3 or 6 bytes are spaced out to 4 or 8. Apple's cards read nothing else, and Safari would keep a
//   second, spaced copy of the whole buffer.
// - A list is sent when it is first used and not when it is made, as only then the size of its corners is known.

const small = 32 * 1024, pageSize = 256 * 1024

type Page = { buffer: WebGLBuffer, target: number, free: [from: number, to: number][] }
class Token {
  waiting: ArrayBufferView | null = null
  own: WebGLBuffer | null = null
  page: Page | null = null
  // Where it starts in its page, how long it is, and the bytes from one corner to the next: as given and as stored.
  at = 0
  bytes = 0
  step = 0
  wide = 0
  // How many places in vertex arrays use it, and whether it was deleted.
  users = 0
  gone = false
}
type Use = { token: Token, size: number, type: number, normalized: boolean, stride: number, offset: number, whole: boolean }
type Vertices = { places: Map<number, Use>, elements: Token | null }

const bytesOf = (data: ArrayBufferView) => new Uint8Array(data.buffer, data.byteOffset, data.byteLength)

// The same corners with room after each.
export function spaced(from: Uint8Array, step: number, wide: number) {
  const to = new Uint8Array(Math.ceil(from.length / step) * wide)
  for (let i = 0, o = 0; i < from.length; i += step, o += wide) for (let k = 0; k < step; k++) to[o + k] = from[i + k]
  return to
}

export function shareBuffers(gl: WebGL2RenderingContext) {
  const { ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER, STATIC_DRAW, COPY_READ_BUFFER, COPY_WRITE_BUFFER } = gl
  const call = {
    createBuffer: gl.createBuffer.bind(gl), deleteBuffer: gl.deleteBuffer.bind(gl), bindBuffer: gl.bindBuffer.bind(gl),
    bindBufferBase: gl.bindBufferBase.bind(gl), bufferData: gl.bufferData.bind(gl) as (target: number, data: unknown, usage: number) => void,
    bufferSubData: gl.bufferSubData.bind(gl) as (target: number, at: number, data: ArrayBufferView, from?: number, count?: number) => void,
    vertexAttribPointer: gl.vertexAttribPointer.bind(gl), vertexAttribIPointer: gl.vertexAttribIPointer.bind(gl),
    bindVertexArray: gl.bindVertexArray.bind(gl), deleteVertexArray: gl.deleteVertexArray.bind(gl),
    drawElements: gl.drawElements.bind(gl), drawElementsInstanced: gl.drawElementsInstanced.bind(gl),
  }
  const pages = new Set<Page>()
  const none: Vertices = { places: new Map(), elements: null }
  const arrays = new Map<WebGLVertexArrayObject, Vertices>()
  let current = none, currentArray: WebGLVertexArrayObject | null = null, corners: Token | null = null

  const real = (token: Token) => token.page?.buffer ?? (token.own ??= call.createBuffer())
  function room(target: number, bytes: number): [Page, number] {
    const need = Math.ceil(bytes / 4) * 4
    for (const page of pages) {
      if (page.target !== target) continue
      const i = page.free.findIndex(([from, to]) => to - from >= need)
      if (i < 0) continue
      const gap = page.free[i], at = gap[0]
      if ((gap[0] += need) === gap[1]) page.free.splice(i, 1)
      return [page, at]
    }
    const page: Page = { buffer: call.createBuffer()!, target, free: [[need, pageSize]] }
    call.bindBuffer(target, page.buffer)
    call.bufferData(target, pageSize, STATIC_DRAW)
    pages.add(page)
    return [page, 0]
  }
  function giveBack(token: Token) {
    const { page } = token
    if (!page) return
    token.page = null
    const free = page.free, gap: [number, number] = [token.at, token.at + Math.ceil(token.bytes / 4) * 4]
    let i = free.findIndex(([from]) => from > gap[0])
    if (i < 0) i = free.length
    free.splice(i, 0, gap)
    if (free[i + 1] && free[i + 1][0] === gap[1]) { gap[1] = free[i + 1][1]; free.splice(i + 1, 1) }
    if (free[i - 1] && free[i - 1][1] === gap[0]) { free[i - 1][1] = gap[1]; free.splice(i, 1) }
    if (free.length === 1 && free[0][0] === 0 && free[0][1] === pageSize) {
      pages.delete(page)
      call.deleteBuffer(page.buffer)
    }
  }
  // Leaves the token's buffer bound to 'target'.
  function send(token: Token, target: number, data: Uint8Array) {
    token.waiting = null
    token.bytes = data.length
    if (data.length && data.length <= small) {
      const [page, at] = room(target, data.length)
      token.page = page
      token.at = at
      call.bindBuffer(target, page.buffer)
      call.bufferSubData(target, at, data)
    } else {
      call.bindBuffer(target, real(token))
      call.bufferData(target, data, STATIC_DRAW)
    }
  }
  function drop(token: Token) {
    if (!token.gone || token.users) return
    giveBack(token)
    token.waiting = null
    if (token.own) call.deleteBuffer(token.own)
    token.own = null
  }
  function leave(token: Token | null | undefined) {
    if (!token) return
    token.users--
    drop(token)
  }
  function point(index: number, use: Use) {
    const { token } = use, stride = token.wide && (!use.stride || use.stride === token.step) ? token.wide : use.stride
    const offset = use.offset + (token.page ? token.at : 0)
    if (use.whole) call.vertexAttribIPointer(index, use.size, use.type, stride, offset)
    else call.vertexAttribPointer(index, use.size, use.type, use.normalized, stride, offset)
  }
  function use(index: number, size: number, type: number, normalized: boolean, stride: number, offset: number, whole: boolean) {
    const token = corners
    if (!token) {
      if (whole) call.vertexAttribIPointer(index, size, type, stride, offset)
      else call.vertexAttribPointer(index, size, type, normalized, stride, offset)
      return
    }
    if (token.waiting) {
      const data = bytesOf(token.waiting)
      // Without a stride the corners follow each other. Three.js always gives one.
      if (stride % 4) {
        token.step = stride
        token.wide = Math.ceil(stride / 4) * 4
        send(token, ARRAY_BUFFER, spaced(data, token.step, token.wide))
      } else send(token, ARRAY_BUFFER, data)
    }
    const next = { token, size, type, normalized, stride, offset, whole }
    token.users++
    leave(current.places.get(index)?.token)
    current.places.set(index, next)
    point(index, next)
  }
  // Moves a list that is being rewritten into a buffer of its own. A page in use by the card would be copied each time.
  function moveOut(token: Token) {
    const { page, at, bytes } = token
    if (!page || page.target !== ARRAY_BUFFER) return
    const own = call.createBuffer()!
    call.bindBuffer(COPY_READ_BUFFER, page.buffer)
    call.bindBuffer(COPY_WRITE_BUFFER, own)
    call.bufferData(COPY_WRITE_BUFFER, bytes, gl.DYNAMIC_DRAW)
    gl.copyBufferSubData(COPY_READ_BUFFER, COPY_WRITE_BUFFER, at, 0, bytes)
    call.bindBuffer(COPY_READ_BUFFER, null)
    call.bindBuffer(COPY_WRITE_BUFFER, null)
    giveBack(token)
    token.own = own
    token.at = 0
    call.bindBuffer(ARRAY_BUFFER, own)
    for (const [array, { places }] of [[null, none] as const, ...arrays]) {
      let there = false
      for (const [index, place] of places) if (place.token === token) {
        if (!there) call.bindVertexArray(array)
        there = true
        point(index, place)
      }
    }
    call.bindVertexArray(currentArray)
  }

  const token = (buffer: WebGLBuffer | null) => buffer as unknown as Token | null
  const bound = (target: number) => target === ARRAY_BUFFER ? corners : target === ELEMENT_ARRAY_BUFFER ? current.elements : null
  Object.assign(gl, {
    createBuffer: () => new Token(),
    deleteBuffer(buffer: WebGLBuffer | null) {
      const it = token(buffer)
      if (!it || it.gone) return
      // Deleting takes a buffer out of what is bound just now, and out of no other vertex array.
      if (corners === it) corners = null
      for (const [index, place] of current.places) if (place.token === it) { current.places.delete(index); it.users-- }
      if (current.elements === it) { current.elements = null; it.users-- }
      it.gone = true
      drop(it)
    },
    bindBuffer(target: number, buffer: WebGLBuffer | null) {
      const it = token(buffer)
      if (target === ARRAY_BUFFER) {
        corners = it
        // One that waits is bound when it is sent.
        if (it?.waiting || (it && !it.page && !it.own)) return
      } else if (target === ELEMENT_ARRAY_BUFFER) {
        if (it) it.users++
        const before = current.elements
        current.elements = it
        leave(before)
        if (it && !it.page && !it.own) return
      }
      call.bindBuffer(target, it && real(it))
    },
    bindBufferBase: (target: number, index: number, buffer: WebGLBuffer | null) => {
      const it = token(buffer)
      call.bindBufferBase(target, index, it && real(it))
    },
    bufferData(target: number, data: ArrayBufferView | number, usage: number) {
      const it = bound(target)
      if (!it) { call.bufferData(target, data, usage); return }
      // Made anew. Its old place may still be named by a vertex array, so it only moves when nothing uses it.
      if (it.page && !it.users) giveBack(it)
      if (it.page && target === ELEMENT_ARRAY_BUFFER) throw Error('A triangle list in use cannot be made anew')
      if (it.page) moveOut(it)
      it.step = it.wide = 0
      if (usage === STATIC_DRAW && ArrayBuffer.isView(data) && !it.own) {
        if (target === ARRAY_BUFFER) it.waiting = data
        else send(it, target, bytesOf(data))
        return
      }
      it.waiting = null
      call.bindBuffer(target, real(it))
      call.bufferData(target, data, usage)
    },
    bufferSubData(target: number, at: number, data: ArrayBufferView & { BYTES_PER_ELEMENT?: number }, from = 0, count = 0) {
      const it = bound(target)
      if (!it) { call.bufferSubData(target, at, data, from, count); return }
      const each = data.BYTES_PER_ELEMENT ?? 1, all = bytesOf(data)
      const part = all.subarray(from * each, count ? (from + count) * each : undefined)
      if (it.waiting) {
        const whole = bytesOf(it.waiting)
        // Three.js hands over the same list again, already changed.
        if (whole.buffer !== part.buffer || whole.byteOffset + at !== part.byteOffset) whole.set(part, at)
        return
      }
      moveOut(it)
      call.bindBuffer(target, real(it))
      const base = it.page ? it.at : 0
      if (!it.wide) call.bufferSubData(target, base + at, part)
      else for (let i = 0; i < part.length;) {
        const inside = (at + i) % it.step, length = Math.min(it.step - inside, part.length - i)
        call.bufferSubData(target, base + Math.floor((at + i) / it.step) * it.wide + inside, part.subarray(i, i + length))
        i += length
      }
    },
    vertexAttribPointer: (index: number, size: number, type: number, normalized: boolean, stride: number, offset: number) =>
      use(index, size, type, normalized, stride, offset, false),
    vertexAttribIPointer: (index: number, size: number, type: number, stride: number, offset: number) =>
      use(index, size, type, false, stride, offset, true),
    bindVertexArray(array: WebGLVertexArrayObject | null) {
      call.bindVertexArray(array)
      currentArray = array
      if (!array) { current = none; return }
      let found = arrays.get(array)
      if (!found) arrays.set(array, found = { places: new Map(), elements: null })
      current = found
    },
    deleteVertexArray(array: WebGLVertexArrayObject | null) {
      call.deleteVertexArray(array)
      const it = array && arrays.get(array)
      if (!it) return
      arrays.delete(array)
      if (current === it) { current = none; currentArray = null }
      for (const place of it.places.values()) leave(place.token)
      leave(it.elements)
    },
    drawElements(mode: number, count: number, type: number, offset: number) {
      const it = current.elements
      call.drawElements(mode, count, type, offset + (it?.page ? it.at : 0))
    },
    drawElementsInstanced(mode: number, count: number, type: number, offset: number, copies: number) {
      const it = current.elements
      call.drawElementsInstanced(mode, count, type, offset + (it?.page ? it.at : 0), copies)
    },
  })
  return { info: () => ({ pages: pages.size, free: [...pages].reduce((sum, page) => sum + page.free.reduce((a, [from, to]) => a + to - from, 0), 0) }) }
}
