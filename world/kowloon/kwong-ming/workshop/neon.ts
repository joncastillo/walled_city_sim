import * as T from 'three'
import { glow, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function neon(text: string, width: number, height: number, jade: boolean) {
  const sign = new T.Group()
  const color = jade ? '#33f7c1' : '#ff3823'
  const face = canvasMap(384, 1152, c => {
    c.fillStyle = jade ? '#0d2321' : '#2e1011'
    c.fillRect(0, 0, 384, 1152)
    c.font = '230px "Microsoft JhengHei", "PingFang TC", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    for (const [i, letter] of Array.from(text).entries()) {
      const y = 65 + (i + .5) * 1022 / text.length
      c.shadowColor = color
      for (const blur of [58, 18, 4]) {
        c.shadowBlur = blur
        c.fillStyle = blur === 4 ? (jade ? '#baffdf' : '#ffc59b') : color
        c.fillText(letter, 192, y)
      }
    }
  })
  const material = new T.MeshBasicMaterial({ map: face, color: new T.Color(2.4,2.4,2.4) })
  const tube = glow(color, 4)
  const w = width / 2 - .023
  const h = height / 2 - .028
  for (const side of [-1, 1]) {
    const panel = new T.Mesh(new T.PlaneGeometry(width, height), material)
    panel.rotation.y = side < 0 ? Math.PI : 0
    panel.position.z = side * .064
    sign.add(panel)
    const z = side * .088
    for (const end of [-1, 1]) {
      const points: XYZ[] = [[end*w,-h+.029,z],[end*w,0,z],[end*w,h-.029,z]]
      wire(sign, points, .007, tube)
      rod(sign, [-w+.024,h*end,z],[w-.024,h*end,z],.007,tube)
      for (const y of [-h+.08,0,h-.08])
        rod(sign,[end*w,y,side*.064],[end*w,y,z],.009,'#352d25')
    }
  }
  return sign
}
