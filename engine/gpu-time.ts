// Only query completed GPU work. A synchronous read would stall the frame.
export function gpuTime(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  if (!ext) return
  let pending: WebGLQuery | null = null, active = false
  return {
    begin() {
      let ms: number | undefined
      if (pending) {
        const available = gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT)
        if (!available && !disjoint) return
        if (!disjoint) ms = gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6
        gl.deleteQuery(pending)
      }
      pending = gl.createQuery()
      if (pending) {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, pending)
        active = true
      }
      return ms
    },
    end() {
      if (active) gl.endQuery(ext.TIME_ELAPSED_EXT)
      active = false
    },
  }
}
