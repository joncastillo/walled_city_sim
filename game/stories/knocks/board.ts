import * as T from 'three'
import { box, rod, glow } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { trace } from './circuit'

// A dry-cell continuity puzzle hanging above the repair bench.
export function practiceBoard(scene:T.Scene, tiles:readonly number[]) {
  const board = new T.Group()
  board.name = 'practice-board'
  board.position.set(4.23,1.61,-5.23)
  scene.add(board)
  const brass = '#c69358'
  box(board,[0,0,0],[.58,.47,.032],'#624536')
  const face = canvasMap(870,705,c=>{
    c.fillStyle = '#163b37'
    c.fillRect(0,0,870,705)
    c.fillStyle = '#ecd397'
    c.font = 'bold 29px monospace'
    c.fillText('03    CONTINUITY TEST',38,46)
    c.font = '24px monospace'
    c.fillText('1.5 V',38,268)
    c.fillText('LAMP',744,267)
    c.fillText('TURN EACH DISC TO COMPLETE THE CIRCUIT',119,663)
    c.fillText('+',93,309)
    c.fillText('-',93,434)
    c.strokeStyle='#cc9857'
    c.lineWidth=9
    c.beginPath()
    c.moveTo(173,352); c.lineTo(134,352); c.lineTo(134,326); c.lineTo(70,326)
    c.moveTo(70,409); c.lineTo(70,612); c.lineTo(799,612); c.lineTo(799,393)
    c.moveTo(799,312); c.lineTo(746,312); c.lineTo(746,352); c.lineTo(697,352)
    c.stroke()
  })
  const panel = new T.Mesh(new T.PlaneGeometry(.58,.47),new T.MeshBasicMaterial({ map:face }))
  panel.position.z = .017
  board.add(panel)
  box(board,[-.244,-.009,.031],[.032,.054,.024],'#ba6540')
  for (const y of [.018,-.036]) box(board,[-.244,y,.031],[.032,.007,.024],brass)
  const glass = glow('#645642')
  rod(board,[.242,0,.019],[.242,0,.038],.031,brass,24)
  const lamp = new T.Mesh(new T.SphereGeometry(.025,24,12),glass)
  lamp.position.set(.242,0,.037)
  board.add(lamp)
  const discs = tiles.map((mask,i)=>{
    const part = new T.Group()
    board.add(part)
    part.position.set((i%3-1)*.116,(1-Math.floor(i/3))*.116,.022)
    rod(part,[0,0,0],[0,0,.011],.055,'#222324',32)
    const copper = glow('#c18f52')
    for (let d=0;d<4;d++) {
      if (!(mask & (1<<d))) continue
      const angle = d*Math.PI/2
      rod(part,[0,0,.014],[Math.sin(angle)*.057,Math.cos(angle)*.057,.014],.005,copper,10)
    }
    rod(part,[0,0,.012],[0,0,.021],.009,brass,16)
    return {part,copper,angle:0}
  })
  function refresh() {
    const {live,lit} = trace(tiles)
    discs.forEach(({copper},i)=>copper.color.set(live.has(i)?'#ffed8a':'#986442'))
    glass.color.set(lit?'#fff39a':'#746249').multiplyScalar(lit ? 3 : 1)
  }
  refresh()
  return {
    panel,
    tile(uv:T.Vector2) {
      const x=Math.floor(1.5+(uv.x-.5)*.58/.116)
      const y=Math.floor(1.5+(.5-uv.y)*.47/.116)
      return x>=0 && x<3 && y>=0 && y<3 ? y*3+x : -1
    },
    turn(i:number) { discs[i].angle -= Math.PI/2; refresh() },
    update(camera:T.PerspectiveCamera,dt:number) {
      for (const {part,angle} of discs) part.rotation.z = T.MathUtils.damp(part.rotation.z,angle,22,dt)
      camera.position.copy(board.position)
      camera.position.z += .04 + Math.max(.39,.33/camera.aspect)/Math.tan(camera.fov*Math.PI/360)
      camera.lookAt(board.position)
    },
  }
}

export function doorPicture() {
  return canvasMap(300,230,c=>{
    c.fillStyle='#223235'
    c.fillRect(0,0,300,230)
    c.fillStyle='#b78770'
    c.fillRect(60,18,180,220)
    c.fillStyle='#833b30'
    c.fillRect(75,31,150,200)
    c.fillStyle='#e7dfb7'
    c.font='bold 36px monospace'
    c.fillText('3/F',118,90)
    c.fillRect(192,148,13,9)
    for (let i=0;i<6;i++) c.fillRect(52,170-i*14,14+i%2*8,3)
    c.fillStyle='#02161555'
    for (let y=0;y<230;y+=3) c.fillRect(0,y,300,1)
  })
}
