// A small skyline shared by the canvas games. Draw in the 300 point play area.
export function night(pen: CanvasRenderingContext2D, horizon: number, time: number) {
  pen.save()
  const sky = pen.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, '#101631')
  sky.addColorStop(1, '#753a56')
  pen.fillStyle = sky
  pen.fillRect(-6, -6, 312, horizon + 6)
  pen.fillStyle = '#ffdc9c'
  pen.beginPath()
  pen.arc(229, 33, 14, 0, 7)
  pen.fill()
  for (let i = 0; i < 10; i++) {
    const x = 32 * i - 6, y = horizon * (.29 + (i * 17 % 9) / 27)
    pen.fillStyle = i % 2 ? '#202740' : '#161e34'
    pen.fillRect(x,y,31,horizon-y)
    for (let j = 0; j < 12; j++) {
      pen.fillStyle = ['#ffd07470','#77bfcb55','#090f24'][(i * j + j + i) % 3]
      pen.fillRect(x + 3 + (j % 3) * 9, y + 4 + Math.floor(j / 3) * 10, 6, 7)
    }
  }
  pen.strokeStyle = '#080f22'
  for (const h of [8,14,19]) {
    pen.beginPath()
    pen.moveTo(0,h)
    pen.quadraticCurveTo(155,h+61,300,h-6)
    pen.stroke()
  }
  pen.font = 'bold 13px sans-serif'
  pen.textAlign = 'center'
  for (const [i, sign] of ['\u9f8d\u57ce\u7259\u79d1','\u9b5a\u86cb\u7c89\u9eb5'].entries()) {
    const x = i ? 249 : 51
    pen.fillStyle = '#110f26'
    pen.fillRect(x-10,37,20,67)
    pen.fillStyle = i ? '#6debd5' : '#ff7186'
    pen.fillRect(x-10,37,1,67)
    if (i || time % 6 > .08) Array.from(sign).forEach((ch,j) => pen.fillText(ch,x,52+j*15))
  }
  pen.restore()
}
