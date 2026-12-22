import { offices } from '../world/kowloon/studies/offices/places'
import { locations } from '../world/kowloon/locations'

const north = 'North block'
const block = Object.entries({
  alley: 'Alley B', provisions: "Uncle Keung's provisions shop", barber: 'Barber shop', noodle: 'Noodle factory',
  cycle: 'Bicycle shop', store: 'General store', dentist: 'Dentist', repair: 'Repair shop', stair: 'Stair entrance',
  cross: 'Cross lane', road: 'Tung Tau Tsuen Road',
}).map(([key, name]) => ({ group: north, name, key, level: '', door: false }))
const study = 'Office studies'
const entries = [...block, ...locations, ...offices.map(o=>({...o,group:study,door:false}))]
const groups = [...new Set(entries.map(v => v.group))]
document.title = 'Locations | Kowloon'
const host = document.createElement('div')
document.body.replaceChildren(host)
const root = host.attachShadow({ mode: 'open' })
root.innerHTML = `
<style>
*{box-sizing:border-box}
:host{display:block;overflow:auto;height:100dvh;color:#242c26;background:#f7f3e9;font:16px/1.45 system-ui}
main{max-width:1060px;margin:auto;padding:36px 5% 90px}
header,article,nav{display:flex;align-items:center;gap:10px}
header{justify-content:space-between;font-size:13px;text-transform:uppercase;letter-spacing:.09em}
a{color:#175748;text-decoration:none}a:hover{text-decoration:underline}
h1,h2{font:normal clamp(40px,7vw,74px)/1 Georgia;margin:36px 0 16px}
h2{font-size:27px;border-bottom:2px solid #2c4035;padding-bottom:12px}
p{color:#5e635b;margin:12px 0 22px}
input{width:100%;padding:15px 18px;background:white;border:1px solid #a9b4a7;font:inherit;border-radius:6px}
nav{flex-wrap:wrap;margin-top:12px}
button{font:inherit;font-size:14px;color:#205044;background:transparent;cursor:pointer;border:1px solid #b9c3b8;border-radius:5px;padding:8px 11px}
button:hover,button[aria-pressed=true]{background:#174d41;color:white}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));column-gap:30px}
article{border-bottom:1px solid #d6d5c9;min-height:66px}
article a{flex:1;font-weight:600;padding:12px 0}
small{display:block;color:#8b4934;font-size:12px;font-weight:500}
b{min-width:42px;color:#8b4934;font:600 14px monospace}
</style>
<main><header>Kowloon / Walled City <a href="?area=lane">Return to game</a></header>
<h1>Locations</h1>
<p>Choose a place to start walking, or copy its link. Links to closed homes take you to the door.</p>
<input type="search" placeholder="Find Mei, a shop or a floor" aria-label="Find a location">
<nav></nav><p id="count" aria-live="polite"></p><div id="list"></div></main>`
const search = root.querySelector('input')!
const list = root.querySelector('#list')!
let filter = 'All'
function draw() {
  const normalize = (text: string) => text.trim().toLowerCase().replaceAll(/['\u2019]s/g, '')
  const query = normalize(search.value)
  const words = query.split(/\s+/)
  const candidates = entries.filter(v => (filter === 'All' || v.group === filter) &&
    words.every(word => normalize([v.group, v.name, v.level, v.key].join(' ')).includes(word)))
  const exact = candidates.filter(v => normalize(v.name) === query || v.key.toLowerCase() === query)
  const matches = exact.length ? exact : candidates
  root.querySelector('#count')!.textContent = matches.length ? matches.length + ' of ' + entries.length + ' locations' : 'No matches. Try another name or choose All.'
  list.replaceChildren()
  for (const group of groups) {
    const places = matches.filter(v => v.group === group)
    if (!places.length) continue
    const title = document.createElement('h2')
    title.textContent = group
    const section = document.createElement('section')
    list.append(title, section)
    for (const v of places) {
      const item = document.createElement('article')
      const link = document.createElement('a')
      link.href = (group === study ? '?preview=office&start=' : group === north ? '?preview=block&walk=1&start=' : '?area=lane&start=') + encodeURIComponent(v.key)
      link.textContent = v.name
      if (v.level) {
        const number = document.createElement('b')
        number.textContent = v.level
        item.append(number)
      }
      if (v.door) {
        const note = document.createElement('small')
        note.textContent = 'Outside closed door'
        link.append(note)
      }
      const copy = document.createElement('button')
      copy.textContent = 'Copy link'
      copy.setAttribute('aria-label', 'Copy link for ' + v.level + ' ' + v.name)
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(link.href)
          copy.textContent = 'Copied'
          setTimeout(() => { copy.textContent = 'Copy link' }, 1800)
        } catch { window.prompt('Copy this address', link.href) }
      }
      item.append(link, copy)
      section.append(item)
    }
  }
}
for (const group of ['All', ...groups]) {
  const button = document.createElement('button')
  button.textContent = group
  button.setAttribute('aria-pressed', String(group === filter))
  button.onclick = () => {
    filter = group
    for (const b of root.querySelectorAll('nav button')) b.setAttribute('aria-pressed', String(b === button))
    draw()
  }
  root.querySelector('nav')!.append(button)
}
search.oninput = draw
draw()
