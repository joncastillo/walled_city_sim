// Two views of a provision shop. These small drawings are explanatory,
// not references for the reconstruction. Only transforms and opacity move.
import { art, make } from './contributor.js'
import { helperPerson } from './helper-people.js'
import { INTERACTIVE_ANSWER_CREDITS } from '../tools/contribute/shop.js'
import './helper-scene.css'

const elevation = `
  <path d="M3 93H277M17 24h20v66M11 38h21v54M214 9h30v81M248 21h12v72M250 32h22M18 16q109 32 248-11" opacity=".32"/>
  <path d="M48 89V8h136v81M44 7h144M41 30h150M180 36v53M52 40v49M53 89h130m-134 3h139" fill="#302921"/>
  <g fill="#292822"><path d="M58 11h22v15H58zM88 11h33v15H88zM130 11h41v15h-41z"/>
    <path d="M69 11v15M99 11v15m11-15v15m34-15v15m14-15v15M52 20h126M54 23h124"/>
  </g>
  <path d="M46 13H34v10m0 31v10q0 5 7 5h7M180 21h12v35h7v32" stroke-width="2"/>
  <path d="M30 23h9v30h-9z" fill="#953f29" stroke="#e8b080"/>
  <path d="M32 27h5m-5 4h5m-4 4h3m-4 6h5m-5 4h5m-4 4h3" stroke="#f1dbac"/>
  <path d="M56 41h121v48H56Z" fill="#191919"/>
  <path d="M58 58h71m-71 9h71m-71 8h71M135 89V54h36v35m-18-34v34" opacity=".85"/>
  <path d="M61 89v-9h60v9M70 80v9m7-9v9m7-9v9m7-9v9m7-9v9m7-9v9" fill="#5f3e2c"/>
  <path d="M191 88v-7h14v7m-5-8q-6-11-12-9 1 7 12 9 2-10 9-11-1 8-9 11z" fill="#486354"/>
  <path d="M42 32h146v8H42Z" fill="#46382b"/>
  <path d="M67 36h10m3 0h11m16 0h19m12 0h20" stroke="#f5c787" stroke-width="2"/>
`

const fitted = `
  <g class="fit-stock">
    <path fill="#be854e" stroke="none" d="M60 66v-5h5v5zm7 0v-6h8v6zm10 0v-5h4v5zm8 0v-6h7v6zm12 0v-5h4v5zm6 0v-5h4v5zm6 0v-6h9v6zm11 0v-5h7v5z"/>
    <path fill="#98bba7" stroke="none" d="M64 74v-5h7v5zm9 0v-4h7v4zm10 0v-5h11v5zm14 0v-5h4v5zm7 0v-4h5v4zm8 0v-5h7v5z"/>
    <path d="M62 79h60v2H62zM140 58h10v17h-10zm17 0h10v17h-10z" fill="#d89655" opacity=".6"/>
  </g>
  <g class="fit-awning">
    <path d="M47 41h136l6 10v4H41v-4Z" fill="#a64c36" stroke="#ffd5a0"/>
    <path d="M55 41h10l-4 14H50zm20 0h10l-2 14H72zm21 0h10v14H95zm21 0h10l1 14h-11zm21 0h10l3 14h-11zm21 0h10l5 14h-11z" fill="#edd7a1" stroke="none"/>
    <path d="M41 51h148" stroke="#563626"/>
  </g>
  <g class="fit-lamp" stroke="#ffe4a6">
    <path d="M174 55v7"/><circle cx="174" cy="64" r="2.5" fill="#ffd282"/>
    <path d="M159 88l13-23h4l13 23Z" fill="#ffbf67" stroke="none" opacity=".13"/>
  </g>`

const machine = `
  <path d="M210 42h43m-43 10h43m-43 10h43" stroke-dasharray="1 3" opacity=".5"/>
  <g class="fit-scan"><path d="M0 9V90" stroke="#f9d09c" stroke-width="2"/>
    <path d="M-4 9h8L0 15Z" fill="#ffdb98"/></g>
  <g class="fit-check" transform="translate(233 52)">
    <circle r="14" fill="#233c32" stroke="#a1ddbf"/>
    <path d="m-7 1 5 5L8-5" stroke="#a1ddbf" stroke-width="2.5"/>
  </g>`
const selection = `
  <g transform="translate(212 24)">
    <rect width="49" height="19" rx="3" fill="#252b28"/>
    <path d="M4 5h40M4 12h40" stroke="#70aa9c" stroke-width="4"/>
    <rect class="fit-picked" y="25" width="49" height="19" rx="3" fill="#37271e" stroke="#ffcc8b" stroke-width="2"/>
    <path d="M6 29v11m12-11v11m12-11v11m12-11v11" stroke="#d9724c" stroke-width="7"/>
    <path d="M12 29v11m12-11v11m12-11v11" stroke="#f7d9a4" stroke-width="5"/>
  </g>
  <g class="fit-pointer"><path d="m240 57 17 12-7 1 5 9-5 2-5-10-5 5Z" stroke="#161615" fill="#ffe4ac" stroke-width="1.5"/></g>`

export function modeScene(interactive) {
  return art(`<svg viewBox="0 0 280 100" aria-hidden="true" fill="none" stroke="#bc956b"
    stroke-linecap="round" stroke-linejoin="round">${elevation}${fitted}${interactive ? selection : machine}</svg>`,
    'mode-scene ' + (interactive ? 'with-person' : 'automatic'))
}

const modes = [
  {
    id: 'auto', title: 'Automated',
    copy: 'Select Automated to let AI choose tasks and make decisions for you.',
  },
  {
    id: 'manual', title: 'Interactive',
    copy: 'Review up to 10 drafts in Tasks. Earn ' + INTERACTIVE_ANSWER_CREDITS + ' extra Kowloon Credits per answer.',
  },
]

export function modeButtons(current, select) {
  return modes.map(({ id, title, copy }) => {
    const interactive = id === 'manual'
    const button = make('button', 'helper-mode')
    button.type = 'button'
    button.ariaPressed = String(current === id)
    button.onclick = () => select(id)
    button.append(
      make('span', 'font-display', title),
      modeScene(interactive),
      make('span', 'text-muted', copy),
      helperPerson(interactive),
    )
    return button
  })
}
