// Only publish a scene whose listed files were written by this export. A
// previous release on disk must not hide a missing chunk or a wrong tier.
export function checkReadyManifest(world, tier, saved) {
  validate(world, tier, name => saved.has(name))
}

export function readyFiles(world, tier) {
  const files = new Set()
  validate(world, tier, name => {
    files.add(name.endsWith('.png') ? name : name + '.bin')
    return true
  })
  return files
}

function validate(world, tier, exists) {
  if (world?.tier !== tier) throw Error('Expected a ' + tier + ' export but the browser built ' + world?.tier + '.')
  if (!Array.isArray(world.pieces) || !world.pieces.length) throw Error('The game did not write any pieces. Rebuild the source before exporting.')
  const prefix = tier === 'low' ? '' : tier + '-'
  const piece = new RegExp('^' + prefix + '[a-f0-9]{16}$')
  const texture = new RegExp('^' + prefix + '[a-f0-9]{16}\\.png$')
  function requireFile(name, pattern) {
    if (typeof name !== 'string' || !pattern.test(name) || !exists(name)) throw Error('Missing or invalid ' + tier + ' scenery file: ' + name)
  }
  for (const name of [world.lamps, world.kept, world.blocks, ...world.pieces.map(part => part.file)]) {
    requireFile(name, piece)
  }
  for (const name of world.textures ?? []) requireFile(name, texture)
  for (const [name, preview] of Object.entries(world.previews ?? {})) {
    requireFile(name, texture)
    requireFile(preview, texture)
  }
}

// Check the URL seen by Graphics setup as well as the GET used by the loader.
// File names must pass the same checks as an export before we request them.
export async function checkLivePack(tier, expected) {
  const file = (tier === 'low' ? 'phone' : tier) + '.json'
  const signal = AbortSignal.timeout(15000)
  async function read(name, type, method = 'HEAD') {
    const url = 'https://kowloon.joncastillo.dev/ready/' + name
    const response = await fetch(url, { method, signal, redirect: 'error' })
    const actual = response.headers.get('content-type')?.split(';')[0].trim()
    if (!response.ok || actual !== type) {
      await response.body?.cancel()
      throw Error(method + ' /ready/' + name + ' returned ' + response.status + ' ' + (actual ?? 'without a content type'))
    }
    return response
  }
  await read(file, 'application/json')
  const source = await (await read(file, 'application/json', 'GET')).text()
  if (expected !== undefined && source !== expected) throw Error('/ready/' + file + ' differs from this build')
  const world = JSON.parse(source)
  validate(world, tier, () => true)
  await read(world.pieces[0].file + '.bin', 'application/octet-stream')
  if (world.textures?.length) await read(world.textures[0], 'image/png')
  return world.pieces.length
}
