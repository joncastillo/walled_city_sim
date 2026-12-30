import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { publicChecklist } from './tools/public-checklist.mjs'
import { unrealPreview } from './tools/unreal-preview.mjs'

export default defineConfig({
  publicDir: false,
  plugins: [publicChecklist(), unrealPreview(), tailwindcss()],
  esbuild: { charset: 'ascii' },
  build: {
    outDir: '.local/site-dist',
    assetsDir: 'site-assets',
    rollupOptions: {
      input: ['index', 'compare', 'material-study', 'reconstruction/full-city/reading', 'contributions', 'shop', 'welcome', 'how-to-help']
        .map(page => 'progress/' + page + '.html')
        .concat('progress/reconstruction/2026-12-31/index.html'),
    },
  },
})
