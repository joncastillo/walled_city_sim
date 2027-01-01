import * as T from 'three'

// Project the lower right roll onto the existing contact shadow. Keep the torn
// left edge from the print mask. All distances are in the unscaled sheet's metres.
export function shadeRolledFoot(sheet: T.Mesh<T.PlaneGeometry>) {
  const shade = sheet.children.find(child =>
    child instanceof T.Mesh && child.material instanceof T.MeshBasicMaterial && child.material.transparent)
  if (!(shade instanceof T.Mesh) || !(shade.geometry instanceof T.PlaneGeometry)) return
  const map = shade.material.map
  if (!(map instanceof T.CanvasTexture)) return
  const canvas = map.image as HTMLCanvasElement
  const c = canvas.getContext('2d')
  if (!c) return

  const { width, height, widthSegments: cols, heightSegments: rows } = sheet.geometry.parameters
  const points = sheet.geometry.attributes.position
  const sx = canvas.width / shade.geometry.parameters.width
  const sy = canvas.height / shade.geometry.parameters.height
  const right = (canvas.width + width * sx) / 2
  const foot = (canvas.height + height * sy) / 2
  const mask = c.createRadialGradient(right, foot, .071 * sx, right, foot, .095 * sx)
  mask.addColorStop(0, '#000')
  mask.addColorStop(1, 'rgba(0,0,0,0)')
  c.save()
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = mask
  c.fillRect(0, 0, canvas.width, canvas.height)

  // Sample a broad light above the door. The projections diverge only where
  // the paper lifts, leaving a sharp contact line where the paste still holds.
  c.globalCompositeOperation = 'lighter'
  c.fillStyle = mask
  const samples = 24
  c.globalAlpha = .68 / samples
  for (let k = 0; k < samples; k++) {
    const spread = .36 * Math.sqrt((k + .5) / samples)
    const dx = .18 + spread * Math.cos(k * 2.4)
    const dy = .56 + spread * Math.sin(k * 2.4)
    const project = (i: number) => {
      const gap = points.getZ(i) - shade.position.z
      c.lineTo(canvas.width / 2 + (points.getX(i) + dx * gap) * sx,
        canvas.height / 2 + (dy * gap - points.getY(i)) * sy)
    }
    c.beginPath()
    project(0)
    for (let row = 0; row <= rows; row++) project(row * (cols + 1) + cols)
    for (let col = cols - 1; col >= 0; col--) project(rows * (cols + 1) + col)
    c.fill()
  }
  c.restore()
  map.needsUpdate = true
}
