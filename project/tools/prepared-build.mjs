// Read-only checks shared by Admin review and the publisher.
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readyFiles } from './ready-manifest.mjs'

export function checkPrepared(commit, dist = 'dist') {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw Error('Expected a full build commit.')
  function file(name) {
    const info = lstatSync(join(dist, name), { throwIfNoEntry: false })
    if (!info?.isFile() || !info.size) throw Error('Missing or empty build file: ' + name + '.')
    return info
  }
  const index = file('index.html')
  const html = readFileSync(join(dist, 'index.html'), 'utf8')
  const version = html.match(/\bVersion ([a-f0-9]{9,40}) /)?.[1]
  if (!version || !commit.startsWith(version)) {
    throw Error('Browser build ' + (version || 'unknown') + ' does not match ' + commit.slice(0, 9) + '.')
  }
  const assets = [...html.matchAll(/(?:src|href)="\/(assets\/[\w.-]+\.(?:js|css))"/g)]
  if (!assets.some(match => match[1].endsWith('.js'))) throw Error('Missing browser entry script.')
  for (const [, asset] of assets) file(asset)
  for (const [tier, name] of [['low', 'phone'], ['mid', 'mid'], ['high', 'high']]) {
    const manifest = 'ready/' + name + '.json'
    if (file(manifest).mtimeMs < index.mtimeMs) throw Error(manifest + ' predates the browser build.')
    const world = JSON.parse(readFileSync(join(dist, manifest), 'utf8'))
    for (const chunk of readyFiles(world, tier)) file('ready/' + chunk)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    checkPrepared(process.argv[2])
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
