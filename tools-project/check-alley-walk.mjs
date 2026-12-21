// Walk from the sink past the noodle workshop and repair stall, then return.
import { webkit, chromium, devices } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const server = await preview({ configFile:false, preview:{host:'127.0.0.1',port:0} })
let browser
try {
  browser = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath:process.env.WEBKIT_PATH })
    : await chromium.launch({ executablePath:process.env.CHROMIUM_PATH })
  const page = await browser.newPage({ ...devices['iPhone 14 Pro Max'], defaultBrowserType:undefined })
  let loads = 0
  const errors = []
  page.on('request', r => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) loads++ })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.text().startsWith('walk ')) console.log(m.text()) })
  await page.goto(server.resolvedUrls.local[0] + '?start=alley&stats' + (process.argv.includes('--safe') ? '&safe=1' : ''), {waitUntil:'commit'})
  await page.waitForFunction(() => window.kowloonStats, null, {timeout:200000})
  const result = await page.evaluate(async () => {
    const scene = window.sceneEntities('scene').next().value.node
    const player = scene.children.find(o => Math.abs(o.position.x+.19)<.001 && Math.abs(o.position.z-4.15)<.001)
    if (!player) throw Error('Alley start not found')
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const key = (code,down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup',{code}))
    const log = () => {
      const {calls,triangles,geometries,textures,textureMB} = window.kowloonStats
      console.log('walk '+[player.position.z.toFixed(1),calls,triangles,geometries,textures,textureMB].join(' '))
    }
    log()
    key('ShiftLeft',true)
    for (const [code,target,sign] of [['KeyW',-7,-1],['KeyS',4,1]]) {
      key(code,true)
      for (let i=0;sign*(target-player.position.z)>0;i++) {
        if(i>900) throw Error('Walk blocked at '+player.position.z)
        await frame()
        if (i%25===0) log()
      }
      key(code,false)
      for (let i=0;i<8 || scene.userData.waitingMeshes;i++) {
        if (i>900) throw Error('Mesh uploads did not finish')
        await frame()
      }
      log()
    }
    key('ShiftLeft',false)
    return { lost:document.querySelector('canvas').getContext('webgl2').isContextLost(), mode:document.querySelector('#textures').options[0].textContent }
  })
  console.log(result)
  assert.equal(loads,1)
  assert.deepEqual(errors,[])
  assert.equal(result.lost,false)
  if (process.argv.includes('--safe')) assert.equal(result.mode,'Lighter graphics')
} finally {
  await browser?.close()
  await server.close()
}
