import type { Object3D, PerspectiveCamera } from 'three'

export function walkingView(preferFirst = false) {
  const menu = document.querySelector<HTMLSelectElement>('#camera-view')!
  const params = new URLSearchParams(location.search)
  let view = params.get('camera') || (preferFirst ? 'first' : null)
  if (!view && !params.has('studyCapture') && !params.has('sweep')) {
    try { view = localStorage.getItem('walking-view') } catch { /* Use the default. */ }
  }
  menu.value = view === 'first' ? 'first' : 'third'
  menu.hidden = false
  const first = () => menu.value === 'first'
  function save() {
    try { localStorage.setItem('walking-view', menu.value) } catch { /* Optional. */ }
    const url = new URL(location.href)
    url.searchParams.set('camera', menu.value)
    history.replaceState(history.state, '', url)
  }
  menu.onchange = save
  window.addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
        e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement ||
        document.querySelector('dialog[open], main[hidden]')) return
    menu.value = first() ? 'third' : 'first'
    save()
  })
  return first
}

// Mei is 1.31 m tall. Use her standing eye height without the gait animation.
export function eyeView(camera: PerspectiveCamera, player: Object3D, ground: number,
  yaw: number, pitch: number, ceiling = Infinity) {
  player.visible = false
  camera.position.copy(player.position)
  camera.position.y = Math.min(ground + 1.2, ceiling - .12)
  camera.rotation.set(-pitch, yaw, 0, 'YXZ')
}
