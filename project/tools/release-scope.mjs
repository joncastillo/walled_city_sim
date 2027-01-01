// Keep this list narrow: a client release keeps the packed object and texture layout.
const clientFiles = new Set([
  'README.md', 'package.json',
  'project/apps/graphics-setup.ts', 'project/tools/graphics-setup.test.mjs',
  'project/apps/weather.ts',
  'project/components/weather/rain/index.ts',
  'project/engine/fixture-lights.ts', 'project/engine/lighting/look.ts',
  'project/world/kowloon/ground/tung-tau-tsuen/shops/traffic.ts',
  'project/tools/publish.mjs', 'project/tools/check-ready.mjs',
  'project/tools/ready-manifest.mjs', 'project/tools/release-scope.mjs',
  'project/tools/release-scope.test.mjs', 'project/tools/public-board.mjs',
])

export function assertClientOnly(paths) {
  const scenery = paths.filter(path => !clientFiles.has(path) &&
    !path.startsWith('project/docs/') && !path.startsWith('project/tools/rented-agents/') &&
    !path.startsWith('project/tools/chunks/'))
  if (scenery.length) {
    throw Error('These changes need a full scenery release: ' +
      scenery.slice(0, 12).join(', ') + (scenery.length > 12 ? ' ...' : ''))
  }
}
