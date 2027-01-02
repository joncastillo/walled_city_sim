import { existsSync, readFileSync } from 'node:fs'

// The files of the simple street in a build, for tools/make-simple.mjs and the release.
export const simpleFile = /^simple\/(?:low|mid|high)\/(?:street\.json|street-[0-9a-f]{16}\.bin|(?:colours|glow)-\d+-[0-9a-f]{16}\.webp)$/

// All that a graphics setting needs, as paths in the build. Stops when one of them is missing.
export function simpleFiles(dist, tier) {
  const folder = 'simple/' + tier + '/', list = folder + 'street.json'
  const { file, colours, glow } = JSON.parse(readFileSync(dist + '/' + list, 'utf8'))
  const files = [list, ...[file, ...colours, ...glow].map(name => folder + name)]
  for (const name of files) if (!simpleFile.test(name) || !existsSync(dist + '/' + name)) throw Error('Missing or invalid file: ' + name)
  return files
}
