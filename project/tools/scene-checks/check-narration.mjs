// node tools/scene-checks/check-narration.mjs [--coverage]
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const home = 'game/documentary'
const ids = new Set()
let lines = 0, unrecorded = 0, nearLines = 0
for (const file of readdirSync(home + '/lines').filter(f => f.endsWith('.json'))) {
  for (const entry of JSON.parse(readFileSync(home + '/lines/' + file, 'utf8'))) {
    assert.ok(entry.id && entry.title && (entry.lines?.length || entry.near?.length), file + ' ' + entry.id)
    assert.ok(!ids.has(entry.id), 'Duplicate id ' + entry.id)
    ids.add(entry.id)
    const spoken = [...(entry.read ? [['read', entry.read]] : []), ...(entry.lines || []).map((l, i) => [String(i), l]), ...(entry.near || []).map((l, i) => ['near' + i, l])]
    nearLines += entry.near?.length || 0
    spoken.forEach(([i, line]) => {
      assert.ok(line.en?.trim() && line.source?.trim(), entry.id + ' needs words and a source')
      lines++
      for (const code of ['en', 'yue', 'tl', 'hi', 'de', 'fr', 'es']) if (line[code] && !existsSync('public/narration/' + entry.id + '-' + i + '-' + code + '.mp3')) unrecorded++
    })
  }
}
console.log(ids.size + ' things, ' + lines + ' lines, ' + nearLines + ' near lines, ' + unrecorded + ' clips not recorded')

if (process.argv.includes('--coverage')) {
  const { createServer } = await import('vite')
  const { chromium } = await import('playwright')
  const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    await page.goto(server.resolvedUrls.local[0] + '?area=lane')
    await page.waitForFunction(() => window.__scene && document.querySelector('#startup').hidden, null, { timeout: 200000 })
    const found = await page.evaluate(async () => {
      const used = {}, bare = {}
      let total = 0, tagged = 0
      window.__scene.traverseVisible(o => {
        if (!o.isMesh) return
        let id, name = ''
        for (let p = o; p; p = p.parent) { id ??= p.userData.doc; name ||= p.name }
        // A batched mesh is counted part by part, so an untagged part inside it still shows.
        const { position } = o.geometry.attributes, index = o.geometry.index
        let start = 0
        for (const [end, part] of o.userData.docs ?? [[null, id]]) {
          total++
          const from = start
          start = end
          if (part) { tagged++; used[part] = (used[part] || 0) + 1; continue }
          let at
          if (end === null) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
            at = o.geometry.boundingSphere.center.clone()
          } else {
            const v = index ? index.getX(from * 3) : from * 3
            at = o.position.clone().set(position.getX(v), position.getY(v), position.getZ(v))
          }
          at.applyMatrix4(o.matrixWorld)
          const key = [Math.round(at.x / 2) * 2, Math.round(at.y / 2) * 2, Math.round(at.z / 2) * 2].join(',')
          const b = bare[key] ??= { n: 0, names: new Set() }
          b.n++
          if (name) b.names.add(name)
        }
      })
      return { total, tagged, used, bare: Object.entries(bare).sort((a, b) => b[1].n - a[1].n).slice(0, 60).map(([at, b]) => at + ' x' + b.n + ' ' + [...b.names].slice(0, 6).join(' ')) }
    })
    console.log(found.tagged + ' of ' + found.total + ' meshes tagged')
    console.log('Tags without lines:', Object.keys(found.used).filter(id => !ids.has(id)).join(' ') || 'none')
    console.log('Untagged, by place (x,y,z):\n' + found.bare.join('\n'))
  } finally {
    await browser.close()
    await server.close()
  }
}
