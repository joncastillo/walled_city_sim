// Shared by the setup screen and the in-game menu. Keep the launcher independent
// of the texture manifest, which is only needed once a renderer is starting.
export const graphicsKey = 'kowloon-graphics-setup-v1'

export function appleMobile(device: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>) {
  return /iPhone|iPod|iPad/.test(device.userAgent) ||
    (/Macintosh/.test(device.userAgent) && device.maxTouchPoints > 1)
}

export function smallTouchDevice() {
  return appleMobile(navigator) || matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 600)
}

export function readGraphics() {
  try { return new URLSearchParams(localStorage.getItem(graphicsKey) ?? '') } catch { return new URLSearchParams() }
}

export function saveGraphics(settings: URLSearchParams) {
  try {
    localStorage.setItem(graphicsKey, settings.toString())
    localStorage.setItem('textures', settings.get('textures') || 'auto')
    return true
  } catch { return false }
}
