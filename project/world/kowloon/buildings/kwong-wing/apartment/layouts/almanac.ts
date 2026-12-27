// The day on this tear-off leaf and the landscape prints are inferred.
import { about } from '../../../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

let leaf: T.MeshLambertMaterial | undefined
const ink = '#282628', red = '#a23021'
function paper() {
  if (leaf) return leaf
  const map = canvasMap(272, 408, c => {
    const r = random(1989)
    c.fillStyle = '#e8d9b8'
    c.fillRect(0, 0, 272, 408)
    c.fillStyle = red
    c.fillRect(0, 0, 272, 73)
    c.textAlign = 'center'
    c.fillStyle = '#f8ddb5'
    c.font = 'bold 39px serif'
    c.fillText('1989', 136, 50)
    c.fillStyle = red
    c.font = 'bold 35px serif'
    c.fillText('\u4e09\u6708', 136, 120)
    c.font = 'bold 155px serif'
    c.fillStyle = ink
    c.fillText('17', 136, 262)
    c.fillStyle = red
    c.font = 'bold 24px serif'
    c.fillText('\u661f\u671f\u4e94', 136, 306)
    c.fillRect(18, 323, 236, 2)
    c.fillRect(18, 371, 236, 2)
    c.font = 'bold 17px serif'
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i === 0 ? red : ink
      c.fillText(String(12 + i), 35 + 34 * i, 355)
    }
    for (let i = 0; i < 8000; i++) {
      c.fillStyle = i % 2 ? '#87503316' : '#fffed22c'
      c.fillRect(r() * 272, r() * 408, 1, 2)
    }
  })
  leaf = new T.MeshLambertMaterial({ map })
  return leaf
}

function print(g: T.Object3D, x: number, y: number, w: number, h: number, seed: number) {
  const map = canvasMap(160, 128, c => {
    const r = random(seed * 193)
    c.fillStyle = '#d3b884'
    c.fillRect(0, 0, 160, 128)
    c.fillStyle = '#ae4731'
    c.beginPath()
    c.arc(30 + r() * 90, 34, 16, 0, Math.PI * 2)
    c.fill()
    for (let j = 0; j < 3; j++) {
      c.fillStyle = ['#768486', '#525952', '#35352b'][j]
      c.beginPath()
      c.moveTo(0, 128)
      for (let i = 0; i <= 16; i++)
        c.lineTo(i * 10, 62 + j * 24 + 18 * Math.sin(i * .44 + seed * 13 + j) + r() * 9)
      c.lineTo(160, 128)
      c.fill()
    }
    c.lineWidth = 10
    c.strokeStyle = '#f4e9d6'
    c.strokeRect(0, 0, 160, 128)
  })
  const picture = new T.Mesh(new T.PlaneGeometry(w - .032, h - .032), new T.MeshLambertMaterial({ map }))
  picture.position.set(x, y, .0273)
  g.add(picture)
}

export function papers(g: T.Object3D, name: string) {
  if (name === 'wallbits') {
    const block = new T.Mesh(new T.PlaneGeometry(.196, .334), paper())
    block.position.set(.02, 1.658, .0244)
    g.add(block)
    print(g, .3, 1.86, .18, .22, 1)
    print(g, .34, 1.56, .22, .15, 2)
    print(g, -.33, 1.55, .14, .18, 3)
  }
  if (name !== 'washstand') return
  // The calendar hangs from one nail beside the washstand and above the radio.
  about(g, 'room-calendar', () => {
    const x = .67, z = -.035
    box(g, [x, 1.327, z + .012], [.293, .432, .024], '#a78257')
    const block = new T.Mesh(new T.PlaneGeometry(.287, .426), paper())
    block.position.set(x, 1.327, z + .0243)
    g.add(block)
    rod(g, [x, 1.588, z], [x, 1.588, z + .022], .005, '#413631')
    wire(g, [[x - .113, 1.543, z + .012], [x, 1.588, z + .016], [x + .113, 1.543, z + .012]], .002, '#957452')
  })
}
