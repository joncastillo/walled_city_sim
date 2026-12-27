import * as T from 'three'

// A 1960s bakelite dial telephone, about 0.22 m wide. Origin at the middle of its foot; the dial faces +z.
export function bakeliteTelephone() {
  const g = new T.Group()
  const bakelite = new T.MeshStandardMaterial({ color: '#141516', roughness: .24, metalness: .1 })
  const nickel = new T.MeshStandardMaterial({ color: '#b7b9b6', roughness: .35, metalness: .8 })
  const add = (geo: T.BufferGeometry, mat: T.Material, to: T.Object3D = g) => {
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = mesh.receiveShadow = true
    to.add(mesh)
    return mesh
  }
  // Side profile, z to the right: a sloped front for the dial and a flat deck for the cradle.
  const side = new T.Shape()
  side.moveTo(-.088, .008)
  side.lineTo(.098, .008)
  side.quadraticCurveTo(.108, .012, .102, .032)
  side.lineTo(.022, .09)
  side.quadraticCurveTo(.012, .098, -.004, .096)
  side.lineTo(-.072, .094)
  side.quadraticCurveTo(-.09, .09, -.092, .06)
  side.closePath()
  add(new T.ExtrudeGeometry(side, { depth: .166, bevelThickness: .016, bevelSize: .008, bevelSegments: 4, curveSegments: 8 })
    .translate(0, 0, -.083).rotateY(-Math.PI / 2), bakelite)

  // The dial lies on the slope: number card, then the finger wheel with ten holes through it.
  const dial = new T.Group()
  dial.position.set(0, .0715, .07)
  dial.scale.setScalar(.95)
  dial.rotation.x = -Math.atan2(.08, .058)
  g.add(dial)
  const card = document.createElement('canvas')
  card.width = card.height = 256
  const c = card.getContext('2d')!
  c.fillStyle = '#d9d2b8'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = '#1c1a16'; c.font = '700 26px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
  // Holes run anticlockwise from the finger stop: 1 at upper right round to 0 at the bottom.
  const angle = (i: number) => .5 + i * .52
  for (let i = 0; i < 10; i++) c.fillText(String((i + 1) % 10), 128 + Math.cos(angle(i)) * 87, 128 - Math.sin(angle(i)) * 87)
  const map = new T.CanvasTexture(card)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
  const paper = new T.MeshStandardMaterial({ map, roughness: .5 })
  add(new T.CircleGeometry(.051, 40), paper, dial).position.z = .008
  add(new T.TorusGeometry(.052, .0035, 8, 40), nickel, dial).position.z = .01
  const wheel = new T.Shape().absarc(0, 0, .048, 0, Math.PI * 2, false)
  for (let i = 0; i < 10; i++)
    wheel.holes.push(new T.Path().absarc(Math.cos(angle(i)) * .0347, Math.sin(angle(i)) * .0347, .0082, 0, Math.PI * 2, true))
  add(new T.ExtrudeGeometry(wheel, { depth: .003, bevelThickness: .001, bevelSize: .001, bevelSegments: 2, curveSegments: 10 }), bakelite, dial).position.z = .012
  add(new T.CircleGeometry(.018, 24), new T.MeshStandardMaterial({ color: '#d9d2b8', roughness: .4 }), dial).position.z = .0165
  add(new T.BoxGeometry(.004, .02, .006), nickel, dial).position.set(.04, -.026, .018)
  dial.children.at(-1)!.rotation.z = .9

  // Cradle prongs, then the handset resting across them.
  for (const s of [-1, 1]) {
    add(new T.CylinderGeometry(.012, .02, .026, 16), bakelite).position.set(s * .062, .12, -.044)
    for (const dz of [-.017, .017]) add(new T.BoxGeometry(.016, .022, .006), bakelite).position.set(s * .062, .139, -.044 + dz)
  }
  const grip = new T.CatmullRomCurve3([[-.094, .146], [-.062, .158], [0, .167], [.062, .158], [.094, .146]].map(([x, y]) => new T.Vector3(x, y, -.044)))
  add(new T.TubeGeometry(grip, 32, .0135, 12), bakelite)
  // Ear and mouth cups: turned, with a rounded back and a screwed rim.
  const cup = [[0, -.026], [.028, -.026], [.031, -.022], [.031, -.016], [.027, -.013], [.029, -.006], [.024, .008], [.014, .017], [0, .019]]
  for (const s of [-1, 1]) {
    const end = add(new T.LatheGeometry(cup.map(([r, y]) => new T.Vector2(r, y)), 24), bakelite)
    end.position.set(s * .1, .14, -.044)
    end.rotation.z = s * .2
  }
  // Coiled cord from the mouthpiece, sagging to the counter and into the back of the case.
  const run = new T.CatmullRomCurve3([[-.116, .128, -.044], [-.142, .06, -.035], [-.135, .008, .01], [-.12, .008, -.085], [-.05, .025, -.104]].map(p => new T.Vector3(...p)))
  const coil: T.Vector3[] = [], frames = run.computeFrenetFrames(360)
  for (let i = 0; i <= 360; i++) {
    const a = i / 360 * 52 * Math.PI * 2
    coil.push(run.getPointAt(i / 360).addScaledVector(frames.normals[i], Math.cos(a) * .0065).addScaledVector(frames.binormals[i], Math.sin(a) * .0065))
  }
  add(new T.TubeGeometry(new T.CatmullRomCurve3(coil), 1100, .0022, 5), bakelite)
  return g
}
