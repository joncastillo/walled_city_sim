// The controls panel says how many AI agents are building the city right now, and what each last reported:
// what it is doing, whether that is done, and when. The line takes turns and hides when there is nothing to say.
// The count is contributor tasks in progress plus what the owner's sessions report. See docs-project/contributors.md.
interface Report { source: string, doing: string, done: boolean, at: string }

const time = (at: string) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const told = (report: Report) => report.source.charAt(0).toUpperCase() + report.source.slice(1) +
  (report.done ? ': I just finished ' + report.doing + '! (' + time(report.at) + ')' : ': I am working on ' + report.doing + '. (since ' + time(report.at) + ')')

export function working() {
  const line = document.querySelector<HTMLElement>('#working')!
  let lines: string[] = [], next = 0
  const turn = () => {
    line.hidden = !lines.length
    if (lines.length) line.textContent = lines[next++ % lines.length]
  }
  const read = async () => {
    try {
      const { agents, reports = [] }: { agents: number, reports?: Report[] } = await (await fetch('/api/contribute/working')).json()
      const count = agents === 1 ? '1 AI agent is hard at work, building the Walled City!' : agents + ' AI agents are hard at work, building the Walled City!'
      lines = [...(agents > 0 ? [count] : []), ...reports.slice(0, 6).map(told)]
    } catch { lines = [] }
    turn()
  }
  read()
  setInterval(() => { if (!document.hidden) read() }, 120000)
  setInterval(turn, 8000)
}
