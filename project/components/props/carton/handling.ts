// What a carton picks up on its way, painted on the printed half of the atlas: a pasted despatch slip,
// a lot number in grease crayon, a torn strip where an old label came off and the tide mark of a wet floor.
export function handled(c: CanvasRenderingContext2D, r: () => number) {
  // The tide mark: a ragged stain up from the base with a darker edge.
  const level = 222 + r() * 18
  c.beginPath()
  c.moveTo(0, 256)
  for (let x = 0; x <= 256; x += 8) c.lineTo(x, level + Math.sin(x * .07 + r()) * 5 + r() * 5)
  c.lineTo(256, 256)
  c.closePath()
  c.fillStyle = 'rgba(52,32,14,.2)'
  c.fill()
  c.strokeStyle = 'rgba(52,32,14,.34)'
  c.lineWidth = 2
  c.stroke()
  // A despatch slip pasted askew over one corner of the print.
  c.save()
  c.translate(204 + r() * 10, 34 + r() * 8)
  c.rotate((r() - .5) * .16)
  c.fillStyle = '#ddd2b4'
  c.fillRect(-36, -23, 72, 46)
  c.fillStyle = '#8c2a1c'
  c.fillRect(-36, -23, 72, 8)
  c.fillStyle = 'rgba(40,36,30,.75)'
  for (let row = 0; row < 3; row++)
    for (let x = -30; x < 22 + r() * 8; x += 6) c.fillRect(x, -9 + row * 10 + r() * 2, 2 + r() * 3, 2)
  c.restore()
  // The lot number, written by hand.
  c.save()
  c.translate(226, 150 + r() * 16)
  c.rotate((r() - .5) * .3)
  c.fillStyle = 'rgba(24,22,20,.8)'
  c.font = 'italic bold 30px "Comic Sans MS",cursive'
  c.textAlign = 'center'
  c.fillText(String(10 + Math.floor(r() * 80)), 0, 0)
  c.strokeStyle = 'rgba(24,22,20,.7)'
  c.lineWidth = 2.4
  c.beginPath()
  c.ellipse(0, -10, 24, 18, 0, .4, 6.2)
  c.stroke()
  c.restore()
  // Pale liner where something was torn off.
  c.fillStyle = 'rgba(226,204,160,.6)'
  c.beginPath()
  const x = 8 + r() * 14, y = 20 + r() * 20
  for (const [i, [u, v]] of [[0, 0], [22, 3], [18, 9], [25, 14], [6, 17], [9, 9]].entries()) i ? c.lineTo(x + u, y + v + r() * 3) : c.moveTo(x + u, y + v)
  c.fill()
}
