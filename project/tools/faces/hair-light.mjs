// Run inside the loaded Mei stage. Sample the Ultra picture before
// the lens spreads bright points across their neighbours.
export async function hairLight() {
  const { T, mei } = window.stage
  const { lens } = await import('/shared-engine/lens.ts')
  const girl = mei({ schoolbag: false }), scene = new T.Scene()
  const { model } = girl
  model.traverse(part => {
    if (part.isMesh) part.visible = part.name === 'sweptHair' || part.name === 'ponytail'
  })
  scene.add(model, new T.HemisphereLight(0xf2f6ff, 0xffe2ca, .62))
  const lamps = [
    [-.32, 1.62, -.16, 1.92, 0xffd7b0], [.7, 1.36, -.22, 1.58, 0xffe3c6],
    [.1, 1.82, .52, 1.66, 0xfffaf6], [.24, 1.02, .61, .38, 0xbacdf1],
  ]
  for (const [x, y, z, power, colour] of lamps) {
    const lamp = new T.PointLight(colour, power, 2.3)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  const w = 900, h = 600, pixels = new Uint16Array(w * h * 4)
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.setSize(w, h)
  const camera = new T.PerspectiveCamera(24, w / h, .035, 7)
  const view = lens(renderer, camera)
  const centre = new T.Vector3(), offset = new T.Vector3(0, .018, .025)
  const angles = [2.33, 3.06, .62, -.62, -1.19, 1.32, -.21, 2.75, 2.04, -2.66]
  try {
    return angles.map((angle, frame) => {
      girl.animate(frame / 60, 1 / 60, 0)
      model.updateMatrixWorld(true)
      girl.person.bones.head.getWorldPosition(centre).add(offset)
      camera.position.set(.87 * Math.sin(angle), .055, -.87 * Math.cos(angle)).add(centre)
      camera.lookAt(centre)
      view.draw(scene)
      renderer.readRenderTargetPixels(view.target, 0, 0, w, h, pixels)
      // Discard the sign before comparing half floats, including negative zero.
      let peak = 0
      for (let i = 0; i < pixels.length; i += 4) {
        peak = Math.max(peak, pixels[i] & 0x7fff, pixels[i + 1] & 0x7fff, pixels[i + 2] & 0x7fff)
      }
      const value = T.DataUtils.fromHalfFloat(peak)
      // Reject an empty picture too. Peaks in this scene normally stay below one.
      if (!(value > .01 && value < 8)) throw Error('Hair highlight at ' + angle + ' radians measured ' + value)
      return value
    })
  } finally {
    view.target.dispose()
    renderer.dispose()
  }
}
