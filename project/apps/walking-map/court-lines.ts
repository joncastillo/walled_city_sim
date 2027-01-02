// The survey gives the outside quadrilateral. The aerials show four
// side-by-side courts. Interpolate the markings for the walking map only.
export function courtLines([ax,ay,bx,by,cx,cy,dx,dy]:number[]) {
  const path = new Path2D()
  for (let i=0; i<4; i++) {
    // Approximate metres, relative to the centre of this court.
    const point = (x:number,y:number):[number,number] => {
      const u = (i+.5)/4 + x/73.4, v = .5 + y/32
      return [(1-v)*(ax+u*(bx-ax))+v*(dx+u*(cx-dx)),
              (1-v)*(ay+u*(by-ay))+v*(dy+u*(cy-dy))]
    }
    const arc = (y:number,r:number,turn:number) => {
      for (let j=0; j<=24; j++) {
        const a = Math.PI*j/24
        const p = point(r*Math.cos(a),y+turn*r*Math.sin(a))
        if (j===0) path.moveTo(...p)
        else path.lineTo(...p)
      }
    }
    for (const sign of [1,-1]) {
      path.moveTo(...point(-7.5,0))
      path.lineTo(...point(-7.5,14*sign))
      path.lineTo(...point(7.5,14*sign))
      path.lineTo(...point(7.5,0))
      path.closePath()
      arc(0,1.8,sign)
      arc(12.5*sign,6.25,-sign)
      arc(8.2*sign,1.8,-sign)
      path.moveTo(...point(-3,14*sign))
      path.lineTo(...point(-1.8,8.2*sign))
      path.lineTo(...point(1.8,8.2*sign))
      path.lineTo(...point(3,14*sign))
    }
  }
  return path
}
