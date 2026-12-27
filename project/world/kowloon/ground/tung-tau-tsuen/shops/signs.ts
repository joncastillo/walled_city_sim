import { tag } from '../../../../../../engine/tag'
import { tier as textureTier } from '../../../../../../engine/quality'
import * as T from 'three'
import { box } from '../../../../../../engine/objects'
import { boardFrame, weatherBoard, type BoardStyle } from '../../../../../components/signs/shop-board'
import { brooms, gilding, gooseLamps, gourd, hungPackets, teapot } from '../../../../../components/signs/shop-emblems'
import { canvasMap } from '../../../../../materials/surfaces'

const names = [
  '\u5fb7\u751f\u7259\u79d1', '\u540c\u5b89\u8a3a\u6240', '\u570b\u8853\u8dcc\u6253',
  '\u571f\u74dc\u85e5\u623f', '\u4f55\u6c0f\u7259\u91ab', '\u65b0\u5149\u7259\u79d1',
  '\u5982\u610f\u96dc\u8ca8', '\u5408\u8a18\u55ae\u8eca', '\u76db\u8a18\u58eb\u591a',
  '\u91d1\u8a18\u71d2\u5473', '\u548c\u9806\u8336\u5ba4', '\u65b0\u5149\u7259\u79d1',
  '\u660e\u5fb7\u4e2d\u91ab', '\u6c38\u5b89\u85e5\u884c', '\u5929\u548c\u7259\u79d1',
  '\u6797\u6c0f\u8a3a\u6240', '\u5065\u751f\u570b\u8853', '\u806f\u5408\u7259\u79d1',
  '\u660e\u5fb7\u4e2d\u91ab', '\u6c38\u5b89\u85e5\u884c', '\u5177\u8a18\u96dc\u8ca8',
  '\u6cf0\u548c\u8336\u9910\u5ef3', '\u5efa\u8a18\u98df\u54c1', '\u660d\u8a18\u4e94\u91d1',
]
const captions: Partial<Record<number, string>> = {
  0: 'DENTIST', 1: 'CLINIC', 3: 'CHEMIST', 7: 'HOP KEE CYCLES',
  8: 'SHING KEE STORE', 10: 'TEA ROOM', 11: 'DENTAL SURGERY',
  15: 'CLINIC', 18: 'CHINESE MEDICINE', 19: 'CHINESE HERBS',
  21: 'TAI WO CAFE', 23: 'HARDWARE',
}
const colors = [
  ['#dacbb0', '#342820'], ['#e5d9bb', '#772c22'], ['#d5b36a', '#3c3123'], ['#383e43', '#e2bc6a'],
  ['#c6b791', '#41352a'], ['#d7cfb7', '#29352a'], ['#8a2c23', '#e7c078'], ['#52666c', '#ead8af'],
]
// How each board on this row was made. Materials and wear are inferred.
const styles: Partial<Record<number, BoardStyle>> = {
  6: { kind: 'plank', seed: 6, frame: '#6a3a26' },
  8: { kind: 'enamel', seed: 8, frame: '#3e4a44' },
  9: { kind: 'tin', seed: 9, frame: '#70372a' },
  10: { kind: 'plank', seed: 10, frame: '#5a4a2c' },
  18: { kind: 'tin', seed: 18, frame: '#56462e' },
  19: { kind: 'plank', seed: 19, frame: '#2f3c44' },
  20: { kind: 'tin', seed: 20, frame: '#5c5a4a' },
  21: { kind: 'enamel', seed: 21, frame: '#4a5656' },
}
// LXGW WenKai TC Medium (SIL Open Font License, public/fonts/signs-brush-OFL.txt), cut to the characters here.
// Regenerate public/fonts/signs-brush-shop.woff2 if the wording changes.
const brush = '"SignBrushShop", KaiTi, "Microsoft JhengHei", serif'
// What each trade fixes to its board. No photograph records these boards, so all are inferred.
const emblems: Partial<Record<number, (g: T.Group, width: number, height: number) => void>> = {
  6: brooms, 8: hungPackets, 9: gooseLamps, 18: gourd, 19: gilding, 21: teapot,
}
// Rotate upright boards into landscape slots so letters use the long axis.
const columns = 4
const scale = textureTier !== 'high' ? 1 :
  new URLSearchParams(location.search).get('signs')==='4k' ? 4 : 3
const slotWidth = 256*scale
const slotHeight = 96*scale
const atlasWidth = slotWidth*columns
const atlasHeight = slotHeight*Math.ceil(names.length/columns)
const inset = 3*scale

function vertical(index: number) {
  return index % 12 < 6
}

