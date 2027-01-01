// Keep this list narrow: a client release keeps the packed object and texture layout.
const clientFiles = new Set([
  'README.md', 'package.json',
  'project/apps/graphics-setup.ts', 'project/tools/graphics-setup.test.mjs',
  'project/apps/weather.ts',
  // Canvas overlays and their offline sources never enter the scenery packs.
  'project/apps/walking-map/drawing.ts', 'project/apps/walking-map/sheet.ts',
  'project/apps/walking-map/surroundings.json', 'project/tools/city/surroundings.py',
  'project/tools/city/test_chart.py',
  // Private evidence, workflow documentation and website-only notes.
  'AGENTS.md', 'agentic_workflows/WORKFLOW.md', 'agentic_workflows/subtasks/03B-places.md',
  'agentic_workflows/subtasks/period-variants.md',
  'project/progress/site-notes.js', 'project/progress/index.html',
  'project/tools/city/connections.py', 'project/tools/city/test_connections.py',
  'project/tools/city/references.py', 'project/tools/city/test_references.py',
  'project/tools/city/utility_evidence.sql', 'project/tools/period-variants/comparisons.json',
  'tools/period-variants/choose.py', 'tools/period-variants/test_choose.py',
  'project/components/weather/rain/index.ts',
  'project/engine/fixture-lights.ts', 'project/engine/lighting/look.ts',
  'project/world/kowloon/ground/tung-tau-tsuen/shops/traffic.ts',
  'project/tools/publish.mjs', 'project/tools/check-ready.mjs',
  'project/tools/deploy-files.mjs', 'project/tools/deploy-files.test.mjs',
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
