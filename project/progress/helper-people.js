// Small illustrations for the two helper modes. Each room uses the same
// window and palette. The computer follows the timing of the shop selection.
import { art } from './contributor.js'

const windowAtNight = `
  <g stroke="#8c7455" stroke-width="1">
    <rect x="51" y="12" width="99" height="80" rx="2" fill="#1e3037"/>
    <path fill="#142128" stroke="#395158" d="M52 84V47h17v10h12V31h19v39h14V46h23v11h12v27Z"/>
    <path stroke="#d3ac65" stroke-width="3" d="M56 54h5m13 9h4m8-24h4m3 8h4m-11 7h4m31-2h5m3 9h4m8 4h4"/>
    <path d="M50 87h101M52 42h98M102 13v75M98 13v75M61 12v75m81-75v75M47 93h108"/>
    <path d="M126 17a11 11 0 1 0 8 17q-13 0-8-17Z" stroke="none" fill="#f6d8a4"/>
    <path d="m76 16-10 17m18-15-6 10m-8 6-2 4m60 14-10 17" opacity=".5" stroke="#a1bcbe"/>
  </g>
  <path d="M6 151h186" stroke="#997454"/>
`

const sleeping = `
  <path d="M14 131V77q0-8 7-8t7 8v53m157 0v-29q0-6 5-6t5 6v42" fill="#5e3f2e"/>
  <path fill="#ad7950" d="M14 126h180v13H14ZM16 139v12h8v-12m154 0v12h8v-12"/>
  <path fill="#bfa77f" d="M24 108h158q8 0 8 11v7H20v-10q0-7 4-8Z"/>
  <path fill="#e0c9a5" d="M26 90q30-4 62 22l-14 9-35-5q-16-2-13-26Z"/>
  <g class="sleep-head">
    <path fill="#27211e" d="M31 95Q17 65 47 57l8 1 7-5-2 6q20-2 25 16l-14 32q-23 4-40-12Z"/>
    <path fill="#da9766" d="M51 77q14-2 21-10l7 10 4 1-1 4q9 8-3 15l-1 8-16-4-5-7q-9 4-11-5t7-4Z"/>
    <path fill="#322520" d="M47 71q20-2 26-11-2 12-14 18l3-6-10 12-3-4Z"/>
    <path stroke="#47271f" d="M65 80q4 4 8-1m8 9h-4m-27 0 4 2"/>
    <path stroke="#b9664b" d="m66 86 3-1"/>
  </g>
  <g class="sleep-quilt">
    <path fill="#366059" d="M76 101q22-22 59-6 26-14 44 7 6 6 8 30h-67l-30-3Z"/>
    <path fill="#789785" d="M74 96q8-7 16-5l17 40-21-2Z"/>
    <path stroke="#a3ba9b" d="M97 91q15 16 20 39m-7-39q18 26 18 39m-5-34 16 34m8-37q8 5 13 37m5-33 8 33"/>
    <path stroke="#b3b892" opacity=".6" d="M97 104q25-2 41 3 17-7 42 0m-77 11 80 4"/>
  </g>
  <path fill="#d59465" d="M105 102q-8 0-13 4l-14-1q-4 0-6 5l6-1-3 6 5 2 8-3 16 1Z"/>
  <path fill="#7e482f" d="M102 98q14-3 25 10l-11 9h-13Z"/>
  <g class="sleep-letters" stroke="#f1d199" stroke-width="2.4">
    <path d="M68 45h7l-7 7h7"/>
    <path d="M78 30h10l-10 10h10"/>
    <path d="M92 14h13L92 27h13"/>
  </g>
`

const reviewing = `
  <path d="M27 111h158v9H27zm15 9v31h7v-31m122 0v31h7v-31" fill="#8d603b"/>
  <path d="M29 130h44q12 0 12 11v10H53l-3-9H29Z" fill="#4c574b"/>
  <path fill="#89523b" d="M20 133q0-53 17-62l21-6 14 21 2 46Z"/>
  <path d="M33 98q2 23 10 33m11-48 19 30" opacity=".4"/>
  <path d="M22 150V86q0-3-5-3h-6l9 49h23v8H18" fill="#573d2f"/>
  <g class="review-head">
    <path fill="#d99a6c" d="M37 64 32 43l17-20q32-3 34 24l5 9-6 3-3 12-14-1-7 11-19-10Z"/>
    <path fill="#262323" d="M36 70Q18 52 27 32q4-14 24-13l-6-6 16 5 10-3-3 6q15 0 21 15l-12-3 2 8-13-3-6 13-3-2
      q-7-6-9 2t8 9l-9 9Z"/>
    <path d="M77 45h-8m-10 8 11-2m-17 1 2 3m22 9h4" stroke="#49291d"/>
    <circle cx="77" cy="52" r="6" stroke="#24221e" fill="#78b2b2" fill-opacity=".22"/>
    <path class="review-eye" d="M78 50v3" stroke="#27211f" stroke-width="2.5"/>
    <path d="m38 28 10-4m13 2 8 4" stroke="#8e694b"/>
  </g>
  <path d="M38 70q9 9 23 10l-4 7-25-12Z" fill="#e2ae75"/>
  <path fill="#a58f67" d="M125 103h43v8h-43zm-12-67h53l18 9v39l-21 11h-50Z"/>
  <path fill="#5b4e39" d="M166 36v58l18-10V45Z"/>
  <path d="M172 58v15m5-13v10" stroke="#241f1b"/>
  <rect x="110" y="36" width="56" height="59" rx="4" fill="#d9b783"/>
  <rect x="115" y="42" width="46" height="43" rx="5" fill="#182e30"/>
  <path d="M151 90h7" stroke="#506f56" stroke-width="2"/>
  <path d="M120 49h34v11h-34Z" fill="#355750" stroke="#90beb0"/>
  <path d="M124 53h26m-26 4h16" stroke="#82b2a3"/>
  <g class="fit-picked">
    <rect x="120" y="65" width="34" height="14" rx="2" fill="#bd5133" stroke="#ffd59c"/>
    <path d="M125 67v10m7-10v10m8-10v10m8-10v10" stroke="#f8d7a0" stroke-width="4"/>
  </g>
  <path class="screen-click" d="m141 70 11 6-5 1 3 5-4 1-2-5-4 3Z" fill="#fff4cf" stroke="#222" stroke-width=".9"/>
  <path d="M82 111l4-9h41l10 9Z" fill="#ceb185"/>
  <path d="M91 106h22m-7 3h12" stroke="#352e25" stroke-dasharray="2 2"/>
  <path d="M122 108q13-11 21 0v3h-21Z" fill="#c7aa7d"/>
  <g class="review-arm">
    <path d="M63 87q6-6 18 7l13 6 21-1q8-7 19 1l4 5-4 2-9-3-6 4-28 2-28-9Z" fill="#d69362"/>
    <path d="M54 80q14-4 30 13l-10 16-23-10q-6-12 3-19Z" fill="#a15f3d"/>
    <path d="m77 90-10 14" stroke="#d2965b"/>
  </g>
  <g class="click-rays" stroke="#ffe1a0" stroke-width="2">
    <path d="m117 94-5-5m13 3v-6m8 9 6-5"/>
  </g>
`

export function helperPerson(interactive) {
  const person = interactive ? reviewing : sleeping
  return art(`<svg viewBox="0 0 200 162" aria-hidden="true" fill="none" stroke="#c29466" stroke-width="1.5"
    stroke-linecap="round" stroke-linejoin="round">${windowAtNight}${person}</svg>`, 'helper-person')
}
