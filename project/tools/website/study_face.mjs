// Draw Mei's head for the "How we build the city" guide: a mesh, bare clay, the painted face and a few seconds of speech.
// Run from project/: node tools/website/study_face.mjs. It writes progress/build-study/face.webp and face.json.
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { stage } from '../motion/open.mjs'

const CELL = 392, ACROSS = 6, TALKING = 21, PER_SECOND = 10
const { page, close } = await stage('', 'mei-stage.html')
try {
  const sheet = await page.evaluate(({ CELL, ACROSS, TALKING, PER_SECOND }) => {
    const { girl, T } = window.stage
    let scene = girl.model
    while (scene.parent) scene = scene.parent
    scene.background = null
    scene.traverse(o => { if (o.isLineSegments) o.visible = false })
    const renderer = new T.WebGLRenderer({ antialias:true, alpha:true, preserveDrawingBuffer:true })
    renderer.setSize(CELL,CELL)
    const camera = new T.PerspectiveCamera(21,1,.02,20), sheet = document.createElement('canvas')
    sheet.width = CELL*ACROSS
    sheet.height = CELL*Math.ceil((3+TALKING)/ACROSS)
    const pen = sheet.getContext('2d')
    scene.add(new T.AmbientLight('#fff1dc',1.3))
    let time = 0
    for (; time<1; time+=1/60) girl.animate(time,1/60,0)
    scene.updateMatrixWorld(true)
    const head = girl.person.bones.head.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.052,0))
    camera.position.copy(head).add(new T.Vector3(.22,.02,-.84))
    camera.lookAt(head)
    const take = at => {
      renderer.render(scene,camera)
      pen.drawImage(renderer.domElement,at%ACROSS*CELL,Math.floor(at/ACROSS)*CELL)
    }
    const clay = new T.MeshStandardMaterial({ color:'#b9a68c', roughness:.9, side:T.DoubleSide })
    scene.overrideMaterial = new T.MeshBasicMaterial({ color:'#ffd595', wireframe:true })
    const hair = []
    girl.model.traverse(o => { if (o.isMesh && !/head|top/i.test(o.name)) hair.push(o) })
    for (const o of hair) o.visible = false
    take(0)
    scene.overrideMaterial = clay
    take(1)
    for (const o of hair) o.visible = true
    scene.overrideMaterial = null
    take(2)
    // Mouth shapes of a short greeting. The eyes, head and hair move as they do in the game.
    const shapes = ['nn','e','o','','aa','i','pp','o','ss','aa','','u','e','nn','aa','','']
    let now = 0
    girl.person.say(shapes.map((shape,i) => [i*.13,shape,.65]),() => now,'warm')
    for (let i=0; i<TALKING; i++) {
      for (let step=0; step<60/PER_SECOND; step++) {
        time += 1/60
        now += 1/60
        girl.animate(time,1/60,0)
      }
      take(3+i)
    }
    return sheet.toDataURL('image/png')
  },{ CELL, ACROSS, TALKING, PER_SECOND })
  writeFileSync('.local/face.png',Buffer.from(sheet.split(',')[1],'base64'))
} finally { await close() }
execFileSync('python',['-c',"from PIL import Image; Image.open('.local/face.png').save('progress/build-study/face.webp',quality=82,method=6)"])
writeFileSync('progress/build-study/face.json',JSON.stringify({ cell:CELL, across:ACROSS, talking:TALKING, perSecond:PER_SECOND })+'\n')
