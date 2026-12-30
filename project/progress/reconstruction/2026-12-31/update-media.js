import { noteComparisons } from '../../note-comparison.js'

const captures = import.meta.glob('./comparisons/*.webp', { eager: true, import: 'default', query: '?url' })

export function updateMedia() {
  noteComparisons()
  for (const study of document.querySelectorAll('[data-paired-study]')) {
    const angle = study.querySelector('[data-angle]')
    const reference = study.querySelector('[data-reference]')
    const view = study.querySelector('[data-note-compare]')
    const [left, right] = view.querySelectorAll('img')
    const [leftLabel, rightLabel] = study.querySelectorAll('.note-compare-labels span')
    const net = study.dataset.pairedStudy === 'net'
    const night = study.dataset.pairedStudy === 'night'
    function compare() {
      const first = net ? reference.value : night ? 'night-webgpu' : 'salon-original'
      const second = net ? 'net-after' : night ? 'night-unreal' : 'salon-light'
      const name = angle.selectedOptions[0].textContent
      if (net) view.dataset.left = first === 'net-webgl' ? 'WebGL reference' : 'WebGPU before'
      left.src = captures['./comparisons/' + first + '-' + angle.value + '.webp']
      right.src = captures['./comparisons/' + second + '-' + angle.value + '.webp']
      left.alt = name + ' in ' + view.dataset.left
      right.alt = name + ' in ' + view.dataset.right
      leftLabel.textContent = view.dataset.left
      rightLabel.textContent = view.dataset.right
      view.querySelector('input').setAttribute('aria-label', name + ', ' + view.dataset.left + ' versus ' + view.dataset.right)
      view.querySelector('input').dispatchEvent(new Event('input'))
    }
    compare()
    angle.addEventListener('change', compare)
    reference?.addEventListener('change', compare)
  }
}
