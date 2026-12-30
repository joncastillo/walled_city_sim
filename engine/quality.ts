// The graphics setting, Low, Mid or High, and what follows from it. 'detect' guesses it from the device,
// 'configureTextures' settles it for this visit, and 'textureURL' names the size of a picture file to fetch.
// The lighter choices for phones (lightGraphics, bareUpstairs, paintLimit) are set here too.
import { lessRoom } from './device-room.ts'
import { appleMobile, detect, lowerGraphicsTier, phoneSceneryTier, readGraphics, saveGraphics, smallTouchDevice, supportsWebGpuTier, textureLimit, type Tier } from './graphics-preferences.ts'
export { appleMobile, detect, type Tier } from './graphics-preferences.ts'

declare const __TEXTURE_TIERS__: Record<string, Partial<Record<'mid'|'low'|'sharp', string>>>
export let tier:Tier = 'mid'
// A phone can spend more on nearby surfaces while retaining the prebuilt phone geometry.
export let textureTier: Tier = 'mid'
export let phoneDetailCap: Tier = 'low'
export let phoneScenery: Tier = 'low'
export const phoneDetail = () => tier === 'low' && textureTier !== 'low'
export let desktopHigh = false
export let lightGraphics = false
export let multisampled = true
// An iPhone or iPad on lighter graphics cannot hold what stands in the rooms above the street. Until storeys are
// built on demand it gets Mei's building bare, and the flats of Kwong Wing that nobody can enter empty. ?fitted in
// the address tries the fitted rooms there.
export let bareUpstairs = false
export let paintLimit = 192
// ?make: this page writes the finished street into files (engine/ready-made/), so it builds all of it and keeps
// every picture.
export const making = typeof location !== 'undefined' && new URLSearchParams(location.search).has('make')
const order:Tier[] = ['low','mid','high']
const valid = (value:string | null):value is Tier => order.includes(value as Tier)

// The build writes the whole table wherever its name stands, so it stands here only.
export const textureTiers = () => __TEXTURE_TIERS__

// During the phone export, preserve a link to the original for opt-in close-ups.
// File names come from the same build as the low tier, so no extra asset is copied.
const originals = new Map<string, string>()
export const originalPicture = (key: string) => originals.get(key)

export function textureURL(key:string, original:string, level:Tier = tier) {
  const file = level === 'high' ? undefined : textureTiers()[key]?.[level]
  if (level === 'low' && (making || phoneDetail() || phoneDetailCap !== 'low') && original &&
    /^\/(?!\/|tiers\/|\.local\/texture-tiers\/).+\.(webp|png|jpe?g)$/i.test(original)) originals.set(key, original)
  return file ? (import.meta.env.DEV ? '/.local/texture-tiers/' : '/tiers/') + file : original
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

export function configureTextures(gl: WebGL2RenderingContext, onLoss: (event: Event) => void = () => graphicsLost()) {
  multisampled = gl.getContextAttributes?.()?.antialias !== false
  const select = document.querySelector<HTMLSelectElement>('#textures')!
  const url = new URL(location.href)
  const safe = url.searchParams.get('safe') === '1'
  const phone = smallTouchDevice() && !making && !url.searchParams.has('studyCapture')
  const preference = chosenTextures()
  const auto = detect(gl)
  const interrupted = read('loading-textures')
  const cap = read('texture-limit')
  const limit = textureLimit(interrupted, cap)
  phoneDetailCap = phone && !safe ? limit : 'low'
  const requested = valid(preference) ? preference : auto
  textureTier = safe ? 'low' : order[Math.min(order.indexOf(requested),order.indexOf(limit))]
  phoneScenery = phone && !safe ? phoneSceneryTier(url.searchParams.get('phone-scenery')) : 'low'
  tier = phone ? phoneScenery : textureTier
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
  const phoneBase = phone && tier === 'low'
  const textureName = { low: 'Low', mid: 'Mid', high: 'Ultra' }
  let automaticLabel = 'Auto textures (' + textureName[auto] + ')'
  if (requested !== textureTier) {
    automaticLabel = phoneBase && textureTier !== 'low'
      ? 'Low base + nearby ' + textureName[textureTier]
      : textureName[textureTier] + ' textures (fallback)'
  }
  if (safe) automaticLabel = 'Low textures (recovery)'
  select.options[0].textContent = automaticLabel
  select.dataset.active = textureTier
  if (phoneBase) {
    select.options[1].textContent = 'Low textures (sharpen on request)'
    select.options[2].textContent = 'Low base + nearby Mid'
    select.options[3].textContent = 'Low base + nearby Ultra'
  }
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
    if (phone && phoneScenery === 'low') {
      for (const key of ['ready', 'arrival', 'memory-target']) url.searchParams.delete(key)
    }
    const level = select.value === 'auto' ? auto : select.value
    const compatible = supportsWebGpuTier(level, url.searchParams.get('ready') === 'on', phone)
    const choose = url.searchParams.get('engine') === 'webgpu' && !compatible
    if (choose && settings.get('engine') === 'auto') url.searchParams.set('engine', 'auto')
    url.searchParams.set('graphics', choose ? 'setup' : 'play')
    location.assign(url.href)
  }
  // A renderer process can die without firing a context-loss event.
  save('loading-textures',safe ? 'safe' : textureTier)
  const ready = () => {
    save('loading-textures')
    save('startup-stage')
  }
  save('loading-phone-scenery', phoneScenery === 'low' ? undefined : phoneScenery)
  window.addEventListener('pagehide', () => {
    ready()
    save('loading-phone-scenery')
  })
  gl.canvas.addEventListener('webglcontextlost', onLoss, { once: true })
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
  const retry = lowerGraphicsTier(textureTier)
  save('loading-phone-scenery')
  save('texture-limit',retry)
  const status = document.querySelector<HTMLElement>('#startup')!
  status.hidden = false
  status.textContent = message + ' '
  const link = document.createElement('a')
  // Carry the fallback in the link even when session storage is unavailable.
  // A fresh HTML request also picks up the current build's asset URLs.
  const restart = new URL(location.href)
  if (desktopHigh && restart.searchParams.get('engine') !== 'webgpu' && navigator.gpu) {
    const sameQuality = new URL(restart)
    sameQuality.searchParams.set('engine', 'webgpu')
    sameQuality.searchParams.set('textures', 'high')
    sameQuality.searchParams.set('graphics', 'setup')
    const retryGpu = document.createElement('a')
    retryGpu.href = sameQuality.href
    retryGpu.textContent = 'Try Ultra with WebGPU'
    retryGpu.style.color = '#ffcf93'
    status.append(retryGpu, document.createElement('br'))
  }
  if (phoneScenery !== 'low') {
    const scenery = lowerGraphicsTier(phoneScenery)
    restart.searchParams.set('phone-scenery', scenery)
    if (scenery === 'low') restart.searchParams.delete('ready')
  } else if (textureTier === 'low') restart.searchParams.set('safe', '1')
  restart.searchParams.set('graphics', 'setup')
  restart.searchParams.set('graphics-recovery', '1')
  restart.searchParams.set('textures', retry)
  // Mid requires a prebuilt world on WebGPU. Recovery must work on a partial release too.
  if (retry === 'mid' && !phoneDetail() && restart.searchParams.get('ready') !== 'on') restart.searchParams.set('engine', 'webgl')
  restart.searchParams.set('graphics-retry', Date.now().toString(36))
  link.href = restart.href
  link.textContent = 'Open graphics setup to recover'
  link.style.color = '#ffcf93'
  status.append(link)
}
