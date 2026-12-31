import * as T from 'three'
import { docOf, subjectAt } from '../../engine/tag'

// Ctrl (or Cmd) + left click shows what was clicked, for reporting a fault: its id, where it is and what draws it.
export function objectInspect(canvas: HTMLCanvasElement, camera: T.Camera, scene: T.Scene,
  title: (id: string) => string | undefined, place: (at: T.Vector3) => string) {
  const ray = new T.Raycaster(), panel = document.createElement('pre')
  panel.style.cssText = 'position:fixed;left:8px;top:8px;z-index:50;max-width:min(92vw,560px);max-height:80vh;overflow:auto;margin:0;' +
    'padding:10px 12px;background:#000d;color:#eee;font:12px/1.45 monospace;white-space:pre-wrap;user-select:text;border-radius:6px'
  panel.hidden = true
  document.body.append(panel)
  const fixed = (v: T.Vector3) => v.toArray().map(n => n.toFixed(2)).join(', ')
  function shown(node: T.Object3D | null) {
    for (; node; node = node.parent) if (!node.visible) return false
    return true
  }
  function describe(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2 * (e.clientX - r.left) / r.width - 1, 1 - 2 * (e.clientY - r.top) / r.height), camera)
    ray.layers.mask = camera.layers.mask
    const hit = ray.intersectObjects(scene.children, true).find(h => (h.object as T.Mesh).isMesh && shown(h.object))
    if (!hit) return 'nothing here'
    const mesh = hit.object as T.Mesh, id = subjectAt(mesh, hit.faceIndex ?? undefined).id ?? docOf(mesh)
    const material = [mesh.material].flat()[hit.face?.materialIndex ?? 0] as T.MeshStandardMaterial
    const chain: string[] = []
    let from: string | undefined, kind: string | undefined
    for (let o: T.Object3D | null = mesh; o && o !== scene; o = o.parent) {
      from ??= o.userData.from
      kind ??= o.userData.furnishing
      const name = o.userData.furnishing || o.userData.entity?.name || o.userData.doc || o.name
      if (name) chain.push(name)
    }
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld)
    return [
      'id        ' + (id ?? '(untagged)'),
      'title     ' + ((id && title(id)) ?? '(no narration)'),
      'furniture ' + (kind ?? '-'),
      'place     ' + place(hit.point),
      'point     ' + fixed(hit.point),
      'distance  ' + hit.distance.toFixed(2) + ' m',
      'mesh      ' + (mesh.name || mesh.type) + (mesh.geometry.type ? ' / ' + mesh.geometry.type : '') + ' ' + mesh.uuid.slice(0, 8),
      'mesh box  ' + fixed(box.min) + '  to  ' + fixed(box.max),
      'material  ' + material.type + (material.name ? ' ' + material.name : '') + (material.color ? ' #' + material.color.getHexString() : '') + (material.map ? ' textured' : ''),
      'source    ' + (from ?? '-'),
      'parents   ' + (chain.join(' < ') || '-'),
    ].join('\n')
  }
  const wanted = (e: PointerEvent | MouseEvent) => e.button === 0 && (e.ctrlKey || e.metaKey)
  // Capture, so the click does not also turn the camera or make Mei speak.
  canvas.addEventListener('pointerdown', e => {
    if (!wanted(e)) return
    e.stopImmediatePropagation(); e.preventDefault()
    panel.textContent = describe(e)
    panel.hidden = false
    void navigator.clipboard?.writeText(panel.textContent).catch(() => {})
  }, true)
  canvas.addEventListener('pointerup', e => { if (wanted(e)) e.stopImmediatePropagation() }, true)
  canvas.addEventListener('contextmenu', e => { if (e.ctrlKey) e.preventDefault() })
  window.addEventListener('keydown', e => { if (e.code === 'Escape' && !panel.hidden) { panel.hidden = true; e.preventDefault() } })
}
