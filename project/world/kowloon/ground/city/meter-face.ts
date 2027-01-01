import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'

// Dark metal cases with a small counter behind glass. Compare the private
// details from City of Darkness pp. 46-47. The readings and wear are invented.
export function meterFaces() {
  const map = canvasMap(768,256,c => {
    let seed = 17
    const roll = () => (seed=seed*16807%2147483647)/2147483647
    const rect = (x: number,y: number,w: number,h: number,color: string | CanvasGradient,r=0) => {
      c.fillStyle = color
      c.beginPath()
      c.roundRect(x,y,w,h,r)
      c.fill()
    }
    function shade(from: string,to: string) {
      const paint = c.createLinearGradient(35,30,154,194)
      paint.addColorStop(0,from)
      paint.addColorStop(1,to)
      return paint
    }
    for (let variant=0;variant<4;variant++) {
      c.save()
      c.translate(variant*192,0)
      rect(0,0,192,256,'#211f1c')
      rect(2,3,188,249,shade(['#69685e','#484537','#636865','#3d4143'][variant],'#191814'),13)
      rect(6,6,180,240,shade('#353637','#141513'),10)
      const y = variant===2 ? 18 : 26
      rect(17,y-5,158,145,'#807760',7)
      rect(18,y-5,156,140,'#191919',6)
      rect(25,y+3,142,125,shade(['#dbc390','#cba970','#f2e8c4','#ded4b8'][variant],'#8c8269'),3)
      rect(39,y+16,114,27,'#28261f',3)
      c.textAlign='center'
      c.font='bold 18px monospace'
      for (let j=0;j<6;j++) {
        c.fillStyle = j===5 ? '#bf6350' : '#e2dbbd'
        c.fillText(String(Math.floor(roll()*10)),51+18*j,y+36)
      }
      c.font='bold 12px sans-serif'
      c.fillStyle='#494437'
      c.fillText('kWh',96,y+62)
      for (const j of [69,75,81]) rect(46,y+j,90,2,'#71644e')
      rect(33,y+93,126,18,'#2c2920',5)
      rect(40,y+100,110,4,'#b4b6ae')
      rect(62+roll()*34,y+100,7,4,'#a2361f')
      const glass = c.createLinearGradient(46,16,142,148)
      for (const [at,tone] of [[0,.25],[.25,.08],[.26,.02],[.72,.05],[.73,.17],[1,.08]] as const)
        glass.addColorStop(at,'rgba(206,224,221,'+tone+')')
      rect(23,y,146,131,glass,4)
      rect(14,187,164,53,shade('#45433b','#131413'),5)
      rect(18,190,156,3,'#777363')
      for (const x of [28,164]) {
        rect(x-6,208,12,12,'#958262',6)
        rect(x-4,213,8,2,'#262520')
      }
      for (let i=0;i<940;i++) {
        const x=roll()*189, y=roll()*254
        rect(x,y,1+roll()*2,1+roll()*4,roll()>.45 ? '#21170344' : '#f9e8ba2a')
      }
      c.restore()
    }
  })
  return new T.MeshLambertMaterial({map})
}
