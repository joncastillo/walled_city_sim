// The controls panel says how many AI agents are building the city right now, and says nothing when none are.
// The count is contributor tasks in progress plus what the owner's sessions report. See docs-project/contributors.md.
export function working() {
  const line = document.querySelector<HTMLElement>('#working')!
  const read = async () => {
    try {
      const { agents } = await (await fetch('/api/contribute/working')).json()
      line.textContent = agents === 1 ? '1 AI agent is hard at work, building the Walled City!' : agents + ' AI agents are hard at work, building the Walled City!'
      line.hidden = !(agents > 0)
    } catch { line.hidden = true }
  }
  read()
  setInterval(() => { if (!document.hidden) read() }, 120000)
}
