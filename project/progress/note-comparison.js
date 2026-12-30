import './note-comparison.css'

export function noteComparisons(root = document) {
  for (const view of root.querySelectorAll('[data-note-compare]')) {
    const divider = view.querySelector('input[type=range]')
    if (!divider) continue
    function draw() {
      const { left, right } = view.dataset
      const split = divider.valueAsNumber
      view.style.setProperty('--split', split + '%')
      divider.setAttribute('aria-valuetext', split + '% ' + left + ', ' + (100 - split) + '% ' + right)
    }
    divider.addEventListener('input', draw)
    draw()
  }
}
