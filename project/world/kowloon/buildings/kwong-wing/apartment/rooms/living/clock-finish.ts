import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// The print and colours are provisional. Leave the maker unknown.
export function dialCard() {
  const map = canvasMap(1024, 1024, c => {
    const rand = random(421)
    c.translate(512, 512)
    const paper = c.createRadialGradient(-40, -60, 80, 0, 0, 512)
    paper.addColorStop(0, '#efe9d9')
    paper.addColorStop(.8, '#e6dec6')
    paper.addColorStop(.94, '#d5c6a5')
    paper.addColorStop(1, '#8e7653')
    c.fillStyle = paper
    c.fillRect(-512, -512, 1024, 1024)
    c.fillStyle = '#28221e'
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate(i * Math.PI / 30)
      const hour = i % 5 === 0
      c.fillRect(hour ? -7 : -2, -474, hour ? 14 : 4, hour ? 39 : 18)
      c.restore()
    }
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = 'bold 103px Arial, sans-serif'
    for (let h = 1; h <= 12; h++) {
      const a = h * Math.PI / 6
      c.fillText(String(h), 356 * Math.sin(a), 7 - 356 * Math.cos(a))
    }
    c.font = 'bold 31px Arial, sans-serif'
    c.fillStyle = '#65513c'
    c.fillText('Q U A R T Z', 0, 172)
    // Fine paper grain and a heavier tide of specks at the bottom seal.
    for (let i = 0; i < 85000; i++) {
      c.fillStyle = rand() < .5 ? '#ffffff30' : '#70552c20'
      c.fillRect(rand() * 1024 - 512, rand() * 1024 - 512, 1, 1)
    }
    for (let i = 0; i < 680; i++) {
      const a = (rand() - .5) * Math.PI
      const r = 506 - rand() ** 4 * 490
      c.fillStyle = rand() < .6 ? '#583f2266' : '#8b622c44'
      c.beginPath()
      c.arc(Math.sin(a) * r, Math.cos(a) * r, .5 + rand() ** 4 * 3, 0, 7)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .89 })
}

export function caseFinish() {
  const map = canvasMap(1024, 128, c => {
    const rand = random(892)
    c.fillStyle = '#f6f3eb'
    c.fillRect(0, 0, 1024, 128)
    // The lathe seam is underneath. Dust settles halfway around the barrel.
    for (let i = 0; i < 7200; i++) {
      const dust = i < 3200
      const x = dust ? 512 + (rand() + rand() - 1) * 210 : rand() * 1024
      const y = dust ? 127 - rand() * 49 : rand() * 128
      c.fillStyle = dust ? '#836e4b60' : '#55362524'
      c.fillRect(x, y, rand() ** 5 * 6 + .3, .3 + rand())
    }
  })
  return new T.MeshStandardMaterial({ map, color: '#a23226', roughness: .34, bumpMap: map, bumpScale: .00008 })
}

// Soft contact at the plaster, just behind the recessed back plate.
export function wallShade() {
  const map = canvasMap(128, 128, c => {
    const shade = c.createRadialGradient(64, 64, 47, 64, 64, 64)
    shade.addColorStop(0, '#211609a0')
    shade.addColorStop(.45, '#21160965')
    shade.addColorStop(1, '#21160900')
    c.fillStyle = shade
    c.fillRect(0, 0, 128, 128)
  })
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  const shadow = new T.Mesh(new T.PlaneGeometry(.304, .304), material)
  shadow.position.set(0, -.005, .0002)
  return shadow
}
