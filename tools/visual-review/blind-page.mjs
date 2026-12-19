// node tools/visual-review/blind-page.mjs <folder>
// Writes <folder>/review.html from <folder>/blind/<pair>/X.png and Y.png, and <folder>/refs/*. Open it by double-clicking.
// Verdicts are kept in the browser as you go and can be downloaded as verdict.md or verdict.json.
import { readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const folder = process.argv[2]
if (!folder) throw Error('usage: node tools/visual-review/blind-page.mjs <folder>')
const pairs = readdirSync(join(folder, 'blind'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
const refs = existsSync(join(folder, 'refs')) ? readdirSync(join(folder, 'refs')).sort() : []
const data = JSON.stringify({ pairs, refs })
writeFileSync(join(folder, 'review.html'), `<!doctype html>
<meta charset="utf-8">
<title>Blind review</title>
<style>
  body { font: 15px system-ui, sans-serif; margin: 0; background: #16181a; color: #e6e6e1 }
  header { position: sticky; top: 0; z-index: 5; background: #0f1011; padding: 8px 16px; display: flex; gap: 16px; align-items: center; border-bottom: 1px solid #333 }
  header span { flex: 1 }
  button, label.b { background: #2b2f33; color: inherit; border: 1px solid #555; border-radius: 4px; padding: 6px 12px; cursor: pointer; font: inherit }
  button:hover, label.b:hover { background: #3a4046 }
  #refs { display: flex; gap: 8px; padding: 10px 16px; overflow-x: auto; background: #1d2023 }
  #refs img { height: 120px; cursor: zoom-in; border: 1px solid #444 }
  .pair { padding: 16px; border-bottom: 1px solid #333 }
  .pair h2 { margin: 0 0 8px; font-size: 16px }
  .imgs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px }
  .imgs figure { margin: 0; position: relative }
  .imgs img { width: 100%; display: block; cursor: zoom-in; border: 2px solid transparent }
  .imgs figcaption { position: absolute; top: 6px; left: 6px; background: #000a; padding: 2px 10px; font-weight: 700; font-size: 18px }
  .imgs figure.win img { border-color: #6fcf7f }
  .pick { display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap }
  .pick input { display: none }
  .pick input:checked + span { background: #4b7a52; border-color: #6fcf7f }
  .pick span { display: inline-block; background: #2b2f33; border: 1px solid #555; border-radius: 4px; padding: 6px 16px; cursor: pointer }
  textarea { width: 100%; box-sizing: border-box; height: 52px; background: #1d2023; color: inherit; border: 1px solid #444; padding: 6px; font: inherit }
  #zoom { position: fixed; inset: 0; background: #000e; display: none; z-index: 10; overflow: auto; cursor: zoom-out }
  #zoom img { max-width: none; width: 200%; }
  .done h2::after { content: ' \\2713'; color: #6fcf7f }
</style>
<header>
  <b>Blind review</b><span id="count"></span>
  <button id="md">Download verdict.md</button>
  <button id="js">Download verdict.json</button>
  <button id="clear">Clear</button>
</header>
<div id="refs"></div>
<main id="main"></main>
<div id="zoom"><img></div>
<script>
const { pairs, refs } = ${data}
const store = 'blind-review:' + location.pathname
const saved = JSON.parse(localStorage.getItem(store) || '{}')
const save = () => { localStorage.setItem(store, JSON.stringify(saved)); count(); if (location.protocol === 'http:') fetch('/save', { method: 'POST', body: JSON.stringify(saved, null, 1) }).catch(() => {}) }
const count = () => { const n = pairs.filter(p => saved[p]?.pick).length; document.getElementById('count').textContent = n + ' of ' + pairs.length + ' judged'; document.querySelectorAll('.pair').forEach(el => el.classList.toggle('done', !!saved[el.id]?.pick)) }
const zoom = document.getElementById('zoom')
const open = src => { zoom.querySelector('img').src = src; zoom.style.display = 'block' }
zoom.onclick = () => zoom.style.display = 'none'
document.getElementById('refs').innerHTML = refs.map(r => '<img src="refs/' + r + '" title="' + r + '">').join('')
document.querySelectorAll('#refs img').forEach(i => i.onclick = () => open(i.src))
document.getElementById('main').innerHTML = pairs.map(p => \`
  <section class="pair" id="\${p}">
    <h2>\${p}</h2>
    <div class="imgs">
      <figure data-s="X"><img src="blind/\${p}/X.png" loading="lazy"><figcaption>X</figcaption></figure>
      <figure data-s="Y"><img src="blind/\${p}/Y.png" loading="lazy"><figcaption>Y</figcaption></figure>
    </div>
    <div class="pick">
      \${['X', 'Y', 'neither'].map(v => '<label><input type="radio" name="' + p + '" value="' + v + '"><span>' + (v === 'neither' ? 'Neither / both bad' : v + ' is closer to the photos and plan') + '</span></label>').join('')}
    </div>
    <textarea placeholder="Fault or regression: what, where (optional)"></textarea>
  </section>\`).join('')
document.querySelectorAll('.pair').forEach(el => {
  const p = el.id, s = saved[p] ||= {}
  el.querySelectorAll('img').forEach(i => i.onclick = () => open(i.src))
  const mark = () => el.querySelectorAll('figure').forEach(f => f.classList.toggle('win', f.dataset.s === s.pick))
  el.querySelectorAll('input').forEach(i => { i.checked = s.pick === i.value; i.onchange = () => { s.pick = i.value; mark(); save() } })
  const ta = el.querySelector('textarea'); ta.value = s.note || ''; ta.oninput = () => { s.note = ta.value; save() }
  mark()
})
count()
const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click() }
document.getElementById('js').onclick = () => download('verdict.json', JSON.stringify(saved, null, 1), 'application/json')
document.getElementById('md').onclick = () => download('verdict.md', '# Verdict (reviewer)\\n\\n| Pair | Closer to photos and plan | Fault or regression |\\n| --- | --- | --- |\\n' + pairs.map(p => '| ' + p + ' | ' + (saved[p]?.pick || '-') + ' | ' + (saved[p]?.note || '').replace(/\\|/g, '/').replace(/\\n/g, ' ') + ' |').join('\\n') + '\\n', 'text/markdown')
document.getElementById('clear').onclick = () => { if (confirm('Clear every verdict in this page?')) { localStorage.removeItem(store); location.reload() } }
addEventListener('keydown', e => { if (e.key === 'Escape') zoom.style.display = 'none' })
</script>
`)
console.log('wrote ' + join(folder, 'review.html') + ' with ' + pairs.length + ' pairs')
