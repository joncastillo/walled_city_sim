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

export type Tier = 'low' | 'mid' | 'high'

export function phoneSceneryTier(value: string | null): Tier {
  return value === 'high' || value === 'mid' ? value : 'low'
}

export function lowerGraphicsTier(value: Tier): Tier {
  return value === 'high' ? 'mid' : 'low'
}
export function drawDistance(value: string | null) {
  const metres = Number(value)
  return [30, 50, 70, 100].includes(metres) ? metres : 70
}

export function boxDistance(value: string | null) {
  if (value === 'off') return 0
  const metres = Number(value)
  return [3, 6, 12, 20, 30].includes(metres) ? metres : undefined
}

// Keep loaded prebuilt scenery around the player, subject to the GPU memory budget.
export function detailRadius(value: string | null) {
  const metres = Number(value)
  return [3, 5, 10, 15, 20, 30].includes(metres) ? metres : 5
}

export function detect(gl:WebGL2RenderingContext):Tier {
  const memory = (navigator as Navigator & {deviceMemory?:number}).deviceMemory
  const threads = navigator.hardwareConcurrency
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE)
  if (smallTouchDevice() || max <= 4096 ||
      (memory && memory <= 4) || (threads && threads <= 4)) return 'low'
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low'
  // Discrete cards and Apple silicon. Anything else that is integrated, a phone part or a small laptop
  // card starts on Low. Browsers report at most 8 GB, so memory only counts against an unknown card.
  const strong = /GeForce RTX|GeForce GTX 1\d{3}|Radeon RX \d{3,4}|Radeon Pro|Arc(\(TM\))? [AB]\d|Apple M\d/i.test(gpu)
  const weak = /Intel|UHD|Iris|Mali|Adreno|PowerVR|GeForce MX|GeForce (GTX? )?\d{3}M|Radeon(\(TM\))? (Graphics|R\d |Vega|\d{3}M)/i
  if (!strong && (weak.test(gpu) ||
      (memory && memory <= 8))) return 'low'
  // Browsers do not expose free VRAM. Reserve high for a known capable GPU.
  if (threads >= 8 && max >= 16384 && /GeForce RTX|Radeon RX [6-9]\d{3}|Apple M[2-9] (Pro|Max|Ultra)/i.test(gpu)) return 'high'
  return 'mid'
}

// The launcher and the renderer must agree when Auto recovers from an interrupted load.
export function textureLimit(interrupted: string | null, cap: string | null): Tier {
  if (interrupted === 'high') return 'mid'
  if (interrupted === 'mid' || interrupted === 'low') return 'low'
  return cap === 'low' || cap === 'mid' ? cap : 'high'
}

export function autoTextures(): Tier {
  let cap: Tier = 'high'
  try { cap = textureLimit(sessionStorage.getItem('loading-textures'), sessionStorage.getItem('texture-limit')) } catch { /* Optional. */ }
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return 'mid'
  try {
    const chosen = detect(gl)
    return chosen === 'low' || cap === 'low' ? 'low' : chosen === 'mid' || cap === 'mid' ? 'mid' : 'high'
  } finally {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}

export function supportsWebGpuTier(tier: string, prebuilt: boolean, phone: boolean) {
  return phone || tier === 'low' || tier === 'high' || (tier === 'mid' && prebuilt)
}
