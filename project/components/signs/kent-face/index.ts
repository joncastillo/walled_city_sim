import { kentDirt } from './acrylic'

// The face of a tobacco store's KENT box sign as it reads in P06: the store's name in white on an orange-red band,
// a cream castle on a blue square and the brand in thin spaced grey capitals. Drawn on 512 by 410 units; the
// caller scales the canvas and adds its own wear.
export function kentFace(c: CanvasRenderingContext2D) {
  c.save()
  c.fillStyle = '#eeebe2'; c.fillRect(0, 0, 512, 410)
  c.fillStyle = '#d5522f'; c.fillRect(16, 14, 480, 80)
  c.fillStyle = '#f6f0e4'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '900 62px "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif'
  ;[...'\u{69ae}\u{767c}\u{58eb}\u{591a}'].forEach((ch, i) => c.fillText(ch, 109 + i * 98, 56))
  // The castle: two crenellated towers, a gabled keep between them, two string courses, slit windows and an arch.
  const blue = '#35336a', cream = '#e8d79c'
  c.fillStyle = blue; c.fillRect(182, 114, 148, 130)
  c.fillStyle = cream
  c.fillRect(198, 164, 116, 66)
  for (const x of [198, 280]) {
    c.fillRect(x, 146, 34, 20)
    for (let i = 0; i < 3; i++) c.fillRect(x + i * 13, 134, 8, 14)
  }
  c.fillRect(240, 154, 32, 14)
  c.beginPath(); c.moveTo(240, 155); c.lineTo(256, 128); c.lineTo(272, 155); c.fill()
  c.fillStyle = blue
  for (const x of [212, 243, 264, 295]) c.fillRect(x, 174, 5, 15)
  c.beginPath(); c.moveTo(241, 231); c.lineTo(241, 212); c.arc(256, 212, 15, Math.PI, 0); c.lineTo(271, 231); c.fill()
  c.strokeStyle = '#8f7a4a'; c.lineWidth = 2
  for (const y of [167, 198]) { c.beginPath(); c.moveTo(198, y); c.lineTo(314, y); c.stroke() }
  c.strokeRect(182, 114, 148, 130)
  // The brand, drawn as strokes: no installed face is this thin and wide on every machine.
  c.strokeStyle = '#625a54'; c.lineWidth = 9.5; c.lineJoin = 'miter'
  const line = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
  line(98, 274, 98, 352); line(150, 274, 101, 318); line(117, 303, 153, 352)
  line(230, 278, 186, 278, 186, 348, 231, 348); line(186, 312, 224, 312)
  line(266, 352, 266, 276, 326, 350, 326, 274)
  line(350, 278, 424, 278); line(387, 278, 387, 352)
  kentDirt(c)
  c.restore()
}
