// Shared by the game and the Python fleet page. Keep this module valid
// browser JavaScript too. Names only choose among fixed shapes and colours.
export function robot(name = '') {
  let seed = 2166136261
  for (const c of name.toLowerCase()) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  const [colour, trim, glow] = [
    ['#78e1d9', '#347e94', '#abfff1'], ['#ffbd71', '#c36446', '#ffea91'],
    ['#b5abff', '#7265b6', '#e3d8ff'], ['#ff9db3', '#b95580', '#ffe1ec'],
    ['#9acaff', '#426fba', '#a5f1ff'], ['#b8de83', '#568668', '#deffa0'],
  ][(seed >>> 3) % 6]
  const eyes = [
    '<rect x="14" y="21" width="5" height="8" rx="2.5"/><rect x="29" y="21" width="5" height="8" rx="2.5"/>',
    '<path d="M13 26q3-7 7 0m8 0q3-7 7 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    '<circle cx="16.5" cy="25" r="3.4"/><circle cx="31.5" cy="25" r="3.4"/>',
  ][(seed >>> 21) % 3]
  const antenna = [
    '<path d="M24 13V5" stroke-width="3"/><circle cx="24" cy="5" r="3.5"/>',
    '<path d="M16 13l-4-6m20 6 4-6" fill="none" stroke-width="2.5"/><circle cx="12" cy="7" r="3"/><circle cx="36" cy="7" r="3"/>',
    '<path d="M8 16Q3 11 6 4q4 6 12 7m22 5q5-5 2-12-4 6-12 7" stroke-width="1.7" stroke-linejoin="round"/>',
  ][(seed >>> 11) % 3]
  const svg = `<svg viewBox="0 0 48 48" aria-hidden="true">
    <g fill="${glow}" stroke="${trim}">${antenna}</g>
    <rect x="1" y="20" width="46" height="13" rx="5" fill="${trim}"/>
    <rect x="5" y="10" width="38" height="33" rx="13" fill="${trim}"/>
    <rect x="5" y="10" width="38" height="30" rx="12" fill="${colour}"/>
    <path d="M11 16q2-3 7-3h7" fill="none" stroke="#fff" stroke-opacity=".7" stroke-linecap="round" stroke-width="2"/>
    <rect x="9" y="16" width="30" height="20" rx="9" fill="#142435"/>
    <g fill="${glow}" color="${glow}">${eyes}</g>
    <path d="M21 30q3 3.6 6 0" fill="none" stroke="${glow}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M14 30h3m14 0h3" stroke="#ff98a5" stroke-width="2" stroke-linecap="round"/>
  </svg>`
  return { colour, svg }
}
