// Keeps downloaded files on the device, so that a later visit reads them instead of fetching them again. The browser's
// own store is not enough: an iPhone fetched 63 of 126 MB again on the next visit (2026-12-28). The player can see and
// remove what is kept (project/apps-project/downloads.ts). A file's name must follow from its content, as it is never asked
// about again.
const shelf = 'street-pieces', size = 'x-bytes'
let opened: Promise<Cache | null> | undefined
// Null where the browser has no store, or does not let the page use it. Everything is then fetched as before.
const open = () => opened ??= typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(shelf).catch(() => null)
let full = false

export async function keptFile(address: string): Promise<ArrayBuffer> {
  const store = await open(), found = await store?.match(address).catch(() => undefined)
  if (found) return found.arrayBuffer()
  // Kept once: the browser need not put it in its own store as well.
  const answer = await fetch(address, store ? { cache: 'no-store' } : undefined)
  if (!answer.ok) throw Error('A piece of the street did not arrive: ' + answer.status)
  const data = await answer.arrayBuffer()
  // A sign-in page of a public network is not a piece of the street.
  if (store && !full && !answer.headers.get('content-type')?.includes('html')) {
    const copy = new Response(data, { headers: { [size]: String(data.byteLength) } })
    // Without space the game goes on, and stops trying.
    store.put(address, copy).catch(() => { full = true })
  }
  return data
}

// What is kept, by address, in bytes.
export async function keptSizes(): Promise<Map<string, number>> {
  const store = await open(), sizes = new Map<string, number>()
  await Promise.all((await store?.keys() ?? []).map(async one => {
    sizes.set(new URL(one.url).pathname, Number((await store!.match(one))?.headers.get(size)) || 0)
  }))
  return sizes
}

export async function dropKept(addresses: Iterable<string>) {
  const store = await open()
  await Promise.all([...addresses].map(one => store?.delete(one)))
  full = false
}

// Files of an earlier release are of no more use.
export async function keepOnly(addresses: Iterable<string>, owns: (address: string) => boolean) {
  const wanted = new Set(addresses), store = await open()
  await dropKept((await store?.keys() ?? []).map(one => new URL(one.url).pathname).filter(one => owns(one) && !wanted.has(one)))
}
