import type { WebGLRenderer } from 'three'

// A lost context may keep returning empty results until the browser dispatches
// its event. Stop the startup pass at the next yield, even for unlimited preload.
export function checkWebGL(renderer: Pick<WebGLRenderer, 'getContext'>) {
  if (renderer.getContext().isContextLost()) throw Error('WebGL context lost during startup')
}
