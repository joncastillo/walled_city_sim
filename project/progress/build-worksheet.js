// Source P13 and the published walls-1 study illustrate the task. The
// window is not assigned to a specific address on the five-lot model.
import source from './data/studies/img/bc72e6bd8a367f05.webp'
import cutout from './data/studies/img/11b01f0db2a35a17.jpg'
import sample from './data/studies/img/7908aabd5fbfdd61.jpg'

export const photos = {source, cutout, sample}

export function worksheet(ctx, frames, action, t) {
  const ease = v => Math.max(0, Math.min(v,1))
  const ink = '#352c21', red = '#913d26', teal = '#1a6554'
  function note(text,x,y,size=31,colour=ink) {
    ctx.fillStyle = colour
    ctx.font = 'bold ' + size + 'px sans-serif'
    ctx.fillText(text,x,y)
  }
  function sheet(x,y,w,h,angle) {
    ctx.translate(x,y+20*(1-ease(t*4)))
    ctx.rotate(angle)
    ctx.shadowColor = '#110801aa'
    ctx.shadowBlur = 22
    ctx.shadowOffsetY = 12
    ctx.fillStyle = '#eddfbf'
    ctx.fillRect(0,0,w,h)
    ctx.shadowColor = 'transparent'
  }
  function print(image,x,y,h) {
    const asset = frames[image]
    const w = h*asset.width/asset.height
    ctx.drawImage(asset,x-w/2,y,w,h)
  }
  ctx.save()
  ctx.globalAlpha = ease(t*5)
  if (action === 'sources' || action === 'crop') {
    sheet(318,38,390,524,-.063)
    const w=354, h=w*frames.source.height/frames.source.width
    ctx.drawImage(frames.source,18,16,w,h)
    note('Alley study   /   P13',24,502,30)
    if (action === 'crop') {
      ctx.strokeStyle = '#ffd668'
      ctx.lineWidth = 5
      ctx.strokeRect(18+w*.3,16+h*.26,w*.11,h*.30)
      ctx.translate(217,72)
      ctx.rotate(.117)
      ctx.globalAlpha = ease((t-.19)*3)
      ctx.fillStyle = '#f9edd6'
      ctx.fillRect(0,0,130,389)
      print('cutout',65,12,364)
    }
  } else if (action === 'claim' || action === 'feedback') {
    sheet(231,83,491,383,-.041)
    const report = action === 'feedback'
    print('cutout',66,26,326)
    note(report ? 'Visitor report' : 'Window frame',146,59,39)
    note(report ? 'Check the opening' : 'Match the opening',147,105,29,red)
    const states = report ? ['Locate the view','Check the source','Reopen the task'] :
      ['Queued','Agent claims it','Sent for review']
    states.forEach((text,i)=>{
      const y=170+72*i
      ctx.globalAlpha = .33+.67*ease(t*4-i)
      ctx.fillStyle = teal
      ctx.beginPath()
      ctx.arc(166,y-10,15,0,2*Math.PI)
      ctx.fill()
      note(i+1,159,y-2,23,'#fff5e6')
      note(text,196,y)
    })
  } else if (action === 'score') {
    sheet(211,84,518,398,-.028)
    note('Example scores',27,57,40)
    // A new best resets the streak. This small example is not a real grade.
    const rounds = [72,71,81,81,80,79]
    let best = -1, misses = 0
    for (const [i,value] of rounds.entries()) {
      const revealed = ease(t*7-i)
      if (!revealed) break
      const x=28+i*78, h=(value-60)*7
      const improved=value>best
      if (improved) best=value
      misses=improved ? 0 : misses+1
      ctx.fillStyle = improved ? teal : '#a2775d'
      ctx.fillRect(x,273,62,-h*revealed)
      note(value,x+9,260-h*revealed,36)
    }
    note('Best  '+(best<0?'--':best),27,352,35,teal)
    note('No gain  '+misses+' / 3',222,352,33,red)
  } else {
    sheet(286,38,422,496,-.056)
    print('cutout',107,22,390)
    note('Photo',62,465)
    ctx.globalAlpha = ease((t-.1)*4)
    print('sample',292,22,390)
    note('3D model',222,465)
    if (action === 'check') {
      ctx.strokeStyle = '#feb36c'
      ctx.lineWidth = 5
      const y = 63+286*ease(t*1.2)
      ctx.beginPath()
      ctx.moveTo(39,y)
      ctx.lineTo(397,y)
      ctx.stroke()
    }
  }
  ctx.restore()
}
