// Upload the full Unreal export. Only files named by the manifest and its glTF images are published.
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { lstat, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout } from 'node:timers/promises'

const [folder, ...extra] = process.argv.slice(2)
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env
if (!folder || extra.length || !/^[a-f0-9]{32}$/.test(account || '') || !token) {
  throw Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, then run node tools/chunks/publish.mjs EXPORT_FOLDER')
}

const root = resolve(folder)
const bucket = 'kowloon-scene-assets'
const endpoint = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/r2/buckets/' + bucket + '/objects/'
const chunkName = /^chunks\/-?\d+_-?\d+_-?\d+-([a-f0-9]{64})\.glb$/
const pictureName = /^\.\.\/(pictures\/([a-f0-9]{20})\.png)$/
const restUploadLimit = 300_000_000
const manifestName = 'manifest.json'
const manifestBytes = await readFile(join(root, manifestName))
const manifest = JSON.parse(manifestBytes)
if (!manifest.immutableAssetNames || !/^[a-f0-9]{64}$/.test(manifest.assetRevision) || !manifest.chunks?.length) {
  throw Error('Export the full city with tools/chunks/export.mjs first.')
}

async function plainFile(name) {
  const file = join(root, name)
  const info = await lstat(file)
  if (!info.isFile() || info.size < 1) throw Error('Cannot upload ' + name)
  return [file, info.size]
}

let credentials
async function s3Credentials() {
  const response = await fetch('https://api.cloudflare.com/client/v4/user/tokens/verify', {
    headers: { authorization: 'Bearer ' + token },
  })
  const data = await response.json()
  if (!response.ok || data.result?.status !== 'active' || !/^[a-f0-9]{32}$/.test(data.result?.id ?? '')) {
    throw Error('Could not verify the R2 token for multipart upload.')
  }
  // R2 uses the API token ID and the SHA-256 digest of its value for S3 authentication.
  const env = { ...process.env, AWS_ACCESS_KEY_ID: data.result.id,
    AWS_SECRET_ACCESS_KEY: createHash('sha256').update(token).digest('hex'), AWS_DEFAULT_REGION: 'auto' }
  delete env.AWS_SESSION_TOKEN
  delete env.AWS_PROFILE
  return env
}

async function uploadMultipart(file, name, type) {
  const env = await (credentials ??= s3Credentials())
  const args = ['s3', 'cp', file, 's3://' + bucket + '/unreal/' + name, '--only-show-errors',
    '--content-type', type, '--endpoint-url', 'https://' + account + '.r2.cloudflarestorage.com']
  await new Promise((done, fail) => {
    const child = spawn('aws', args, { env, stdio: ['ignore', 'ignore', 'inherit'] })
    child.once('error', fail)
    child.once('close', code => code === 0 ? done() : fail(Error('Multipart upload failed for ' + name)))
  })
}

async function upload(name, type) {
  const [file, size] = await plainFile(name)
  if (size >= restUploadLimit) return uploadMultipart(file, name, type)
  const url = endpoint + encodeURIComponent('unreal/' + name)
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + token, 'content-type': type, 'content-length': String(size) },
      body: createReadStream(file), duplex: 'half',
    }).catch(() => null)
    if (response?.ok) {
      const result = await response.json()
      if (result.success) return
    }
    await response?.body?.cancel().catch(() => {})
    if (response && response.status < 500 && response.status !== 429) {
      throw Error('R2 rejected ' + name + ' with HTTP ' + response.status)
    }
    await setTimeout(1000 * (attempt + 1))
  }
  throw Error('Could not upload ' + name)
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

const files = [...manifest.chunks.map(chunk => [chunk.file, 'model/gltf-binary']),
  ...[...pictures.keys()].map(name => [name, 'image/png'])]
let next = 0, done = 0
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < files.length) {
    await upload(...files[next++])
    if (++done % 100 === 0) console.log(done + ' of ' + files.length + ' scene files uploaded.')
  }
}))
if (!(await readFile(join(root, manifestName))).equals(manifestBytes)) throw Error('Manifest changed during upload.')
await upload(manifestName, 'application/json')
console.log('Published ' + files.length + ' files and manifest ' + manifest.assetRevision + '.')
