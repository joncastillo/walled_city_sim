// Pace desktop loading separately from image quality. The first visible frames and frames
// following a stall get less extra work. Never let repeated stalls permanently stop the queue.
export function streamPace() {
  let smooth = 0, rest = 400, shader = 2, recovering = 350, sinceRecovery = 750
  return {
    sample(gap: number, script: number, target: number) {
      if (gap <= 0) {
        smooth = 0
        sinceRecovery = 750
        recovering = 350
        rest = 400
        shader = 2
        return
      }
      recovering = Math.max(0, recovering - gap)
      sinceRecovery += Math.min(gap, 100)
      if (gap >= Math.max(80, target * 3) || script >= 60) {
        if (sinceRecovery >= 750) {
          recovering = 250
          sinceRecovery = 0
        }
        smooth = 0
        rest = 400
        shader = 1
      } else if (gap > target * 1.35 || script > target * .9) {
        smooth = 0
        rest = Math.min(400, rest + 200)
        shader = Math.max(1, shader / 2)
      } else if (!recovering && gap <= target * 1.15 && script < target * .7) {
        smooth += gap
        if (smooth >= 250) {
          smooth = 0
          rest = Math.max(0, rest - 80)
          shader = Math.min(6, shader + .5)
        }
      } else smooth = 0
      shader = Math.min(shader, target / 2)
    },
    get restMs() { return rest },
    get shaderMs() { return shader },
    get recovering() { return recovering > 0 },
  }
}
