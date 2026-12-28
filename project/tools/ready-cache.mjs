import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

// Cache compressed bytes only. The raw digest includes all exported dependencies of the piece.
const checksum = (key, bytes) => createHash('sha256').update(key).update(bytes).digest()

export function readyCache(folder) {
  const path = key => {
    if (!/^[a-f0-9]{64}$/.test(key)) throw Error('Invalid ready cache key')
    return join(folder, key)
  }
  return {
    async read(key) {
      const file = path(key)
      const entry = await readFile(file).catch(() => null)
      if (!entry || entry.length <= 32) return
      const bytes = entry.subarray(32)
      if (checksum(key, bytes).equals(entry.subarray(0, 32))) return bytes
    },
    async save(key, bytes) {
      const file = path(key), temp = file + '.' + randomUUID() + '.tmp'
      await mkdir(folder, { recursive: true })
      try {
        await writeFile(temp, Buffer.concat([checksum(key, bytes), bytes]))
        await rename(temp, file)
      } catch (error) {
        await unlink(temp).catch(() => {})
        throw error
      }
    },
  }
}
