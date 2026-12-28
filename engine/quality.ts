// The graphics setting, Low, Mid or High, and what follows from it. 'detect' guesses it from the device,
// 'configureTextures' settles it for this visit, and 'textureURL' names the size of a picture file to fetch.
// The lighter choices for phones (lightGraphics, bareUpstairs, paintLimit) are set here too.
import { lessRoom } from './device-room.ts'
import { appleMobile, readGraphics, saveGraphics, smallTouchDevice } from './graphics-preferences.ts'
export { appleMobile } from './graphics-preferences.ts'

declare const __TEXTURE_TIERS__: Record<string, Partial<Record<'mid'|'low'|'sharp', string>>>
export type Tier = 'low' | 'mid' | 'high'
export let tier:Tier = 'mid'
// A phone can spend more on nearby surfaces while retaining the prebuilt phone geometry.
export let textureTier: Tier = 'mid'
export const phoneDetail = () => tier === 'low' && textureTier !== 'low'
export let desktopHigh = false
export let lightGraphics = false
// An iPhone or iPad on lighter graphics cannot hold what stands in the rooms above the street. Until storeys are
// built on demand it gets Mei's building bare, and the flats of Kwong Wing that nobody can enter empty. ?fitted in
// the address tries the fitted rooms there.
export let bareUpstairs = false
export let paintLimit = 192
// ?make: this page writes the finished street into files (engine/ready-made/), so it builds all of it and keeps
// every picture.
export const making = typeof location !== 'undefined' && new URLSearchParams(location.search).has('make')
const order:Tier[] = ['low','mid','high']
const lower = (level:Tier) => level === 'high' ? 'mid' : 'low'
const valid = (value:string | null):value is Tier => order.includes(value as Tier)

// The build writes the whole table wherever its name stands, so it stands here only.
export const textureTiers = () => __TEXTURE_TIERS__

// During the phone export, preserve a link to the original for opt-in close-ups.
// File names come from the same build as the low tier, so no extra asset is copied.
const originals = new Map<string, string>()
export const originalPicture = (key: string) => originals.get(key)

