import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The fittings that show the counter was a drinks freezer: lid seam and pulls, lock, motor grille, feet and rust.
export function freezerFittings(g: T.Group) {
  const chrome = new T.MeshStandardMaterial({ color: '#b9bcb4', roughness: .3, metalness: .85, envMapIntensity: .8 })
  const front = 1.29, west = 2.735
  // Rubber seal under the top and bright corner trims.
  box(g, [3.29, .775, front - .0036], [1.1, .014, .006], '#2a2a26')
  for (const x of [west - .002, 3.847]) for (const z of [front - .002, 1.652]) box(g, [x, .45, z], [.016, .775, .016], chrome)
  wire(g, [[3.66, .735, front], [3.66, .735, front - .032], [3.78, .735, front - .032], [3.78, .735, front]], .008, chrome)
  rod(g, [3.56, .72, front], [3.56, .72, front - .016], .018, chrome, 16)
  box(g, [3.56, .72, front - .017], [.004, .018, .002], '#1c1a16')
  // Motor compartment grille on the end toward the window.
  box(g, [west - .004, .2, 1.47], [.006, .25, .28], '#3a3c36')
  for (let i = 0; i < 9; i++) box(g, [west - .01, .09 + i * .027, 1.47], [.008, .009, .262], '#9aa09a')
  for (const x of [2.8, 3.78]) for (const z of [1.33, 1.61]) {
    rod(g, [x, 0, z], [x, .05, z], .024, '#1c1b18', 12)
    rod(g, [x, .044, z], [x, .066, z], .033, chrome, 12)
  }
}

// The freezer's own paint: smooth old enamel, chipped to rust where knees, crates and the mop reach it.
let enamel: T.Material | undefined
export function freezerEnamel() {
  if (enamel) return enamel
  const draw = (relief: boolean) => canvasMap(1024, 720, c => {
    const r = random(9137)
    c.fillStyle = relief ? '#c8c8c8' : '#98aba4'
    c.fillRect(0, 0, 1024, 720)
    // Uneven fading and the brown film of a shop that burns incense.
    for (let i = 0; i < 90 && !relief; i++) {
      const x = r() * 1024, y = r() * 720, d = 40 + r() * 160, blot = c.createRadialGradient(x, y, 0, x, y, d)
      blot.addColorStop(0, i % 2 ? 'rgba(226,226,204,.13)' : 'rgba(92,76,44,.13)')
      blot.addColorStop(1, 'rgba(120,120,100,0)')
      c.fillStyle = blot
      c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    // One ragged flake of paint: a pale primer lip, then bare steel gone to rust.
    const flake = (x: number, y: number, size: number) => {
      const edge = Array.from({ length: 11 }, (_, i) => [i / 11 * Math.PI * 2, .55 + r() * .75])
      for (const [grow, colour] of relief ? [[1.25, '#e0e0e0'], [1, '#585858']] as const : [[1.3, '#d5d6c6'], [1, '#6f4424'], [.55, '#43291a']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (const [a, far] of edge) c.lineTo(x + Math.cos(a) * size * far * grow * 1.4, y + Math.sin(a) * size * far * grow)
        c.fill()
      }
    }
    for (let i = 0; i < 130; i++) flake(r() * 1024, 720 - r() ** 3 * 150, 2 + r() ** 3 * 17)
    for (let i = 0; i < 70; i++) flake(i % 2 ? r() ** 3 * 46 : 1024 - r() ** 3 * 46, r() * 720, 2 + r() ** 3 * 13)
    for (let i = 0; i < 26; i++) flake(r() * 1024, r() * 720, 1.5 + r() * 4)
    if (relief) return
    // Rust weeps from the seal under the lid and from the lowest chips.
    for (let i = 0; i < 34; i++) {
      const x = r() * 1024, long = 30 + r() ** 2 * 260, fall = c.createLinearGradient(0, 8, 0, 8 + long)
      fall.addColorStop(0, 'rgba(118,64,28,.5)')
      fall.addColorStop(1, 'rgba(118,64,28,0)')
      c.fillStyle = fall
      c.fillRect(x, 8, 1.5 + r() * 5, long)
    }
    // Scuffs from crates, and mop splash along the foot.
    for (let i = 0; i < 220; i++) {
      const x = r() * 1024, y = 260 + r() * 440
      c.strokeStyle = i % 3 ? 'rgba(52,44,32,.3)' : 'rgba(232,232,218,.4)'
      c.lineWidth = .6 + r() * 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 70, y + (r() - .5) * 16); c.stroke()
    }
    const splash = c.createLinearGradient(0, 560, 0, 720)
    splash.addColorStop(0, 'rgba(62,46,26,0)')
    splash.addColorStop(1, 'rgba(62,46,26,.6)')
    c.fillStyle = splash
    c.fillRect(0, 560, 1024, 160)
  })
  const map = draw(false), relief = draw(true)
  relief.colorSpace = T.NoColorSpace
  return enamel = new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.4, roughness: .42, metalness: .15 })
}

// The wooden top: a zinc strip nailed along the customers' edge, rubbed bright where money changes hands,
// and the rings that wet bottles leave.
export function counterTopWear(g: T.Group) {
  const zinc = new T.MeshStandardMaterial({ color: '#8c8f88', roughness: .42, metalness: .8 }), r = random(3371)
  box(g, [3.29, .866, 1.2485], [1.166, .03, .003], zinc)
  for (let i = 0; i < 12; i++) rod(g, [2.73 + i * .102, .866 + (r() - .5) * .008, 1.247], [2.73 + i * .102, .866, 1.245], .0038, '#57524a', 8)
  const rings = canvasMap(512, 192, c => {
    for (let i = 0; i < 11; i++) {
      const x = 30 + r() * 450, y = 24 + r() * 145, start = r() * 6
      c.strokeStyle = `rgba(232,214,180,${.09 + r() * .14})`
      c.lineWidth = 2 + r() * 2.5
      c.beginPath(); c.arc(x, y, 11 + r() * 5, start, start + 3 + r() * 3.2); c.stroke()
    }
    for (let i = 0; i < 240; i++) {
      const x = 256 + (r() - .5) * r() * 500, y = r() * 80
      c.strokeStyle = 'rgba(238,220,186,.18)'
      c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 8); c.stroke()
    }
  })
  const marks = new T.Mesh(new T.PlaneGeometry(1.14, .41).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rings, transparent: true, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -2 }))
  marks.position.set(3.29, .8882, 1.47)
  marks.rotation.y = Math.PI
  g.add(marks)
}
