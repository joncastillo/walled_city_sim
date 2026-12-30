// From project/ run node tools/faces/shade.mjs after changing a child's
// neutral head, fringe, tied hair or collar. The skin and hair geometry
// are both expressed in bind metres, before the head bone moves them.
import { readFileSync, writeFileSync } from 'node:fs'
import { stage } from '../motion/open.mjs'
import { occlusion } from '../../../tools/occlusion.mjs'

const ids = ['mei', 'family-home-reader', 'clinic-child-patient', 'street-front-b5', 'wrapping-girl', 'tobacco-child']
const args = process.argv.slice(2)
const check = args.includes('--check')
const select = args.filter(arg => arg !== '--check')
// A portrait worker may only write its assigned face. Validate the id before starting the renderer.
if (select.length && (select.length !== 2 || select[0] !== '--face' || !ids.includes(select[1])))
  throw Error('Usage: node tools/faces/shade.mjs [--check] [--face ' + ids.join('|') + ']')
const { page, errors, close } = await stage('', 'mei-stage.html')
try {
  for (const id of select.length ? [select[1]] : ids) {
    const { receiver, neighbours, centre, views } = await page.evaluate(async ({ id, check }) => {
      const { girl, T } = window.stage
      const { person, loadClinicCast } = await import('/components/characters/people/index.ts')
      const rig = ['mei', 'wrapping-girl', 'tobacco-child'].includes(id) ? 'mei' : 'boy'
      if (rig === 'boy') await loadClinicCast()
      const actor = id === 'mei' ? girl.person : person(rig, { face: id })
      const { model } = actor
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
      // Look at the eyes with and without the eyeball meshes. A closed lid
      // must hide the whole surface, even in the last few degrees of profile.
      let views = 0
      if (check) {
        // The shirt and neck are separate meshes. The girls' napes also
        // have a split UV seam. Look for daylight after each head turn.
        const neck = actor.bones.neck, turn = neck.rotation.clone()
        const other = rig === 'boy' ? find('boyTop') : face
        const joins = rig === 'boy' ? [
          [1250,1403], [1229,643], [1273,2151], [8,534], [1266,2137], [7,530], [1269,2138], [621,639],
          [3105,2359], [626,640], [1258,1506], [4,286], [1255,1505], [5,319], [1259,1616], [10,635],
          [1261,1655], [6,339], [1262,1656], [11,636], [1281,2358], [584,637], [1275,2356], [9,633],
          [1276,2355], [587,634], [3019,2357], [588,638], [1241,899], [0,62], [1240,898], [3,250],
          [1254,1404], [1227,641], [4868,2360], [1228,642], [1248,1363], [1,227], [1243,1361], [2,249], [12,636],
        ] : (await import('/components/characters/people/fit-surface.ts')).nape
        const a = new T.Vector3(), b = new T.Vector3()
        for (const yaw of [0, .58, -.58]) {
          neck.rotation.y = turn.y + yaw
          model.updateMatrixWorld(true)
          for (const [i, j] of joins) {
            const gap = face.getVertexPosition(i, a).distanceTo(other.getVertexPosition(j, b))
            if (!(gap < .00005)) throw Error(id + ' neck gap at ' + i + ' and ' + j + ' is ' + gap * 1000 + ' mm')
          }
        }
        neck.rotation.copy(turn)
        model.updateMatrixWorld(true)
        const { childProfile } = await import('/components/characters/people/children.ts')
        const { firstBlink } = childProfile(id)
        const eyes = find(rig + 'Eyes'), blink = face.morphTargetDictionary.blink
        if (blink == null || eyes.material.map !== face.material.map) throw Error('Check the eye rig for ' + id)
        const size = 704, canvas = new T.WebGLRenderer({ antialias: true })
        const gl = canvas.getContext(), camera = new T.PerspectiveCamera(9, 1, .01, 5)
        const scene = new T.Scene()
        scene.add(model, new T.HemisphereLight(0xffffff, 0xffefdd, 2.5))
        scene.updateMatrixWorld(true)
        const at = new T.Box3().setFromObject(eyes, true).getCenter(new T.Vector3())
        canvas.setSize(size, size)
        const on = new Uint8Array(size * size * 4), off = new Uint8Array(on.length)
        function exposed(shut) {
          actor.update(shut ? firstBlink : 0, 1 / 60)
          if (face.morphTargetInfluences[blink] !== shut) throw Error('Check the first blink for ' + id)
          for (const pixels of [off, on]) {
            eyes.visible = pixels === on
            canvas.render(scene, camera)
            gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          }
          return on.some((value, i) => Math.abs(value - off[i]) > 3)
        }
        try {
          function inspect(angle, slope) {
            camera.position.set(Math.sin(angle), slope, -Math.cos(angle)).add(at)
            camera.lookAt(at)
            if (!angle && !exposed(0)) throw Error('No open eye for ' + id)
            if (exposed(1)) throw Error(id + ' shows through a closed lid at ' + angle + ' radians and slope ' + slope)
            views++
          }
          inspect(0, .01)
          for (const side of [-1, 1]) {
            for (const angle of [.2, .45, .55, .72, .8, .88, .89, .9, .95, 1.05, 1.1, 1.17, 1.27, 1.38])
              inspect(side * angle, .01)
            for (const angle of [.2, .72, .89, 1.24]) {
              inspect(side * angle, -.45)
              inspect(side * angle, .6)
            }
          }
        } finally {
          actor.update(0, 1 / 60)
          canvas.dispose()
        }
      }
      const collect = ({ geometry }) => ({
        positions: Array.from(geometry.attributes.position.array),
        triangles: Array.from(geometry.index.array),
      })
      return {
        views,
        receiver: { ...collect(face), normals: Array.from(face.geometry.attributes.normal.array) },
        neighbours: [rig + 'Eyes', rig + 'Top', 'sweptHair', 'boyHair', 'meiFringe'].map(find).filter(Boolean).map(collect),
        centre: rig === 'mei' ? [0, 1.201, .03] : [0, 1.049, -.01],
      }
    }, { id, check })
    const mask = occlusion(receiver, neighbours, centre, .166)
    const file = 'components/characters/faces/shade-' + id + '.bin'
    if (check) {
      if (!readFileSync(file).equals(mask)) throw Error('Rebuild ' + file)
    } else writeFileSync(file, mask)
    console.log(id, mask.length, 'vertices', check ? `with neck joins and closed lids checked from ${views} angles` : '')
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await close()
}