export function textureURL(key:string, original:string, level:Tier = tier) {
  const file = level === 'high' ? undefined : textureTiers()[key]?.[level]
  if (level === 'low' && (making || phoneDetail()) && original &&
    /^\/(?!\/|tiers\/|\.local\/texture-tiers\/).+\.(webp|png|jpe?g)$/i.test(original)) originals.set(key, original)
  return file ? (import.meta.env.DEV ? '/.local/texture-tiers/' : '/tiers/') + file : original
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

function read(key:string) {
  try { return sessionStorage.getItem(key) } catch { return null }
}
function save(key:string, value?:string) {
  try {
    if (value) sessionStorage.setItem(key,value)
    else sessionStorage.removeItem(key)
  } catch { /* Storage can be blocked. */ }
}

function chosenTextures() {
  const asked = new URL(location.href).searchParams.get('textures')
  if (asked) return asked
  try { return localStorage.getItem('textures') } catch { return null /* Use Auto. */ }
}
// Edge smoothing is fixed when the renderer is built, so ask ahead of configureTextures with a spare context.
export function startsLow() {
  if (new URL(location.href).searchParams.get('safe') === '1' || smallTouchDevice() || chosenTextures() === 'low') return true
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return false
  const preference = chosenTextures(), cap = read('texture-limit'), stopped = read('loading-textures')
  const requested = valid(preference) ? preference : detect(gl)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return requested === 'low' || cap === 'low' || stopped === 'low' || stopped === 'mid'
}

export function configureTextures(gl: WebGL2RenderingContext) {
  const select = document.querySelector<HTMLSelectElement>('#textures')!
  const url = new URL(location.href)
  const safe = url.searchParams.get('safe') === '1'
  const phone = smallTouchDevice() && !making && !url.searchParams.has('studyCapture')
  const preference = chosenTextures()
  const auto = detect(gl)
  const interrupted = read('loading-textures')
  const cap = read('texture-limit')
  const limit = valid(interrupted) ? lower(interrupted) : valid(cap) ? cap : 'high'
  const requested = valid(preference) ? preference : auto
  textureTier = safe ? 'low' : order[Math.min(order.indexOf(requested),order.indexOf(limit))]
  tier = phone ? 'low' : textureTier
  const ios = tier === 'low' && appleMobile(navigator)
  // Every phone, tablet and laptop on Low loads the street that was made ahead (engine/ready-made/): building it takes
  // about 3,000 MB and several minutes. ?low=built lets a laptop build it, to compare.
  lightGraphics = safe || ios || tier === 'low' && (smallTouchDevice() || url.searchParams.get('low') !== 'built')
  bareUpstairs = lightGraphics && appleMobile(navigator) && !url.searchParams.has('fitted') && !making
  // The street that is made ahead for phones is opened with 'safe', but keeps its paintings as they are sharp enough to read.
  paintLimit = making || phoneDetail() ? 512 : ios ? (safe ? 96 : 144) : 192
  desktopHigh = tier === 'high' && !matchMedia('(pointer: coarse)').matches
  if (valid(interrupted)) save('texture-limit',limit)
  const chosen = valid(preference) && requested === textureTier ? preference : 'auto'
  select.value = safe ? 'auto' : chosen
  select.options[0].textContent = safe ? 'Lighter graphics' : requested !== textureTier
    ? 'Fallback textures (' + textureTier + ')'
    : phone ? 'Auto textures (phone)' : 'Auto textures (' + auto + ')'
  select.dataset.active = textureTier
  select.hidden = false
  select.onchange = () => {
    const warning = phone && ['mid', 'high'].includes(select.value)
      ? 'Sharper textures use more memory. If the browser closes the game, reopen it to recover. ' : ''
    if (!confirm(warning + 'Changing textures restarts the game. Restart now?')) {
      select.value = safe ? 'auto' : chosen
      return
    }
    const url = new URL(location.href)
    url.searchParams.delete('safe')
    url.searchParams.delete('graphics-retry')
    save('texture-limit')
    save('loading-textures')
    const settings = readGraphics()
    if (select.value === 'auto') settings.delete('textures')
    else settings.set('textures', select.value)
    saveGraphics(settings)
    url.searchParams.set('textures', select.value)
    if (phone) {
      for (const key of ['ready', 'arrival', 'memory-target']) url.searchParams.delete(key)
    }
    url.searchParams.set('graphics', 'play')
    location.assign(url.href)
  }
  // A renderer process can die without firing a context-loss event.
  save('loading-textures',safe ? 'safe' : textureTier)
  const ready = () => {
    save('loading-textures')
    save('startup-stage')
  }
  window.addEventListener('pagehide',ready)
  gl.canvas.addEventListener('webglcontextlost', () => graphicsLost())
  // A first frame can precede an operating system kill during texture upload.
  return () => {
    if (tier === 'low' && smallTouchDevice()) setTimeout(ready, 15000)
    else ready()
  }
}

export function graphicsLost(message = 'Graphics interrupted.') {
  save('loading-textures')
  save('startup-stage')
  // A phone that takes the graphics away from a page in view had too much on it.
  if (lightGraphics && !document.hidden) lessRoom()
  const retry = lower(textureTier)
  save('texture-limit',retry)
  const status = document.querySelector<HTMLElement>('#startup')!
  status.hidden = false
  status.textContent = message + ' '
  const link = document.createElement('a')
  // Carry the fallback in the link even when session storage is unavailable.
  // A fresh HTML request also picks up the current build's asset URLs.
  const restart = new URL(location.href)
  if (textureTier === 'low') restart.searchParams.set('safe', '1')
  restart.searchParams.set('textures', retry)
  // Mid requires a prebuilt world on WebGPU. Recovery must work on a partial release too.
  if (retry === 'mid' && !phoneDetail() && restart.searchParams.get('ready') !== 'on') restart.searchParams.set('engine', 'webgl')
  restart.searchParams.set('graphics-retry', Date.now().toString(36))
  link.href = restart.href
  link.textContent = textureTier === 'low' ? 'Restart with lighter graphics' : 'Restart with ' + retry + ' textures'
  link.style.color = '#ffcf93'
  status.append(link)
}
