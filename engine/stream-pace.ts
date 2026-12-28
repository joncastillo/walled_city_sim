// Let desktop streaming accelerate after a run of smooth frames. Back off on the first late frame.
// One object can exceed the shader allowance, so keep a minimum for forward progress.
export function streamPace() {
  let smooth = 0, rest = 400, shader = 6
  return {
    sample(gap: number, script: number, target: number) {
      if (gap <= 0 || gap >= 1000) {
        smooth = 0
        rest = 400
        shader = 6
      } else if (gap > target * 1.35 || script > target * .9) {
        smooth = 0
        rest = Math.min(400, rest + 200)
        shader = Math.max(1, shader / 2)
      } else if (gap <= target * 1.15 && script < target * .7) {
        smooth += gap
        if (smooth >= 250) {
          smooth = 0
          rest = Math.max(0, rest - 80)
          shader = Math.min(8, shader + .5)
        }
      } else smooth = 0
      shader = Math.min(shader, target / 2)
    },
    get restMs() { return rest },
    get shaderMs() { return shader },
  }
}
