// Upload the full Unreal export. Only files named by the manifest and its glTF images are published.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { lstat, readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { checkLightingOnly, checkSceneManifest } from './scene-manifest.mjs'

const [folder, ...extra] = process.argv.slice(2)
const lightingOnly = extra.includes('--lighting-only')
const dryRun = extra.includes('--dry-run')
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env
if (!folder || extra.some(flag => flag !== '--lighting-only' && flag !== '--dry-run')) {
  throw Error('Usage: node tools/chunks/publish.mjs EXPORT_FOLDER [--lighting-only] [--dry-run]')
}
if (!dryRun && (!/^[a-f0-9]{32}$/.test(account || '') || !token)) {
  throw Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to publish.')
}

const root = resolve(folder)
const bucket = 'kowloon-scene-assets'
const endpoint = 'https://' + account + '.r2.cloudflarestorage.com'
const remote = 's3://' + bucket + '/unreal/'
const chunkName = /^chunks\/-?\d+_-?\d+_-?\d+-([a-f0-9]{64})\.glb$/
const pictureName = /^\.\.\/(pictures\/([a-f0-9]{20})\.png)$/
const manifestName = 'manifest.json'
const manifestBytes = await readFile(join(root, manifestName))
const manifest = JSON.parse(manifestBytes)
checkSceneManifest(manifest)

async function plainFile(name) {
  const file = join(root, name)
  const info = await lstat(file)
  if (!info.isFile() || info.size < 1) throw Error('Cannot upload ' + name)
  return [file, info.size]
}

async function s3Credentials() {
  const response = await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', {
    headers: { authorization: 'Bearer ' + token },
  })
  const data = await response.json()
  if (!response.ok || data.result?.status !== 'active' || !/^[a-f0-9]{32}$/.test(data.result?.id ?? '')) {
    throw Error('Could not verify the R2 token for S3 upload.')
  }
  // R2 uses the API token ID and the SHA-256 digest of its value for S3 authentication.
  const env = { ...process.env, AWS_ACCESS_KEY_ID: data.result.id,
    AWS_SECRET_ACCESS_KEY: createHash('sha256').update(token).digest('hex'), AWS_DEFAULT_REGION: 'auto' }
  delete env.AWS_SESSION_TOKEN
  delete env.AWS_PROFILE
  return env
}

function aws(env, args) {
  return new Promise((done, fail) => {
    const child = spawn('aws', [...args, '--endpoint-url', endpoint],
      { env, stdio: ['ignore', 'inherit', 'inherit'] })
    child.once('error', fail)
    child.once('close', code => code === 0 ? done() : fail(Error('R2 upload failed (' + code + ').')))
  })
}

if (lightingOnly) {
  const response = await fetch('https://kowloon.joncastillo.dev/unreal-scene/manifest.json', {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'accept-encoding': 'identity' },
  })
  if (!response.ok) throw Error('Could not check the published Unreal manifest: ' + response.status)
  const etag = response.headers.get('etag')
  if (!/^"[a-f0-9]+(?:-\d+)?"$/.test(etag ?? '')) throw Error('The published manifest did not return a usable ETag.')
  const current = await response.json()
  checkLightingOnly(current, manifest)
  const base = (await readFile(join(root, 'lighting-base.txt'), 'utf8')).trim()
  if (base !== current.assetRevision) throw Error('Unreal scene changed after the lighting export. Export again from the current manifest.')
  if (!dryRun) {
    const env = await s3Credentials()
    await publishManifest(env, etag)
  }
  console.log((dryRun ? 'Verified' : 'Published') + ' lighting for ' + manifest.chunks.length + ' existing Unreal chunks.')
  process.exit(0)
}

const pictures = new Map()
for (const chunk of manifest.chunks) {
  const match = chunkName.exec(chunk.file)
  if (!match) throw Error('Invalid chunk name in manifest')
  const [file, size] = await plainFile(chunk.file)
  const contents = await readFile(file)
  if (size !== chunk.bytes || contents.length < 20 || contents.readUInt32LE(8) !== size ||
      contents.toString('ascii', 0, 4) !== 'glTF' || contents.toString('ascii', 16, 20) !== 'JSON' ||
      createHash('sha256').update(contents).digest('hex') !== match[1]) {
    throw Error('Invalid export file ' + chunk.file)
  }
  const end = 20 + contents.readUInt32LE(12)
  if (end > contents.length) throw Error('Truncated glTF for ' + chunk.file)
  for (const image of JSON.parse(contents.toString('utf8', 20, end)).images || []) {
    const picture = pictureName.exec(image.uri)
    if (!picture) throw Error('Invalid picture reference in ' + chunk.file)
    pictures.set(picture[1], picture[2])
  }
}
for (const [name, hash] of pictures) {
  const [file] = await plainFile(name)
  if (!createHash('sha1').update(await readFile(file)).digest('hex').startsWith(hash)) {
    throw Error('Invalid export picture ' + name)
  }
}

const files = new Set([...manifest.chunks.map(chunk => chunk.file), ...pictures.keys()])
for (const dir of ['chunks', 'pictures']) {
  for (const name of await readdir(join(root, dir))) {
    if (!files.has(dir + '/' + name)) throw Error('Unexpected file in scene export: ' + dir + '/' + name)
  }
}
async function publishManifest(env, etag) {
  const file = join(root, manifestName)
  if (!(await readFile(file)).equals(manifestBytes)) throw Error('Manifest changed during upload.')
  if (etag) {
    await aws(env, ['s3api', 'put-object', '--bucket', bucket, '--key', 'unreal/' + manifestName,
      '--body', file, '--content-type', 'application/json', '--if-match', etag])
  } else {
    await aws(env, ['s3', 'cp', file, remote + manifestName, '--content-type', 'application/json', '--only-show-errors'])
  }
}

if (dryRun) {
  console.log('Verified ' + files.size + ' scene files.')
} else {
  const env = await s3Credentials()
  // Immutable names encode content. Identical sizes need no upload even if the local files were just regenerated.
  console.log('Syncing ' + files.size + ' verified scene files.')
  await aws(env, ['s3', 'sync', root, remote, '--size-only', '--no-follow-symlinks', '--exclude', '*',
    '--include', 'chunks/*', '--include', 'pictures/*', '--only-show-errors'])
  await publishManifest(env)
  console.log('Published ' + files.size + ' files and manifest ' + manifest.assetRevision + '.')
}
