// Only publish a scene whose listed files were written by this export. A
// previous release on disk must not hide a missing chunk or a wrong tier.
export function checkReadyManifest(world, tier, saved) {
  if (world?.tier !== tier) throw Error('Expected a ' + tier + ' export but the browser built ' + world?.tier + '.')
  if (!world.pieces?.length) throw Error('The game did not write any pieces. Rebuild the source before exporting.')
  const prefix = tier === 'low' ? '' : tier + '-'
  const piece = new RegExp('^' + prefix + '[a-f0-9]{16}$')
  const texture = new RegExp('^' + prefix + '[a-f0-9]{16}\\.png$')
  function requireFile(name, pattern) {
    if (!pattern.test(name) || !saved.has(name)) throw Error('Missing or invalid ' + tier + ' scenery file: ' + name)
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
