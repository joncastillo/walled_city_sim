// Read and check what the lived-there page sends: a recording, photos and a mark on one of our pictures.
const SOUND = 12 * 2 ** 20, PHOTO = 4 * 2 ** 20, PHOTOS = 5
export const MOST = 27 * 2 ** 20
export const TYPES = { webm: 'audio/webm', m4a: 'audio/mp4', ogg: 'audio/ogg', jpg: 'image/jpeg' }

// Judge a file by its first bytes, because the sender can claim any type.
function soundType(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12)), text = String.fromCharCode(...b)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'webm'
  if (text.slice(4, 8) === 'ftyp') return 'm4a'
  if (text.startsWith('OggS')) return 'ogg'
}
const isFile = value => value && typeof value !== 'string' && value.size > 0

export async function soundOf(form, fail) {
  const sound = form.get('sound')
  if (!isFile(sound)) return null
  if (sound.size > SOUND) fail(413, 'The recording is too long')
  const bytes = await sound.arrayBuffer(), type = soundType(bytes)
  if (!type) fail(415, 'Use a WebM, MP4 or Ogg recording')
  return { bytes, type }
}

// The page draws each photo again as a JPEG, which leaves out its hidden details such as the location.
export async function photosOf(form, { fail, imageType }) {
  const sent = form.getAll('photo').filter(isFile)
  if (sent.length > PHOTOS) fail(400, 'Send up to five photos at a time')
  const photos = []
  for (const photo of sent) {
    if (photo.size > PHOTO) fail(413, 'The photo is too large')
    const bytes = await photo.arrayBuffer()
    if (imageType(bytes) !== 'jpg') fail(415, 'Use JPEG photos')
    photos.push({ bytes, type: 'jpg' })
  }
  return photos
}

// Which of our pictures it is about. A wrong one has a pin, in thousandths of the picture's width and height.
export function markOf(form, fail) {
  const scene = form.get('scene'), verdict = form.get('verdict')
  if (!scene) return { scene: null, verdict: null, x: null, y: null }
  if (!/^[a-z0-9-]{1,40}$/.test(scene) || !['right', 'wrong'].includes(verdict)) fail(400, 'Unknown picture')
  if (verdict === 'right') return { scene, verdict, x: null, y: null }
  const [x, y] = ['x', 'y'].map(name => /^\d{1,4}$/.test(form.get(name) ?? '') ? Number(form.get(name)) : -1)
  if (x < 0 || y < 0 || x > 1000 || y > 1000) fail(400, 'Mark the place on the picture')
  return { scene, verdict, x, y }
}
