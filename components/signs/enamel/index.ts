import * as T from 'three'
import { canvasMap } from '../../../materials/surfaces'
import { random } from '../../../engine/objects'

export function enamel(
  text: string,
  width: number,
  height: number,
  paper: string,
  ink: string,
  lit = 0,
  subtitle = '',
  scale = 1,
) {
  const vertical = height > width,
    r = random(text.charCodeAt(0)+text.length*137)
  const w = vertical ? 196 : 864,
    h = vertical ? 864 : 196
  const map = canvasMap(w*scale, h*scale, (c) => {
    c.save()
    c.scale(scale,scale)
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    c.strokeStyle = ink
    c.lineWidth = 5
    c.strokeRect(10, 10, w - 20, h - 20)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    const caption = !vertical && subtitle
    c.font =
      '900 ' + Math.min(caption ? 98 : 149, 740 / text.length) + 'px "Microsoft JhengHei", "PingFang TC", sans-serif'
    Array.from(text).forEach((ch, i) => {
      const d = 39 + (786 * (i + 0.5)) / text.length
      c.fillText(ch, vertical ? w / 2 : d, vertical ? d : caption ? 68 : h / 2)
    })
    if (caption) {
      c.fillRect(14, 119, w - 28, 64)
      c.fillStyle = paper
      c.font = '900 58px Arial, sans-serif'
      c.fillText(caption, w / 2, 154, w - 90)
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = r() < 0.5 ? '#321e0b55' : '#ede6c539'
      c.fillRect(r() * w, r() * h, 1 + r() * 2, r() * 3)
    }
    c.restore()
  }, true)
  const mat = new T.MeshLambertMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: lit,
    side: T.DoubleSide,
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), mat)
}
