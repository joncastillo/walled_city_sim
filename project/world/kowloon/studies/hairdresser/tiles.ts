import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tier } from '../../../../../engine/quality'
import { layout } from './layout'

export function tiles(width: number, height: number, floor = false) {
  function layer(relief: boolean) {
    const rng = random(74)
    const pixelsPerMetre = floor ? 256 : tier === 'high' ? 1024 : 384
    const map = canvasMap(Math.round(width * pixelsPerMetre), Math.round(height * pixelsPerMetre), c => {
      c.scale(pixelsPerMetre, pixelsPerMetre)
      c.fillStyle = relief ? '#222' : '#75685b'
      c.fillRect(0, 0, width, height)
      const pitch = .155
      for (let row = 0; row * pitch < height; row++) {
        for (let col = 0; col * pitch < width; col++) {
          const x = col * pitch + .002 + rng() * .003
          const y = row * pitch + .002 + rng() * .003
          const edge = pitch - .006
          const chip = .002 + rng() ** 4 * .012
          const tone = Math.round(201 + rng() * 24)
          const glaze = c.createLinearGradient(x, y, x + edge * .4, y + edge)
          glaze.addColorStop(0, `rgb(${tone + 10}, ${tone + 3}, ${tone - 4})`)
          glaze.addColorStop(.18, `rgb(${tone + 4}, ${tone}, ${tone - 6})`)
          glaze.addColorStop(1, `rgb(${tone - 8}, ${tone - 12}, ${tone - 16})`)
          c.fillStyle = relief ? '#fff' : glaze
          c.beginPath()
          c.moveTo(x + chip, y)
          c.lineTo(x + edge - .003, y + .001)
          c.lineTo(x + edge, y + .006)
          c.lineTo(x + edge - .001, y + edge - chip)
          c.lineTo(x + edge - chip, y + edge)
          c.lineTo(x + .004, y + edge - .001)
          c.lineTo(x, y + edge - .005)
          c.lineTo(x + .001, y + chip * .65)
          c.closePath()
          c.fill()
          if (relief) {
            c.lineWidth = .005
            c.strokeStyle = '#888'
            c.stroke()
          }
        }
      }
      if (relief) return
      const wear = random(Math.round(width*853))
      for(let i=0;i<width*height*46;i++){
        const x=wear()*width, y=floor ? wear()*height : height*(1-wear()**3)
        const size=.015+.095*wear()
        const smudge=c.createRadialGradient(x,y,0,x,y,size)
        smudge.addColorStop(0,'#57382229')
        smudge.addColorStop(1,'#65462700')
        c.fillStyle=smudge
        c.fillRect(x-size,y-size,size*2,size*2)
      }
      if(floor) for(const seat of layout.seats){
        for(let j=0;j<115;j++){
          const a=wear()*5.3, radius=.31+wear()*.29
          const x=width+layout.chairX+Math.cos(a)*radius, y=height/2+seat+Math.sin(a)*radius
          c.beginPath()
          c.moveTo(x,y)
          c.quadraticCurveTo(x+.009,y+.011,x+.03*wear(),y+.044*(wear()-.5))
          c.lineWidth=.0021
          c.strokeStyle='#33231d9c'
          c.stroke()
        }
      }
      for(let i=0;i<width*30;i++){
        const x=wear()*width, y=floor ? wear()*height : height-.09-wear()*.31
        c.strokeStyle='#402b1b26'
        c.lineWidth=.001+wear()*.003
        c.beginPath()
        c.moveTo(x,y)
        c.lineTo(x+.02+wear()*.068,y+.02*(wear()-.5))
        c.stroke()
      }
    })
    return map
  }
  const bumpMap = layer(true)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: layer(false), bumpMap, bumpScale: .0018, roughness: floor ? .52 : .31 })
}

// Rounded glazed capping pieces that finish the top of a tile dado, laid along +x from the origin, half let into
// the wall behind. Set them at the tile's pitch, with a dark joint between. Inferred: study-9 does not show it clearly.
export function capping(length: number) {
  const g = new T.Group(), r = random(131), pitch = .155
  const glazes = ['#cbc3b2', '#c2b9a6', '#b4a88f'].map(color => new T.MeshStandardMaterial({ color, roughness: .28 }))
  for (let at = 0; at < length - .02; at += pitch) {
    const long = Math.min(pitch, length - at) - .003
    const piece = new T.Mesh(new T.CylinderGeometry(.01, .01, long, 10).rotateZ(Math.PI / 2), glazes[r() * 3 | 0])
    piece.position.x = at + long / 2
    g.add(piece)
  }
  return g
}
