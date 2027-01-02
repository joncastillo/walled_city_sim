// The photos a former resident adds. Each is drawn again as a smaller JPEG, which leaves out its hidden details.
const LONGEST = 2400, MOST_BYTES = 3.9 * 2 ** 20
export const MOST_PHOTOS = 5

async function open(file) {
  const image = new Image(), address = URL.createObjectURL(file)
  image.src = address
  try { await image.decode() } finally { URL.revokeObjectURL(address) }
  return image
}

// Large enough to keep small lettering on signs.
async function smaller(file) {
  const image = await open(file), scale = Math.min(1, LONGEST / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = Object.assign(document.createElement('canvas'),
    { width: Math.round(image.naturalWidth * scale), height: Math.round(image.naturalHeight * scale) })
  const paper = canvas.getContext('2d')
  paper.fillStyle = '#fff'
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.drawImage(image, 0, 0, canvas.width, canvas.height)
  for (const quality of [.88, .75, .55]) {
    const photo = await new Promise(done => canvas.toBlob(done, 'image/jpeg', quality))
    if (photo && photo.size <= MOST_BYTES) return photo
  }
  throw new Error('The photo is too large')
}

// 'list' shows the photos. 'onchange' runs after one is added or taken away.
export function photoTray(list, { onchange, label }) {
  let photos = []
  function draw() {
    list.replaceChildren(...photos.map(photo => {
      const item = document.createElement('li'), drop = document.createElement('button')
      drop.type = 'button'
      drop.textContent = label()
      drop.onclick = () => {
        URL.revokeObjectURL(photo.address)
        photos = photos.filter(other => other !== photo)
        draw()
        onchange()
      }
      item.append(Object.assign(new Image(), { src: photo.address, alt: '' }), drop)
      return item
    }))
  }
  return {
    get count() { return photos.length },
    draw,
    // Returns the word key of what went wrong, or an empty text.
    async add(files) {
      let wrong = ''
      for (const file of files) {
        if (photos.length >= MOST_PHOTOS) { wrong = 'tooMany'; break }
        try {
          const small = await smaller(file)
          photos.push({ file: small, address: URL.createObjectURL(small) })
        } catch { wrong = 'badPhoto' }
      }
      draw()
      return wrong
    },
    clear() {
      for (const photo of photos) URL.revokeObjectURL(photo.address)
      photos = []
      draw()
    },
    into(form) { for (const photo of photos) form.append('photo', photo.file, 'photo.jpg') },
  }
}
