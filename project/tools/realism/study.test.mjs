import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PerspectiveCamera, Vector3 } from 'three'
import { renderBatch, renderPose } from './study.mjs'

test('apply a real Three.js camera and reject a tier fallback', t => {
  const camera = new PerspectiveCamera()
  globalThis.document = { querySelector: () => ({dataset:{active:'high'}}) }
  globalThis.window = { renderStudy: () => window.__shot(camera) }
  t.after(() => { delete globalThis.window; delete globalThis.document })
  const pose = { position:[2, 1, 3], target:[2, 1, 0], fov:50, tier:'high' }
  renderPose(pose)
  assert.equal(camera.fov, 50)
  assert.deepEqual(camera.position.toArray(), pose.position)
  assert.ok(camera.getWorldDirection(new Vector3()).equals(new Vector3(0, 0, -1)))
  assert.throws(() => renderPose({ ...pose, tier:'low' }), /fallback/)
})

test('one page and one load per scene configuration', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'study-'))
  t.after(() => rmSync(dir,{ recursive:true, force:true }))
  const visits = []
  let pages = 0, draws = 0, closed = 0
  const page = {
    on() {}, setViewportSize() {}, waitForFunction() {},
    goto(url) { visits.push(url) },
    evaluate() { draws++; return 'data:image/png;base64,YQ==' },
    close() { closed++ },
  }
  const fake = { newPage() { pages++; return page } }
  const requests = ['day','night','day'].map((time,i) => ({
    camera:{ size:[200,100], tier:'high', block:false, time, fov:50+i }, file:join(dir,String(i)),
  }))
  await renderBatch(fake, 'http://localhost', requests)
  assert.deepEqual([pages,visits.length,draws,closed],[1,2,3,1])
  assert.ok(visits.every(url => url.includes('studyCapture=1')))
})
