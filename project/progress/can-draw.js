// Whether this browser can draw live 3D with WebGPU. Some browsers offer WebGPU but have no graphics card for it, so ask
// for the card too. No answer within three seconds counts as no.
export async function canDraw(wait = 3000) {
  if (!navigator.gpu) return false
  const late = new Promise(resolve => setTimeout(resolve, wait, null))
  try { return Boolean(await Promise.race([navigator.gpu.requestAdapter(), late])) } catch { return false }
}
