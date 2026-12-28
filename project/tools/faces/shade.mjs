// From project/ run node tools/faces/shade.mjs after changing a child's
// neutral head, fringe, tied hair or collar. The skin and hair geometry
// are both expressed in bind metres, before the head bone moves them.
import { readFileSync, writeFileSync } from 'node:fs'
import { stage } from '../motion/open.mjs'
import { occlusion } from '../../../tools/occlusion.mjs'

const check = process.argv.includes('--check')
const { page, errors, close } = await stage('', 'mei-stage.html')
try {
  for (const id of ['mei', 'family-home-reader', 'clinic-child-patient', 'street-front-b5', 'wrapping-girl']) {
    const { receiver, neighbours, centre } = await page.evaluate(async id => {
      const { girl, T } = window.stage
      const { person, loadClinicCast } = await import('/components/characters/people/index.ts')
      const rig = id === 'mei' || id === 'wrapping-girl' ? 'mei' : 'boy'
      if (rig === 'boy') await loadClinicCast()
      const model = id === 'mei' ? girl.model : person(rig, { face: id }).model
      const find = name => model.getObjectByName(name)
      const face = find(rig + 'Head')
      if (id !== 'mei') {
        const original = face.geometry
        const camera = new T.PerspectiveCamera(), scene = new T.Scene()
        scene.add(model)
        const renderer = new T.WebGLRenderer()
        renderer.setSize(24, 24)
        camera.position.set(0, 1.06, -1.6)
        camera.lookAt(0, 1.06, 0)
        renderer.render(scene, camera)
        const deadline = performance.now() + 20000
        while (original === face.geometry && performance.now() < deadline) await new Promise(done => setTimeout(done, 20))
        renderer.dispose()
        if (original === face.geometry) throw Error('Missing portrait ' + id)
      }
      const collect = ({ geometry }) => ({
        positions: Array.from(geometry.attributes.position.array),
        triangles: Array.from(geometry.index.array),
      })
      return {
        receiver: { ...collect(face), normals: Array.from(face.geometry.attributes.normal.array) },
        neighbours: [rig + 'Eyes', rig + 'Top', 'sweptHair', 'boyHair', 'meiFringe'].map(find).filter(Boolean).map(collect),
        centre: rig === 'mei' ? [0, 1.201, .03] : [0, 1.049, -.01],
      }
    }, id)
    const mask = occlusion(receiver, neighbours, centre, .166)
    const file = 'components/characters/faces/shade-' + id + '.bin'
    if (check) {
      if (!readFileSync(file).equals(mask)) throw Error('Rebuild ' + file)
    } else writeFileSync(file, mask)
    console.log(id, mask.length, 'vertices')
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await close()
}