function signAtlas() {
  const map = canvasMap(atlasWidth, atlasHeight, (c) => {
    for (const [i, label] of names.entries()) {
      const portrait = vertical(i)
      const [paper, ink] = colors[i % colors.length]
      const w = portrait ? 83 : 224
      const h = portrait ? 224 : 83
      c.save()
      c.translate((i % columns)*slotWidth, Math.floor(i/columns)*slotHeight)
      c.fillStyle = paper
      c.fillRect(0,0,slotWidth,slotHeight)
      c.translate(inset,inset)
      c.scale((slotWidth-2*inset)/224,(slotHeight-2*inset)/83)
      if (portrait) {
        c.translate(224,0)
        c.rotate(Math.PI/2)
      }
      c.beginPath()
      c.rect(0,0,w,h)
      c.clip()
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      c.strokeStyle = ink
      c.lineWidth = 2.5
      c.strokeRect(3, 3, w - 6, h - 6)
      c.fillStyle = ink
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      // Sign writers filled the board: brush characters as large as the face takes, filled out with a stroke.
      const write = (text: string, x: number, y: number, size: number, room?: number) => {
        c.font = size + 'px ' + brush
        c.lineWidth = size * .034
        c.lineJoin = 'round'
        c.strokeStyle = ink
        c.strokeText(text, x, y, room)
        c.fillText(text, x, y, room)
      }
      const caption = captions[i]
      if (portrait) {
        const step = 181 / label.length
        Array.from(label).forEach((ch, j) => write(ch, 42 + (j % 2), 11 + (j + .5) * step, Math.min(46, step * .98)))
      } else {
        write(label, w / 2, 33, Math.min(50, (w - 22) / label.length), w - 20)
      }
      if (caption) {
        c.font = portrait ? 'bold 15px Arial' : 'bold 19px Arial'
        c.fillText(caption, w / 2, h - 16, w - 18)
      } else write(i % 3 === 0 ? '\u6b61\u8fce\u5149\u81e8' : '\u4e0a\u6a13\u53f3\u8f49', w / 2, h - 15, 15)
      c.fillStyle = '#493b312a'
      for (let j = 0; j < 38; j++) {
        c.fillRect(((53 * j + i * 17) % (w - 9)) + 4, (73 * j + i * 11) % h, 2 + j % 7, 1 + j % 4)
      }
      const style = styles[i]
      if (style) weatherBoard(c, w, h, style)
      c.restore()
    }
  })
  return map
}

export function frontageSigns(g: T.Group) {
  const map = signAtlas()
  const flat = new T.MeshLambertMaterial({ map })
  const finish = {
    plank: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: .72 }),
    enamel: new T.MeshStandardMaterial({ map, roughness: .24, metalness: .15 }),
    tin: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .5, metalness: .3 }),
  }
  function plane(index: number, sizeX: number, sizeY: number) {
    const geometry = new T.PlaneGeometry(sizeX, sizeY)
    const uv = geometry.attributes.uv
    for (let j = 0; j < uv.count; j++) {
      const x=vertical(index) ? uv.getY(j) : uv.getX(j)
      const y=vertical(index) ? uv.getX(j) : 1-uv.getY(j)
      uv.setXY(j, ((index%columns)*slotWidth+inset+x*(slotWidth-2*inset))/atlasWidth,
        1-(Math.floor(index/columns)*slotHeight+inset+y*(slotHeight-2*inset))/atlasHeight)
    }
    return new T.Mesh(geometry, styles[index] ? finish[styles[index].kind] : flat)
  }
  return (index: number, x: number, y: number, z: number, scale: number, projecting: boolean) => {
    const from = g.children.length
    const sign = new T.Group()
    sign.position.set(x, y, z)
    sign.rotation.y = projecting ? Math.PI / 2 : Math.PI
    g.add(sign)
    const w = (vertical(index) ? 0.69 : 1.8) * scale
    const h = (vertical(index) ? 1.96 : 0.66) * scale
    const frame = ['#625745', '#414844', '#705440'][index % 3]
    const style = styles[index]
    if (style) boardFrame(sign, w, h, style)
    else box(sign, [0, 0, 0], [w + 0.034, h + 0.034, 0.052], frame)
    const front = plane(index, w, h)
    front.position.z = 0.028
    sign.add(front)
    emblems[index]?.(sign, w, h)
    if (projecting) {
      const back = plane(index, w, h)
      back.position.z = -0.028
      back.rotation.y = Math.PI
      sign.add(back)
      for (const dy of [-h * 0.36, h * 0.36]) {
        const length = .65 - z - w / 2
        if (length > 0)
          box(g, [x, y + dy, .65 - length / 2], [0.045, 0.045, length], frame)
      }
    }
    // One id to a sign, brackets and all.
    for (const part of g.children.slice(from)) tag(part, 'road-sign-' + index)
  }
}
