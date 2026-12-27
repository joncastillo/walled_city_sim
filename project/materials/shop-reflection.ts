import * as T from 'three'
import { canvasMap } from './canvas-map'

// A dim room with one ceiling tube and a daylit doorway, for small glossy goods.
let map: T.Texture | undefined
export function shopReflection() {
  if (map) return map
  map = canvasMap(256, 128, c => {
    const room = c.createLinearGradient(0, 0, 0, 128)
    room.addColorStop(0, '#2f2a21')
    room.addColorStop(.5, '#191612')
    room.addColorStop(1, '#0b0a08')
    c.fillStyle = room
    c.fillRect(0, 0, 256, 128)
    c.filter = 'blur(1.5px)'
    c.fillStyle = '#fff3d6'
    for (const x of [30, 158]) c.fillRect(x, 27, 66, 6)
    c.fillStyle = '#62757a'
    for (const x of [8, 120]) c.fillRect(x, 48, 15, 34)
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

export function glossy(options: T.MeshPhongMaterialParameters, reflectivity = .2) {
  return new T.MeshPhongMaterial({ shininess: 70, specular: '#8a8272', envMap: shopReflection(),
    combine: T.MixOperation, reflectivity, ...options })
}

// An overcast street: pale sky, grey tenement band, dark road. For vehicle paint, chrome and glass.
let street: T.Texture | undefined
export function streetReflection() {
  if (street) return street
  street = canvasMap(256, 128, c => {
    const sky = c.createLinearGradient(0, 0, 0, 128)
    sky.addColorStop(0, '#cfd8dc')
    sky.addColorStop(.42, '#aeb7ba')
    sky.addColorStop(.5, '#6e6c66')
    sky.addColorStop(.62, '#3b3935')
    sky.addColorStop(1, '#161513')
    c.fillStyle = sky
    c.fillRect(0, 0, 256, 128)
    c.filter = 'blur(1px)'
    c.fillStyle = '#4d4b46'
    for (let x = 0; x < 256; x += 21) c.fillRect(x, 44 + (x * 7 % 13), 15, 22)
    c.fillStyle = '#e9e7de'
    c.fillRect(150, 8, 40, 10)
  })
  street.mapping = T.EquirectangularReflectionMapping
  return street
}

// A narrow lane between tall walls: a slit of daylight far overhead, lit doorways and windows, a tube lamp and
// the dark run of pipes. For the glass of windows that face it. The layout is invented.
let lane: T.Texture | undefined
export function laneReflection() {
  if (lane) return lane
  lane = canvasMap(256, 128, c => {
    const wall = c.createLinearGradient(0, 0, 0, 128)
    wall.addColorStop(0, '#8d9aa0')
    wall.addColorStop(.14, '#3b403d')
    wall.addColorStop(.5, '#2a2620')
    wall.addColorStop(1, '#0d0c0a')
    c.fillStyle = wall
    c.fillRect(0, 0, 256, 128)
    c.filter = 'blur(1px)'
    // Ragged roof edges against the slit of sky.
    c.fillStyle = '#252724'
    for (let x = 0; x < 256; x += 17) c.fillRect(x, 8 + (x * 7 % 19), 11, 12)
    c.fillStyle = '#b98b52'
    for (const [x, y, w, h] of [[14, 52, 13, 30], [92, 40, 18, 16], [141, 58, 11, 26], [205, 44, 20, 15]]) c.fillRect(x, y, w, h)
    c.fillStyle = '#14130f'
    for (const x of [14, 92, 141, 205]) c.fillRect(x + 5, 36, 2, 50)
    c.fillStyle = '#e8f2ea'
    c.fillRect(48, 38, 30, 3); c.fillRect(170, 33, 24, 3)
    c.fillStyle = '#100f0c'
    for (const x of [36, 120, 124, 188, 240]) c.fillRect(x, 0, 3, 128)
    for (const y of [27, 66]) c.fillRect(0, y, 256, 2)
  })
  lane.mapping = T.EquirectangularReflectionMapping
  return lane
}
