import { art } from './contributor.js'
import { modeScene } from './helper-scene.js'
import { helperPerson } from './helper-people.js'
import './helper-film-art.css'

function shelves(stage) {
  const bottles = [
    [23, 27, 14, '#547f6a'], [38, 27, 15, '#b56e4d'], [59, 27, 18, '#a28a60'],
    [20, 48, 17, '#b88c53'], [38, 48, 13, '#ae6852'], [54, 48, 11, '#5b806e'], [71, 48, 17, '#b88c53'],
  ].map(([x, y, w, fill], index) => stage === 1
    ? `<rect x="${x}" y="${y - 12}" width="${w}" height="12" fill="#493a2f" />`
    : `<g class="demo-stock" style="--stock-index:${index}">
      <rect x="${x}" y="${y - 13}" width="${w}" height="13" rx="2" fill="${fill}"/>
      <path d="M${x + 2} ${y - 12}h${w - 4}" stroke="#e2bd84" stroke-width="2"/>
      <rect x="${x + 3}" y="${y - 8}" width="${w - 6}" height="5" rx="1" fill="#e8cf9d"/>
    </g>`).join('')
  const scale = stage === 3
    ? '<g class="demo-scale"><path d="M86 67h22l-3-13H89Z" fill="#64847b"/><circle cx="97" cy="61" r="4" fill="#ead5ad"/><path d="M97 61l2-2m-9-5h15m-20-4h25l-4 4H89Z" stroke="#e3bc88"/></g>'
    : ''
  return art(`<svg viewBox="0 0 130 82" aria-hidden="true" fill="none" stroke="#bd9064" stroke-linejoin="round">
    <path d="M8 10h92v61H8Z" fill="#2c251f"/><path d="M14 14v53m81-53v53M9 27h90M9 48h90M9 68h111" stroke-width="3"/>
    <path d="M9 72h109v5H9Z" fill="#67472d"/>${bottles}${scale}
    <path d="M3 80h124M105 18h13v26" opacity=".4"/>
  </svg>`, 'demo-shelf')
}

function credits() {
  return art(`<svg viewBox="0 0 160 70" aria-hidden="true" fill="none" stroke="#edbe79" stroke-width="2">
    <path d="M35 37h90M46 28h69M48 46h65" opacity=".32"/>
    <g class="demo-credit"><circle cx="63" cy="38" r="16" fill="#774f2e"/><circle cx="63" cy="38" r="11"/><path d="M59 38h8m-4-4v8"/></g>
    <g class="demo-credit"><circle cx="101" cy="32" r="16" fill="#774f2e"/><circle cx="101" cy="32" r="11"/><path d="M97 32h8m-4-4v8"/></g>
  </svg>`, 'demo-credits')
}

export function fillGuideArt(film) {
  for (const spot of film.querySelectorAll('[data-art]')) {
    const action = spot.dataset.art
    if (action === 'shop') spot.append(modeScene(false))
    else if (action === 'credits') spot.append(credits())
    else if (action === 'automated' || action === 'interactive') {
      const interactive = action === 'interactive'
      spot.append(helperPerson(interactive), modeScene(interactive))
    } else spot.append(shelves(Number(action)))
  }
}
