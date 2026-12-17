export function errand() {
  const prompt = document.querySelector<HTMLButtonElement>('#action')!
  const objective = document.querySelector<HTMLElement>('#objective')!
  let stage: 'collect' | 'return' | 'done' = 'collect'
  prompt.onclick = () => {
    if (stage === 'return') {
      objective.textContent = 'Home in time for supper'
      stage = 'done'
      prompt.hidden = true
      return
    }
    stage = 'return'
    prompt.hidden = true
    objective.textContent = 'Take the stairs beside the salon to the red door on 1/F'
  }
  window.addEventListener('keydown', (e) => {
    if (!e.repeat && e.code === 'Space' && !prompt.hidden && e.target === document.body) prompt.click()
  })
  return (x: number, z: number, atHome: boolean) => {
    if (stage === 'done') return
    const home = stage === 'return' && atHome
    const counter = x > 2.2 && z < -3.2
    const show = home || (stage === 'collect' && counter)
    if (prompt.hidden === show) {
      prompt.hidden = !show
      prompt.textContent = home ? 'Set down noodles' : 'Collect noodles'
    }
  }
}
