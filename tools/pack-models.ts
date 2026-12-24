// Build step that packs the 3D models. Cloudflare compresses scripts and pages but sends .glb files as they are, and
// a model is mostly plain numbers, so packing halves it. Nothing is lost: the game unpacks the same bytes.
// Each file keeps its name. engine/packed-models.ts knows a packed file by its first two bytes, so a browser may
// still hold the plain file of an earlier build, and the dev server can send plain files.
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'

// Every import of the Three.js loader gets the one that unpacks, so a new model needs no code of its own.
const loader = fileURLToPath(new URL('../engine/packed-models.ts', import.meta.url))

export function packModels(): Plugin {
  return {
    name: 'pack-models',
    config: () => ({ resolve: { alias: [{ find: /^three\/addons\/loaders\/GLTFLoader\.js$/, replacement: loader }] } }),
    generateBundle: {
      // After the other steps have added their files.
      order: 'post',
      handler(_options, bundle) {
        let before = 0, after = 0
        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset' || !file.fileName.endsWith('.glb')) continue
          const plain = Buffer.from(file.source as Uint8Array)
          if (plain.toString('latin1', 0, 4) !== 'glTF') throw Error('Not a model file: ' + file.fileName)
          const packed = gzipSync(plain, { level: 9 })
          if (packed.length < plain.length) file.source = packed
          before += plain.length
          after += Math.min(packed.length, plain.length)
        }
        if (before) this.info('Models: ' + (before / 1e6).toFixed(1) + ' MB packed to ' + (after / 1e6).toFixed(1) + ' MB')
      },
    },
  }
}
