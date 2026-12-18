// Portable metadata. Image paths are relative to an injected surfaces root.
// spanM is the documented repeat width in metres. Null means unverified.
export const scanCatalog = {
  brown_leather: { layout: 'relief', spanM: null },
  concrete_floor_worn_001: { layout: 'floor', spanM: 3 },
  cracked_concrete_wall: { layout: 'split', spanM: null },
  dirty_tiles: { layout: 'split', spanM: 2.26 },
  painted_metal_shutter: { layout: 'split', spanM: 2 },
  green_metal_rust: { layout: 'split', spanM: 1 },
  rusty_metal_02: { layout: 'split', spanM: 1 },
  peeling_painted_wall: { layout: 'split', spanM: 1.8 },
  plastered_wall: { layout: 'plaster', spanM: 2 },
  weathered_brown_planks: { layout: 'split', spanM: 1.8 },
  wood_table_001: { layout: 'flat', spanM: null }
} as const

export type ScanId = keyof typeof scanCatalog
export type ScanChannel = 'Diffuse' | 'nor_gl' | 'Rough'

export function scanFile(id: ScanId, channel: ScanChannel, high: boolean, fullFloor = false) {
  const layout = scanCatalog[id].layout
  if (layout === 'relief' && channel === 'Diffuse') {
    throw new Error('Supply the base colour map for ' + id)
  }
  let folder = ''
  if (layout === 'plaster' && high) folder = '2k/'
  if (layout === 'floor' && high && fullFloor) folder = '4k/'
  if (layout === 'split') folder = high && channel !== 'Rough' ? '2k/' : '1k/'
  return id + '/' + folder + channel + '.jpg'
}
