import { T, canvasMap, random } from './kit'
import { artImage } from './art'

// The painted name and address on the P28 pier. The lettering is the redraw of the photograph; the head of the
// small column, broken in the redraw, is lettered again from the shop's trade, and the wear is inferred.
// Panel coordinates, metres: x -.47 to .84, y .34 to 2.06, with the foot rising to the right.
const LEFT = -.47, FOOT = .34, WIDE = 1.31, HIGH = 1.72, W = 1024, H = 1344
const outline: [number, number][] = [[-.47, .345], [-.1, .338], [.28, .342], [.61, .372], [.72, .43], [.84, .6], [.835, 1.3], [.842, 2.058], [.3, 2.052], [-.2, 2.062], [-.468, 2.05], [-.462, 1.2]]

function paint(lit: boolean) {
  return canvasMap(W, H, c => {
    const r = random(2828), art = artImage('sign-wall') as HTMLImageElement
    const px = (x: number) => (x - LEFT) / WIDE * W, py = (y: number) => (FOOT + HIGH - y) / HIGH * H
    // The ground runs on a little past the lettering on the left.
    c.drawImage(art, art.width * .93, 0, art.width * .06, art.height, 0, 0, px(-.38) + 2, H)
    c.drawImage(art, px(-.38), 0, W - px(-.38), H)
    // From here the picture's own pixels, 555 x 768.
    c.save()
    c.translate(px(-.38), 0)
    c.scale((W - px(-.38)) / 555, H / 768)
    // The traced strokes of 杏 stay as the photograph shows them: the call box hangs over the rest. The small
    // column's head is blank paper first; 香 is then the big column's own 香, smaller, and 煙 is lettered.
    c.drawImage(art, art.width * .5, art.height * .06, art.width * 82 / 700, art.height * 168 / 900, 176, 22, 86, 184)
    c.drawImage(art, art.width * 36 / 555, art.height * 244 / 768, art.width * 138 / 555, art.height * 172 / 768, 188, 34, 60, 70)
    c.fillStyle = '#9c2818'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 62px "KaiTi","Kaiti TC","BiauKai","Noto Serif CJK TC",serif'
    c.fillText('煙', 219, 138)
    // 士 lost its upright in the trace; it is lettered again on blank paper.
    c.drawImage(art, art.width * .5, art.height * .06, art.width * 76 / 555, art.height * 78 / 768, 108, 668, 76, 82)
    c.font = '900 76px "KaiTi","Kaiti TC","BiauKai","Noto Serif CJK TC",serif'
    c.fillText('士', 146, 708)
    c.restore()

    const blob = (x: number, y: number, rx: number, ry: number, colour: string, seed: number, dy = 0) => {
      const s = random(seed)
      c.fillStyle = colour
      c.beginPath()
      for (let k = 0; k < 13; k++) {
        const a = k / 13 * 6.283, d = .55 + s() * .7
        c.lineTo(x + Math.cos(a) * rx * d, y + dy + Math.sin(a) * ry * d)
      }
      c.fill()
    }
    // Render grain under the paint, then orange damp up the foot and down the left edge.
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? '#fff6dc26' : '#4a341c2c'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
    }
    for (let i = 0; i < 520; i++) {
      const x = i % 2 ? r() ** 2.4 * W : r() * W, y = i % 2 ? r() * H : H - r() ** 2.6 * H * .5
      blob(x, y, 4 + r() * 22, 4 + r() * 34, i % 3 ? '#8a461016' : '#3a220e18', i + 11)
    }
    // Rain runs from the pipes above, and rust weeping under the hooks and clips.
    const run = (x: number, y: number, w: number, long: number, colour: string) => {
      const fade = c.createLinearGradient(0, y, 0, y + long)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x, y, w, long)
    }
    for (let i = 0; i < 46; i++) run(r() * W, 0, 2 + r() * 12, 100 + r() ** 2 * 800, i % 3 ? '#4a321c4c' : '#2a20183c')
    for (const x of [-.11, -.02, .175, .52]) run(px(x), py(x > .4 ? 1.46 : 1.4), 5 + r() * 8, 140 + r() * 220, '#7a360ca0')
    // Broad blotches where water got behind the paint: orange at the heart, a darker tide round it.
    for (let i = 0; i < 46; i++) {
      const x = r() ** 1.5 * W, y = r() * H, size = 26 + r() ** 2 * 120, stain = c.createRadialGradient(x, y, size * .1, x, y, size)
      stain.addColorStop(0, i % 4 ? 'rgba(196,92,20,.3)' : 'rgba(236,206,150,.32)')
      stain.addColorStop(.72, i % 4 ? 'rgba(150,66,14,.2)' : 'rgba(236,206,150,.12)')
      stain.addColorStop(.84, 'rgba(84,40,12,.22)')
      stain.addColorStop(1, 'rgba(84,40,12,0)')
      c.fillStyle = stain
      c.save(); c.translate(x, y); c.scale(.65 + r() * .5, 1 + r() * .6); c.translate(-x, -y)
      c.fillRect(x - size, y - size, size * 2, size * 2)
      c.restore()
    }
    // Cracks with a lit edge.
    for (let i = 0; i < 7; i++) {
      let x = r() * W, y = i < 3 ? 0 : r() * H
      const path: [number, number][] = [[x, y]]
      for (let k = 0; k < 22; k++) path.push([x += (r() - .5) * 26, y += 6 + r() * 20])
      for (const [dx, colour, gauge] of [[2, '#fff4d870', 1.4], [0, '#2e2216b0', 1.6]] as const) {
        c.strokeStyle = colour
        c.lineWidth = gauge
        c.beginPath()
        for (const [a, b] of path) c.lineTo(a + dx, b)
        c.stroke()
      }
    }
    // Paint flaked to grey render, thickest along the edges and foot.
    for (let i = 0; i < 150; i++) {
      const side = i % 4, x = side === 0 ? r() * 60 : side === 1 ? W - r() * 60 : r() * W
      const y = side === 2 ? H - r() ** 2 * 80 : side === 3 && i % 8 === 3 ? r() * H : r() * H * (side === 3 ? .12 : 1)
      const size = 3 + r() ** 3 * 24
      blob(x, y, size, size * 1.3, '#f4e6c4', 900 + i, 3)
      blob(x, y, size, size * 1.3, i % 5 ? '#766a56' : '#4a3a2a', 900 + i)
    }
    // Drips, soot and hand dirt.
    for (let i = 0; i < 260; i++) blob(r() * W, r() * H, 1 + r() ** 3 * 8, 1 + r() ** 3 * 10, '#2a1c1060', 3000 + i)
    // An older label, bleached past reading, beside the address, and the seam where the second leaf meets the first.
    c.save()
    c.translate(px(.46), py(1.34))
    c.rotate(-.05)
    c.fillStyle = '#b9a888b0'
    c.fillRect(-34, -22, 68, 44)
    c.fillStyle = '#6a3a2448'
    for (let i = 0; i < 26; i++) c.fillRect(-28 + r() * 50, -16 + Math.floor(r() * 3) * 13, 3 + r() * 10, 3)
    c.restore()
    c.fillStyle = '#2a1c1078'
    c.fillRect(px(.155), 0, 4, H)
    c.fillStyle = '#fff2d448'
    c.fillRect(px(.155) + 4, 0, 2, H)

    // The pier turns into shadow to the right and at the foot.
    const fall = c.createLinearGradient(W * .1, 0, W, H * .2)
    fall.addColorStop(0, '#0e0a0600')
    fall.addColorStop(.6, '#0e0a0630')
    fall.addColorStop(1, '#0e0a0690')
    c.fillStyle = fall
    c.fillRect(0, 0, W, H)
    const foot = c.createLinearGradient(0, H * .93, 0, H)
    foot.addColorStop(0, '#14100a00')
    foot.addColorStop(1, '#14100a80')
    c.fillStyle = foot
    c.fillRect(0, H * .93, W, H * .07)
    if (!lit) return
    // Orange light from the lane lamp on the left.
    c.globalCompositeOperation = 'multiply'
    const lamp = c.createRadialGradient(0, H * .5, 40, 0, H * .5, W * 1.05)
    lamp.addColorStop(0, '#ff8c2e')
    lamp.addColorStop(.55, '#bc6a30')
    lamp.addColorStop(1, '#58402c')
    c.fillStyle = lamp
    c.fillRect(0, 0, W, H)
  })
}

export function paintedPanel() {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y))), geometry = new T.ShapeGeometry(shape)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - LEFT) / WIDE, (at.getY(i) - FOOT) / HIGH)
  const map = paint(false)
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, roughness: .82, color: '#cfc2b4',
    emissive: '#ffffff', emissiveMap: paint(true), emissiveIntensity: .16 }))
}
