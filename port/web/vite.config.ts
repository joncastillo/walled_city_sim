import { defineConfig } from 'vite'
import { scoring } from './tools/workflow/scoring'

export default defineConfig({
  plugins: [scoring()],
  server: {
    host: '127.0.0.1',
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**', '**/database/**', '**/*.sqlite*'] },
  },
  build: { rollupOptions: { input: ['index.html', 'progress/index.html'] } },
})
