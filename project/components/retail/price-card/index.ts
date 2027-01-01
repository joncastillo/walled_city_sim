import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded } from '../../../materials/painted'

// A brush-written price on a torn piece of carton, held on a split bamboo stick.
// Origin at the foot of the stick; the writing faces +z.
export function priceCard(name: string, price: string, width = .11, stick = .08) {
  const g = new T.Group(), height = width * .68
  const r = random(name.charCodeAt(0) + price.length * 71)
  const map = canvasMap(256, 176, c => {
    c.fillStyle = '#c9a86a'
    c.fillRect(0, 0, 256, 176)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = r() < .5 ? '#7a5a2a2a' : '#f0deb02a'
      c.fillRect(r() * 256, r() * 176, 1 + r() * 5, 1)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#1d140c'
    c.font = '900 ' + Math.min(86, 224 / name.length) + 'px "KaiTi", "Noto Serif CJK TC", serif'
    c.fillText(name, 128, 58)
    c.fillStyle = '#9c2416'
    c.font = 'bold 62px "Comic Sans MS", cursive'
    c.fillText(price, 128, 134, 220)
    c.fillStyle = '#4a2c1233'
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(r() * 256, r() * 176, 6 + r() * 20, 0, 7)
      c.fill()
    }
  })
  const face = new T.PlaneGeometry(width, height, 6, 4)
  const p = face.attributes.position
  // Ragged edge and a slight bow, so it does not read as a printed plate.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    if (Math.abs(x) > width * .49 || Math.abs(y) > height * .49) p.setXY(i, x + (r() - .5) * .006, y + (r() - .5) * .006)
    p.setZ(i, (x / width) ** 2 * .012)
  }
  face.computeVertexNormals()
  const card = new T.Mesh(face, new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 }))
  card.position.set(0, stick + height / 2 - .012, .004)
  card.rotation.z = (r() - .5) * .14
  g.add(card)
  rod(g, [0, 0, 0], [0, stick + height * .35, 0], .0028, '#8d7443', 6)
  return g
}

// A painted carton card with real thickness and a plain back, gripped in the split top of a bamboo stick.
type Picture = 'cardgamngau' | 'cardhagon'
const pictured = new Map<Picture, T.Material[]>()

