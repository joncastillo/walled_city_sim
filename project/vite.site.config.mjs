import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { publicChecklist } from './tools-project/public-checklist.mjs'

export default defineConfig({
  publicDir: false,
  plugins: [publicChecklist(), tailwindcss()],
  esbuild: { charset: 'ascii' },
  build: {
    outDir: '.local/site-dist',
    assetsDir: 'site-assets',
    rollupOptions: {
      input: ['index', 'compare', 'material-study', 'contributions', 'gpus', 'welcome', 'how-to-help']
        .map(page => 'progress/' + page + '.html'),
    },
  },
})
