// Lighting exports can extend a published scene without rewriting its chunks.
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

export function sceneManifest(world) {
  const manifest = { ...world, immutableAssetNames: true }
  delete manifest.assetRevision
  const assetRevision = createHash('sha256').update(JSON.stringify(manifest)).digest('hex')
  return { ...manifest, assetRevision }
}

export function checkSceneManifest(manifest) {
  if (!manifest?.immutableAssetNames || !Array.isArray(manifest.chunks) || !manifest.chunks.length ||
      sceneManifest(manifest).assetRevision !== manifest.assetRevision) {
    throw Error('Expected a verified Unreal scene manifest.')
  }
}

export function withLighting(base, lighting) {
  checkSceneManifest(base)
  if (!Array.isArray(lighting?.lamps) || !lighting.lamps.length) throw Error('The scene returned no lamps.')
  return sceneManifest({ ...base, lamps: lighting.lamps, sun: lighting.sun })
}

function geometryOf({ lamps, sun, assetRevision, ...geometry }) {
  return geometry
}

export function checkLightingOnly(base, next) {
  checkSceneManifest(base)
  checkSceneManifest(next)
  if (!Array.isArray(next.lamps) || !next.lamps.length ||
      !isDeepStrictEqual(geometryOf(base), geometryOf(next))) {
    throw Error('Lighting-only release requires the currently published scene geometry and metadata.')
  }
}