// The front, the dark pulp seen at the cut edge and the back. All three follow the outline of the painted picture.
export function cartonLayers(picture: Picture) {
  let made = pictured.get(picture)
  if (made) return made
  let drawFront!: CanvasRenderingContext2D, drawBack!: CanvasRenderingContext2D
  const front = canvasMap(512, 256, c => { drawFront = c; c.fillStyle = '#eadfbe'; c.fillRect(0, 0, 512, 256) }, true)
  const back = canvasMap(256, 128, c => { drawBack = c; c.fillStyle = '#a98a60'; c.fillRect(0, 0, 256, 128) }, true)
  onceLoaded(picture, image => {
    const solid = picture === 'cardhagon'
    const r = random(solid ? 7123 : 5209)
    const c = drawFront
    // The solid card has its own cut outline. Keep paper under any gaps in the artwork.
    if (!solid) c.clearRect(0, 0, 512, 256)
    c.drawImage(image, 0, 0, 512, 256)
    // Wear stays on the card: nothing is painted outside its outline.
    c.globalCompositeOperation = 'source-atop'
    // Damp has crept up from the foot and dried with a brown tide line.
    const damp = c.createLinearGradient(0, 168, 0, 256)
    damp.addColorStop(0, 'rgba(112,78,34,0)')
    damp.addColorStop(1, 'rgba(112,78,34,.34)')
    c.fillStyle = damp
    c.fillRect(0, 168, 512, 88)
    c.strokeStyle = 'rgba(116,80,34,.3)'
    c.lineWidth = 2.5
    c.beginPath()
    for (let x = 0; x <= 512; x += 16) c.lineTo(x, 224 + Math.sin(x / 61) * 9 + (r() - .5) * 7)
    c.stroke()
    // Greasy thumb marks at the corner the seller takes it by.
    for (const [x, y, size] of [[452, 210, 30], [430, 232, 19]]) {
      const grease = c.createRadialGradient(x, y, 2, x, y, size)
      grease.addColorStop(0, 'rgba(92,60,22,.3)')
      grease.addColorStop(1, 'rgba(92,60,22,0)')
      c.fillStyle = grease
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // Paper tooth, then fly specks, thickest towards the top where flies settle.
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 2 ? 'rgba(104,78,40,.16)' : 'rgba(255,246,218,.18)'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1)
    }
    c.fillStyle = 'rgba(48,30,14,.6)'
    for (let i = 0; i < 34; i++) {
      c.beginPath()
      c.arc(r() * 512, r() * r() * 256, .6 + r() * 1.5, 0, 7)
      c.fill()
    }
    if (solid) {
      // Contact under the rolled lip of the brass tack.
      const shade = c.createRadialGradient(255, 25, 11, 255, 25, 17)
      shade.addColorStop(0, '#442405ba')
      shade.addColorStop(1, '#44240500')
      c.fillStyle = shade
      c.fillRect(238, 8, 34, 34)
    }
    c.globalCompositeOperation = 'source-over'
    front.needsUpdate = true

    const b = drawBack
    if (!solid) {
      b.clearRect(0, 0, 256, 128)
      b.drawImage(image, 0, 0, 256, 128)
    }
    b.globalCompositeOperation = 'source-in'
    b.fillStyle = '#a98a60'
    b.fillRect(0, 0, 256, 128)
    b.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 900; i++) {
      b.fillStyle = i % 2 ? 'rgba(74,50,24,.25)' : 'rgba(234,208,160,.22)'
      b.fillRect(r() * 256, r() * 128, 1 + r() * 5, 1)
    }
    b.fillStyle = 'rgba(84,56,26,.28)'
    b.fillRect(0, 98, 256, 30)
    b.globalCompositeOperation = 'source-over'
    back.needsUpdate = true
  })
  const layer = (map: T.Texture, color: string, side: T.Side) => new T.MeshLambertMaterial({ map, color, side, alphaTest: .5, emissive: '#24201a' })
  const face = picture === 'cardhagon' ? pressedCarton(front) : layer(front, '#ffffff', T.FrontSide)
  made = [face, layer(back, '#8f7a5c', T.FrontSide), layer(back, '#ffffff', T.BackSide)]
  pictured.set(picture, made)
  return made
}

// Keep the ink flat. Only the pressed fibres break up the reflection.
function pressedCarton(map: T.Texture) {
  const grain = canvasMap(512, 256, c => {
    const r = random(429)
    c.fillStyle = '#80df80'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 19000; i++) {
      c.fillStyle = r() < .5 ? '#24a05070' : '#ffffc070'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 3, .5 + r())
    }
  })
  grain.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, bumpMap: grain, bumpScale: .65, roughnessMap: grain, roughness: 1, emissive: '#24201a',
  })
}

// The sheet is centred on its origin and faces +z. `foot` is where the stick is pushed in, in the returned group's space.
export function stakedCard(picture: Picture, sheet: T.BufferGeometry, height: number, position: T.Vector3, turn: T.Euler, foot: T.Vector3) {
  const g = new T.Group(), card = new T.Group(), bamboo = '#a18155'
  card.position.copy(position)
  card.rotation.copy(turn)
  cartonLayers(picture).forEach((material, i) => {
    const layer = new T.Mesh(sheet, material)
    layer.position.z = -.0009 * i
    card.add(layer)
  })
  // The split stick: a short lip over the face, a longer tongue up the back and the joint under the cut edge.
  const low = -height / 2
  box(card, [0, low + .0015, .0006], [.0065, .011, .0016], bamboo)
  box(card, [0, low - .006, -.0017], [.0072, .006, .0062], bamboo)
  const rise = -low + .004, lean = -.0027
  box(card, [0, low / 2 - .002, -.00465], [.0065, Math.hypot(rise, lean), .0024], bamboo).rotation.x = Math.atan(lean / rise)
  card.updateMatrix()
  const joint = new T.Vector3(0, low - .007, -.002).applyMatrix4(card.matrix)
  rod(g, foot.toArray(), joint.toArray(), .0033, bamboo, 8)
  g.add(card)
  return g
}
